# The last breaking changes in 3.0

**Status: approved by Mike 2026-12-18.**

For whoever builds or reviews these four changes. Answers: what stops compiling or starts throwing in 3.0, and why the
other parked changes are not here.

## Intent

Nothing we mean to build should be left waiting for 4.0. Each change here makes a mistake that compiles or passes
silently today into an error. None changes what a correct program plays.

## The changes

1. **A kit refuses a channel narrower than the pose's values.** `Channel<number>` is accepted today for a value that is
   `number | string`, because TypeScript checks method parameters loosely. `Channel`'s callbacks become function
   properties, so the check is strict.
2. **`cue` refuses a patch written for a narrower subject** unless the spec limits the voice to those subjects, by
   `subjects` of the narrower type or a `target` that is a type guard. `blend`, bound cues, and shows follow the same rule.
   `Patch`'s callbacks become function properties.
3. **`setting<S, H>()` requires `state` and `host`** where `S` or `H` does not allow `undefined`. Today it returns a type
   that claims values nobody passed.
4. **`keys` throws for a stop's `handles` on a channel with a `lerpBy`.** They are ignored today. `pace` stays allowed, since
   it applies to every channel; `KeysOptions` says a `lerpBy` channel does not follow it.

## Approaches

| Approach | For | Against |
|---|---|---|
| **Function properties (picked)** | TypeScript does the checking; no runtime change | May worsen inference in companions and apps |
| `in`/`out` markers on the type parameters | Smaller diff | They declare variance, but methods are still compared loosely |
| Runtime checks at `cue` | Catches JavaScript too | blits cannot know a patch's subject type at run time |

Prototype 1 and 2 first. If inference gets worse for ordinary calls, stop and take it back to Mike.

## Not here

- Forgetting a primitive subject key, and a horizon for a paged mix: both only add API, so any 3.x can take them.
- Counting a subject as placed after `moved()`: a written position cannot be told from an unused zero, so unplaced
  subjects would appear at the origin. Dropped.
- Copying only plain data: withdraws documented promises, and a fold could write into a channel's rest. Dropped.

## Done when

Each change has type tests or a runtime test for what it refuses and for what it still takes, a **Breaking** entry in
`CHANGELOG.md`, and docs on the type concerned. The packages, apps, and site typecheck, and the full gate passes.
