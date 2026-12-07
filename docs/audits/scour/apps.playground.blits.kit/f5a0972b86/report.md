# apps.playground.blits.kit: saturation

Repeated blind reviews of the area `apps.playground.blits.kit` (7 files, 860 lines) at the frozen commit
`f5a0972b86`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (9.6%). The next defect should cost about $0.39. `skulkr scour report apps.playground.blits.kit` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.33 |    $0.04 |     2.4 |
|   2 | codex  |       12 |   6 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.41 |    $0.05 |     3.2 |
|   3 | codex  |       14 |   3 |       17 |   6 |   5 |       19.4 |    2.4 |     9.6% | $0.66 |    $0.08 |     4.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       17 |       19.4 |    2.4 |     9.6% |       – |
| all sources | Chao2     |         3 |       17 |        3.0 |    2.4 |     9.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                          | where                                                   | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------|---------------------------------------------------------|------:|------:|----------|
| D1  | Explicit keyframe eases can be silently discarded when editing another channel at the same time | apps/playground/src/blits/keys.ts:57 (stopsOf)          |     1 |     3 | medium   |
| D2  | Moving a key drops its step easing                                                              | apps/playground/src/blits/keys.ts:63 (stopsOf)          |     1 |     3 | medium   |
| D3  | Named easing selections make saved compositions fail to load                                    | apps/playground/src/blits/easing.ts:36 (toBlits)        |     1 |     3 | high     |
| D4  | Score traces skip stateful playback on frames between samples                                   | apps/playground/src/blits/course.ts:126 (tracing)       |     1 |     3 | medium   |
| D5  | A solo blend can take a different share from the full blend                                     | apps/playground/src/blits/cueBlend.ts:38 (cueBlend)     |     1 |     3 | medium   |
| D6  | Invalid packed RGB key values silently become other colors                                      | apps/playground/src/blits/spec.ts:187 (mixedStop)       |     1 |     3 | low      |
| D7  | The score can sample the wrong frame when the composition ends between frames                   | apps/playground/src/blits/course.ts:54 (frames)         |     1 |     2 | low      |
| D8  | Invalid weight-expression results bypass the voice fault handler                                | apps/playground/src/blits/spec.ts:85 (specOf)           |     1 |     2 | medium   |
| D9  | Score weights can reuse a previous frame's readings after a failed pull                         | apps/playground/src/blits/course.ts:85 (weighing)       |     2 |     1 | medium   |
| D10 | Editing the timeline erases coincident keys that form a jump                                    | apps/playground/src/blits/keys.ts:53 (stopsOf)          |     2 |     2 | medium   |
| D11 | A fully transparent multiply voice can show an opaque color track                               | apps/playground/src/blits/course.ts:143 (tracing)       |     2 |     1 | medium   |
| D12 | A motion can accept an option that its constructor silently ignores                             | apps/playground/src/blits/spec.ts:277 (patchOf)         |     2 |     2 | medium   |
| D13 | Vector glide bounds compile but cannot round-trip through composition files                     | apps/playground/src/blits/spec.ts:281 (patchOf)         |     2 |     2 | medium   |
| D14 | Reversed glide bounds pass validation                                                           | apps/playground/src/blits/spec.ts:163 (boundsRefusalOf) |     2 |     1 | low      |
| D15 | The key graph omits patch and channel easing.                                                   | apps/playground/src/blits/keys.ts:34 (tracksOf)         |     3 |     1 | medium   |
| D16 | Timeline interpolation ignores the composition's color and turn rules.                          | apps/playground/src/blits/keys.ts:7 (interpolateOf)     |     3 |     1 | medium   |
| D17 | Timeline insertion seeds a delayed channel from the wrong point in its motion.                  | apps/playground/src/blits/keys.ts:35 (tracksOf)         |     3 |     1 | medium   |
| D18 | Solo traces skip the frame reads that drive stateful signals                                    | apps/playground/src/blits/course.ts:124 (tracing)       |     – |     0 | medium   |
| D19 | Custom score sampling counts can make track construction throw                                  | apps/playground/src/blits/course.ts:167 (tracksOf)      |     – |     0 | low      |
| D20 | Keyframes silently wrap colors outside the authored RGB range                                   | apps/playground/src/blits/spec.ts:185 (mixedStop)       |     – |     0 | medium   |
| D21 | Bounded glides accept an inverted interval and settle at the wrong edge                         | apps/playground/src/blits/spec.ts:159 (boundsRefusalOf) |     – |     0 | medium   |
| D22 | Misspelled motion options are accepted and silently ignored                                     | apps/playground/src/blits/spec.ts:275 (patchOf)         |     – |     0 | low      |
| D23 | A solo blend member can use a different blend position from the full mix.                       | apps/playground/src/blits/cueBlend.ts:38 (cueBlend)     |     – |     0 | medium   |
| D24 | Tween velocity is accepted but has no effect.                                                   | apps/playground/src/blits/spec.ts:275 (patchOf)         |     – |     0 | low      |
| D25 | A voice weight that returns the wrong type is silently coerced.                                 | apps/playground/src/blits/spec.ts:86 (specOf)           |     – |     0 | medium   |
| D26 | Nearest-frame sampling shifts earlier samples when the last frame is short                      | apps/playground/src/blits/course.ts:54 (frames)         |     – |     0 | low      |
| D27 | Vector glide bounds are accepted by the compiler but cannot be loaded                           | apps/playground/src/blits/spec.ts:280 (patchOf)         |     – |     0 | medium   |
| D28 | A transparent multiply layer produces an opaque color on the score                              | apps/playground/src/blits/course.ts:143 (tracing)       |     – |     0 | medium   |
| D29 | A color tween with a failing duration expression falls back to a vector                         | apps/playground/src/blits/spec.ts:149 (fallbackOf)      |     – |     0 | medium   |
| D30 | A blank score changes which voices can answer an anchor                                         | apps/playground/src/blits/spec.ts:112 (markInto)        |     – |     0 | medium   |
| D31 | A solo blend can share a role with an unrelated voice                                           | apps/playground/src/blits/cueBlend.ts:39 (cueBlend)     |     – |     0 | medium   |
| D32 | An invalid numeric color becomes an opaque black contribution                                   | apps/playground/src/blits/spec.ts:211 (patchOf)         |     – |     0 | medium   |
| D33 | Keyframe playback ignores the selected channel interpolation.                                   | apps/playground/src/blits/spec.ts:179 (patchOf)         |     – |     0 | medium   |
| D34 | A valid scalar glide bounds option is rejected as a nonnumber.                                  | apps/playground/src/blits/spec.ts:253 (patchOf)         |     – |     0 | medium   |
| D35 | Solo mixes retain blend members that the full mix rejected.                                     | apps/playground/src/blits/cueBlend.ts:37 (cueBlend)     |     – |     0 | medium   |
| D36 | Color functions that return nonfinite values contribute black without raising a runtime fault.  | apps/playground/src/blits/spec.ts:158 (mixedDelta)      |     – |     0 | medium   |
| D37 | The replace-color documentation promises a weighted fade, but the color switches abruptly.      | apps/playground/src/blits/kit.ts:125 (ColorRuleSpec)    |     – |     0 | low      |
| D38 | Solo tracks omit numeric channels set to Last.                                                  | apps/playground/src/blits/course.ts:78 (coursesOf)      |     – |     0 | medium   |
| D39 | Recomputing tracks can block the editor on supported large compositions.                        | apps/playground/src/blits/course.ts:49 (coursesOf)      |     – |     0 | medium   |
| D40 | Course sampling leaves the final partial frame unrepresented.                                   | apps/playground/src/blits/course.ts:41 (coursesOf)      |     – |     0 | medium   |
| D41 | Bare groups can show full course weight before starting.                                        | apps/playground/src/blits/course.ts:54 (coursesOf)      |     – |     0 | medium   |
| D42 | A failed solo pull can throw out of track generation.                                           | apps/playground/src/blits/course.ts:59 (coursesOf)      |     – |     0 | medium   |
| D43 | Sparse vector results pass motion and patch value validation.                                   | apps/playground/src/blits/spec.ts:144 (refusalOf)       |     – |     0 | medium   |
| D44 | A target expression can silently select subjects it meant to exclude.                           | apps/playground/src/blits/spec.ts:76 (specOf)           |     – |     0 | low      |
| D45 | An unwritten color can appear as a changing color track                                         | apps/playground/src/blits/course.ts:64 (coursesOf)      |     – |     0 | low      |
| D46 | The score sampler creates unnamed mixes                                                         | apps/playground/src/blits/course.ts:32 (coursesOf)      |     – |     0 | low      |
