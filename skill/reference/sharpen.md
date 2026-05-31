# sharpen

A directional command. It pushes prose *toward* the writer's distinctive voice instead of away from tells — the generative counterpart to `humanize`. The strongest defense against reading as AI is sounding unmistakably like a specific person: their rhythm, their recurring metaphors, the unexpected word only they would choose.

## Source

The voice-flattening problem: AI homogenizes idiolect, so independent writers start to sound like the same model. impeccable's directional commands (push, don't only trim) applied to prose. `VOICE.md` is the reference; this command amplifies it.

## Load before running

- `VOICE.md`: **required to do this well.** Read `Signatures` (habits to amplify), `stance`, `audience`, recurring metaphor domain. Without it, run with a one-line notice and use nearby paragraphs as the voice sample; nudge `teach` once.
- [_readers.md](_readers.md): who the sharpened voice is aimed at.

Universal laws, the proposal ritual, and the editor slop test apply.

## Procedure

1. Establish the voiceprint. From `VOICE.md Signatures` (or 3–4 adjacent paragraphs), name 2–4 concrete markers: sentence-length habit, a recurring metaphor domain, punctuation tics the writer owns, characteristic diction.
2. Find the flat spots. Run `immaculate critique <target>` and keep `distinctive-vs-generic` and `voice-consistency`; also read for passages that state the writer's point in the model's default cadence rather than theirs.
3. Propose sharper alternatives that carry **at least one named marker** from step 1 — a turn of phrase, an unexpected but writer-true word, a rhythm break. Three options per flat spot, each cleared through the proposal ritual.
4. Preserve, don't impersonate. Amplify markers the writer already uses; never bolt on a persona they don't have.

## Output shape

```
# Sharpen — <file>

## Voiceprint
- <marker 1> · <marker 2> · <marker 3>   (source: VOICE.md Signatures / paragraph N)

## Flat spots (N)
1. line:col `<rule-id>` — "<generic>"
   → A: <option carrying marker X>
   → B: <option carrying marker Y>
   (each preserves meaning; differs in voice, not claim)
```

## Anti-patterns

- **Inventing a persona.** Sharpening amplifies the writer's real markers; it doesn't install quirks they don't have.
- **Mistaking loud for distinctive.** More adjectives and em-dashes isn't voice; a precise, characteristic word is.
- **Over-sharpening into mannerism.** If every sentence performs the voice, it reads as a bit. Sharpen the flat spots, leave the rest.
- **Voice over sense.** Never trade clarity or accuracy for a more "you" phrasing.
