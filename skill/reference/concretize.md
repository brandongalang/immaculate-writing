# concretize

A directional command. Where the reductive commands cut, `concretize` *adds*: it replaces abstractions with the specific the prose is missing — a name, a number, a date, a lived detail, a worked example. Slop is fluent and empty; the antidote is specificity. The engine never writes; `concretize` proposes, and the writer supplies the fact.

## Source

The substance class in [_ai-tell-catalog.md](_ai-tell-catalog.md). "Show, don't tell" (King). The durable AI-slop signal isn't punctuation; it's prose that regresses to the generic — "a revolutionary milestone" where "the first train-coupling device" belongs.

## Load before running

- [_ai-tell-catalog.md](_ai-tell-catalog.md): the substance class.
- `VOICE.md` if present: the writer's domain, so proposed specifics are drawn from their world (their metaphors, their numbers), not invented.

Universal laws, the proposal ritual, and the editor slop test (in `SKILL.md`) apply.

## Procedure

1. Find the abstractions. Run `immaculate critique <target>` and keep `significance-puffing`, `distinctive-vs-generic`, `abstract-without-concrete`, `unsupported-claim`, `claim-without-support` findings. Also read for vague nouns ("solutions", "impact", "stakeholders") and adjectives standing in for evidence ("significant", "powerful").
2. For each, decide the **kind** of specific it wants: a number, a name, a date, an example, or a sensory detail.
3. Propose the concrete as a **slot the writer fills**, not an invented fact. "What was the actual number here?" beats fabricating one. Run each proposal through the proposal ritual; anchor the framing in nearby voice.
4. If the writer can't supply a specific, that's the finding: the claim may be empty and should be cut. Say so.

## Output shape

```
# Concretize — <file>

## Abstractions to ground (N)
1. line:col `<rule-id>` — "<vague text>"
   wants: <number | name | date | example | detail>
   → <proposed sentence with a [FILL: …] slot, or a concrete drawn from VOICE.md>

## Cut candidates (N)
1. line:col — "<claim>" — no specific available; likely empty. Cut or substantiate.
```

## Anti-patterns

- **Inventing facts.** Never fabricate a number or source to fill a slot. Mark it `[FILL: …]` and ask.
- **Trading one abstraction for another.** "leverage synergies" → "drive impact" is not concretizing. The fix is a specific, or a cut.
- **Over-concretizing voice.** A deliberately abstract thesis sentence can stay abstract if the paragraph beneath it delivers the specifics.
