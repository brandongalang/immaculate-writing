# de-hedge

A directional command. It strips the over-positivity and over-qualification that make AI prose feel sycophantic and weightless, and pushes the writer to take a position. AI writing skews measurably cheerful and hedged; `de-hedge` is the dial that turns that down.

## Source

The substance class in [_ai-tell-catalog.md](_ai-tell-catalog.md) (artificial cheerfulness, over-attribution). Williams on directness; Orwell on never using a long hedge where a plain claim will do. AI text scores far higher on positive sentiment and affirms more than humans do; the tell is prose that can't be argued with because it never commits.

## Load before running

- [_ai-tell-catalog.md](_ai-tell-catalog.md): substance class.
- `VOICE.md` if present: `stance` (claim / explain / persuade / narrate) sets how much the writer should commit.

Universal laws, the proposal ritual, and the editor slop test apply.

## Procedure

1. Find the hedging and the cheer. Run `immaculate lint <target>` (keep `weasel-hedges`, `boosters`) and `immaculate critique <target>` (keep `artificial-cheerfulness`, `sycophantic-tone`, `excessive-balance`).
2. Classify each: **hedge** (qualifier draining a claim — "it could be argued", "somewhat", "in many cases"), **cheer** (unearned positivity — "exciting", "thriving", "a bright future"), or **false balance** (a "however" that walks back a real point).
3. Propose the committed version: cut the qualifier, or state the claim and let the writer disagree. Where a hedge is honest (genuine uncertainty), keep it and say why. Run the proposal ritual.
4. Don't invert into contrarianism. The goal is a defensible position, not manufactured negativity.

## Output shape

```
# De-hedge — <file>

## Hedges (N)
1. line:col `<rule-id>` — "<hedged>" → "<committed>"   (kept: <reason> if genuine uncertainty)

## Cheer (N)
1. line:col — "<upbeat filler>" → "<neutral / earned>"

## False balance (N)
1. line:col — "<X, however Y>" → <take the position, or name the real tension>
```

## Anti-patterns

- **Stripping honest uncertainty.** "We think, but haven't measured" is a true hedge; keep it, flag the missing measurement.
- **Cheer → gloom.** De-hedging is committing, not souring. Don't add negativity that isn't the writer's view.
- **Flattening a careful concession.** A real counterargument the writer engages is not false balance; the empty reflexive "however" is.
