#!/usr/bin/env node
import { readFileSync, statSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { audit, buildCritiquePrompt, computeSlopRisk, countWords, listRules, llmRules } from "../../engine/dist/index.js";
import type { Finding, Severity, SlopBand, SlopRisk } from "../../engine/dist/index.js";
import { runSkills } from "./skills.js";

const EXTENSIONS = [".md", ".mdx", ".markdown", ".txt", ".html", ".htm"];

interface ParsedArgs {
  command: string;
  paths: string[];
  flags: Record<string, string | boolean>;
}

const BOOLEAN_FLAGS = new Set(["ignore-quoted", "json", "all", "help", "dry-run", "slop-risk"]);

function parseArgs(argv: string[]): ParsedArgs {
  const [, , command = "help", ...rest] = argv;
  const paths: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < rest.length; i++) {
    const t = rest[i];
    if (t.startsWith("--")) {
      const eq = t.indexOf("=");
      if (eq !== -1) {
        flags[t.slice(2, eq)] = t.slice(eq + 1);
        continue;
      }
      const key = t.slice(2);
      if (BOOLEAN_FLAGS.has(key)) {
        flags[key] = true;
        continue;
      }
      const next = rest[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      paths.push(t);
    }
  }
  return { command, paths, flags };
}

function* walk(path: string): Generator<string> {
  const stat = statSync(path);
  if (stat.isFile()) {
    if (EXTENSIONS.some((e) => path.toLowerCase().endsWith(e))) yield path;
    return;
  }
  if (!stat.isDirectory()) return;
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "dist") continue;
    const child = join(path, entry.name);
    yield* walk(child);
  }
}

function collectFiles(paths: string[]): string[] {
  if (paths.length === 0) return [];
  const files: string[] = [];
  for (const p of paths) {
    for (const f of walk(resolve(p))) files.push(f);
  }
  return files;
}

function readStdin(): string {
  if (process.stdin.isTTY) {
    console.error("immaculate: no paths given and stdin is a terminal.");
    console.error("Either pass a file/directory, or pipe text:");
    console.error("  immaculate audit drafts/post.md");
    console.error("  echo 'Let me delve into…' | immaculate audit");
    process.exit(2);
  }
  return readFileSync(0, "utf8");
}

const SEVERITY_COLOR: Record<Severity, string> = {
  error: "\x1b[31m",
  warning: "\x1b[33m",
  info: "\x1b[36m",
};
const RESET = "\x1b[0m";
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";

function isTTY(): boolean {
  return Boolean(process.stdout.isTTY);
}

function color(text: string, code: string): string {
  return isTTY() ? `${code}${text}${RESET}` : text;
}

function severityTag(s: Severity): string {
  return color(s.toUpperCase().padEnd(7), SEVERITY_COLOR[s]);
}

function printFindings(filePath: string | null, findings: Finding[]): void {
  const cwd = process.cwd();
  const label = filePath ? color(relative(cwd, filePath), BOLD) : color("<stdin>", BOLD);
  if (findings.length === 0) {
    console.log(`${label}  ${color("clean", "\x1b[32m")}`);
    return;
  }
  console.log(`${label}  ${color(`${findings.length} finding${findings.length === 1 ? "" : "s"}`, BOLD)}`);
  for (const f of findings) {
    const loc = color(`${f.line}:${f.column}`, DIM);
    console.log(`  ${severityTag(f.severity)} ${loc} ${color(f.ruleId, DIM)}  ${f.message}`);
    if (f.excerpt) console.log(`    ${color(f.excerpt, DIM)}`);
    if (f.suggestion) console.log(`    ${color("→", "\x1b[32m")} ${f.suggestion}`);
  }
}

function printSummary(totals: Record<Severity, number>): void {
  const parts: string[] = [];
  for (const k of ["error", "warning", "info"] as Severity[]) {
    if (totals[k] > 0) parts.push(color(`${totals[k]} ${k}${totals[k] === 1 ? "" : "s"}`, SEVERITY_COLOR[k]));
  }
  if (parts.length === 0) {
    console.log(color("✓ clean", "\x1b[32m"));
  } else {
    console.log(parts.join(" · "));
  }
}

