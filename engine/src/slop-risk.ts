import type { Finding, Severity } from "./types.js";

export type SlopBand = "low" | "elevated" | "high";

export interface SlopRisk {
  band: SlopBand;
  score: number; // severity-weighted hits per 1000 words
  weighted: number;
  distinctRules: number;
  totalWords: number;
}

const WEIGHT: Record<Severity, number> = { error: 3, warning: 1, info: 0.3 };

/**
 * Heuristic, deterministic slop-risk read computed from audit findings: density
 * (severity-weighted hits per 1000 words) combined with breadth (how many
 * distinct tells fired). A piece that trips many different tells, or a few
 * severe ones, reads as slop even if no single rule is alarming.
 *
 * This is the SURFACE signal only. Hollow-but-clean prose — fluent, trips no
 * rule, but says nothing — is an LLM judgment; see `critique` / `polish` and the
 * substance class. A "low" band here does not certify substance.
 */
export function computeSlopRisk(findings: Finding[], totalWords: number): SlopRisk {
  const weighted = findings.reduce((sum, f) => sum + (WEIGHT[f.severity] ?? 0), 0);
  const distinctRules = new Set(findings.map((f) => f.ruleId)).size;
  const score = (weighted / Math.max(totalWords, 1)) * 1000;
  const hasError = findings.some((f) => f.severity === "error");
  let band: SlopBand = "low";
  if (score >= 8 || (hasError && distinctRules >= 5)) band = "high";
  else if (score >= 3 || distinctRules >= 4) band = "elevated";
  return { band, score: Math.round(score * 10) / 10, weighted, distinctRules, totalWords };
}