const BAND_COLOR: Record<SlopBand, string> = {
  low: "\x1b[32m",
  elevated: "\x1b[33m",
  high: "\x1b[31m",
};

function printSlopRisk(r: SlopRisk): void {
  console.log(
    `${color("slop-risk", BOLD)}: ${color(r.band, BAND_COLOR[r.band])} ` +
      color(`(${r.score}/1k words · ${r.distinctRules} distinct tells · weighted ${r.weighted})`, DIM),
  );
}

function auditOptions(args: ParsedArgs) {
  return { ignoreQuoted: Boolean(args.flags["ignore-quoted"]) };
}

const SEV_RANK: Record<Severity, number> = { error: 3, warning: 2, info: 1 };

// CI gate: returns the threshold severity if --max-severity was passed, else null.
function gateLevel(args: ParsedArgs): Severity | null {
  const v = args.flags["max-severity"];
  if (v === undefined) return null;
  return v === "error" || v === "warning" || v === "info" ? v : "warning";
}

function gateTripped(totals: Record<Severity, number>, level: Severity): boolean {
  return (["error", "warning", "info"] as Severity[]).some(
    (s) => SEV_RANK[s] >= SEV_RANK[level] && totals[s] > 0,
  );
}

// Exit 2 when the gate trips, 0 when clean; null = no gate, fall back to caller default.
function gateExit(args: ParsedArgs, totals: Record<Severity, number>): number | null {
  const level = gateLevel(args);
  if (!level) return null;
  const tripped = gateTripped(totals, level);
  if (tripped) console.error(`slop gate failed: findings at or above "${level}"`);
  return tripped ? 2 : 0;
}

function cmdAudit(args: ParsedArgs): number {
  const files = collectFiles(args.paths);
  const opts = auditOptions(args);
  const totals: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
  const wantRisk = Boolean(args.flags["slop-risk"]);
  const allFindings: Finding[] = [];
  let words = 0;
  const tally = (text: string, findings: Finding[]) => {
    if (wantRisk) {
      allFindings.push(...findings);
      words += countWords(text);
    }
  };
  if (files.length === 0) {
    const text = readStdin();
    const result = audit(text, opts);
    printFindings(null, result.findings);
    for (const k of Object.keys(totals) as Severity[]) totals[k] = result.summary.bySeverity[k];
    tally(text, result.findings);
  } else {
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      const result = audit(text, opts);
      printFindings(f, result.findings);
      for (const k of Object.keys(totals) as Severity[]) totals[k] += result.summary.bySeverity[k];
      tally(text, result.findings);
    }
    console.log("");
    printSummary(totals);
  }
  if (wantRisk) printSlopRisk(computeSlopRisk(allFindings, words));
  return gateExit(args, totals) ?? (totals.error > 0 ? 1 : 0);
}

function cmdLint(args: ParsedArgs): number {
  const files = collectFiles(args.paths);
  const opts = auditOptions(args);
  const out: Array<{ file: string | null; findings: Finding[] }> = [];
  const totals: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
  const tally = (r: ReturnType<typeof audit>) => {
    for (const k of Object.keys(totals) as Severity[]) totals[k] += r.summary.bySeverity[k];
  };
  if (files.length === 0) {
    const text = readStdin();
    const result = audit(text, opts);
    out.push({ file: null, findings: result.findings });
    tally(result);
  } else {
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      const result = audit(text, opts);
      out.push({ file: relative(process.cwd(), f), findings: result.findings });
      tally(result);
    }
  }
  process.stdout.write(JSON.stringify({ files: out }, null, 2) + "\n");
  return gateExit(args, totals) ?? (totals.error > 0 ? 1 : 0);
}

function cmdCritique(args: ParsedArgs): number {
  const files = collectFiles(args.paths);
  let text: string;
  if (files.length === 0) {
    text = readStdin();
  } else if (files.length === 1) {
    text = readFileSync(files[0], "utf8");
  } else {
    console.error("critique accepts at most one file (got " + files.length + ")");
    return 2;
  }
  const ruleIds = typeof args.flags.rules === "string" ? (args.flags.rules as string).split(",") : undefined;
  const genre = typeof args.flags.genre === "string" ? (args.flags.genre as string) : undefined;
  process.stdout.write(buildCritiquePrompt(text, ruleIds, genre) + "\n");
  return 0;
}

function cmdRules(args: ParsedArgs): number {
  const deterministic = listRules();
  if (args.flags.json) {
    const out = {
      deterministic: deterministic.map((r) => ({ id: r.id, name: r.name, severity: r.severity, description: r.description })),
      llm: llmRules.map((r) => ({ id: r.id, name: r.name, severity: r.severity, description: r.description })),
    };
    process.stdout.write(JSON.stringify(out, null, 2) + "\n");
    return 0;
  }
  console.log(color(`Deterministic (${deterministic.length}):`, BOLD));
  for (const r of deterministic) {
    console.log(`  ${severityTag(r.severity)} ${color(r.id, BOLD)}  ${r.name}`);
    console.log(`    ${color(r.description, DIM)}`);
  }
  console.log("");
  console.log(color(`LLM-judged (${llmRules.length}):`, BOLD));
  for (const r of llmRules) {
    console.log(`  ${severityTag(r.severity)} ${color(r.id, BOLD)}  ${r.name}`);
    console.log(`    ${color(r.description, DIM)}`);
  }
  return 0;
}

function cmdHelp(): number {
  console.log(`immaculate ¶  mark up prose before it ships

Usage:
  immaculate audit [paths...] [--ignore-quoted]   Detect findings, human-readable output
  immaculate lint  [paths...] [--ignore-quoted]   Detect findings, JSON output for LLM consumption
  immaculate critique [path] [--genre slug]       Print an LLM-critique prompt for the given file/stdin
  immaculate rules [--json]                       List every rule (deterministic + LLM-judged)
  immaculate skills <subcommand>                  Install or update the skill in your AI harness
  immaculate help

Flags:
  --ignore-quoted   Mask content inside straight or curly double quotes before matching,
                    so prose discussing AI tells doesn't trigger its own rules.
  --max-severity <error|warning|info>
                    CI gate (audit/lint): exit 2 if any finding is at or above this level.
                    Without it, audit/lint exit 1 only when errors exist.
  --slop-risk       (audit) Print a composite slop-risk band (low/elevated/high) from
                    finding density + breadth. Surface signal only; hollow-but-clean
                    prose is an LLM judgment (see critique / the substance class).

Exit codes: 0 clean · 1 errors found (default) · 2 gate tripped or usage error.

Install once globally:
  npm install -g immaculate-writing
  cd your-project && immaculate skills install

Or per-project without installing:
  npx immaculate-writing skills install
  npx immaculate-writing audit drafts/

Reads stdin if no paths are given. File extensions scanned: ${EXTENSIONS.join(", ")}.
Detection-only; nothing is ever auto-modified. The LLM decides what to change.
`);
  return 0;
}

const args = parseArgs(process.argv);
let exit = 0;
switch (args.command) {
  case "audit":
    exit = cmdAudit(args);
    break;
  case "lint":
    exit = cmdLint(args);
    break;
  case "critique":
    exit = cmdCritique(args);
    break;
  case "rules":
    exit = cmdRules(args);
    break;
  case "skills":
    exit = await runSkills(process.argv.slice(3));
    break;
  case "help":
  case "-h":
  case "--help":
    exit = cmdHelp();
    break;
  default:
    console.error(`unknown command: ${args.command}`);
    cmdHelp();
    exit = 2;
}
process.exit(exit);
