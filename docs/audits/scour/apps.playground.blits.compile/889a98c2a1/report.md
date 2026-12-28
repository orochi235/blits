# apps.playground.blits.compile: saturation

Repeated blind reviews of the area `apps.playground.blits.compile` (6 files, 461 lines) at the frozen commit
`889a98c2a1`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next defect would cost about $0.43, over the limit of $0.41 (4× the $0.10 going rate). The next defect should cost about $0.43. `skulkr ledger report apps.playground.blits.compile` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   5 |        7 |   7 |   0 |          – |      – |        – | $0.35 |    $0.05 |     2.2 |
|   2 | codex  |        6 |   1 |        8 |   4 |   4 |        9.0 |    1.0 |    11.1% | $0.31 |    $0.08 |     3.9 |
|   3 | codex  |        5 |   0 |        8 |   2 |   4 |        8.3 |    0.3 |     4.2% | $0.34 |    $0.13 |     2.8 |
|   4 | codex  |        3 |   3 |       11 |   5 |   4 |       13.3 |    2.3 |    17.2% | $0.47 |    $0.13 |     2.9 |
|   5 | codex  |        2 |   1 |       12 |   5 |   5 |       14.0 |    2.0 |    15.9% | $0.42 |    $0.16 |     2.6 |
|   6 | codex  |        5 |   1 |       13 |   3 |   7 |       13.5 |    0.5 |     6.0% | $0.39 |    $0.18 |     2.1 |
|   7 | codex  |        3 |   0 |       13 |   3 |   5 |       13.8 |    0.8 |     6.7% | $0.42 |    $0.21 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        5 |        5.0 |    0.0 |     4.6% |       – |
| all sources | Chao2     |        15 |       18 |        7.0 |    0.6 |     4.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                    | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Enabling solos duplicates named-score announcements in the full mix                            | apps/playground/src/blits/compile.ts:87 (compile)        |     1 |     1 | medium   |
| D2  | A solo can satisfy a named-score query with a copy of the querying voice                       | apps/playground/src/blits/compile.ts:91 (compile)        |     – |     0 | medium   |
| D3  | The letters stage renders combining accents in separate cells                                  | apps/playground/src/blits/stage.ts:16 (subjectsOf)       |     – |     0 | medium   |
| D4  | An empty event tag applies different filters to booking and draining.                          | apps/playground/src/blits/events.ts:43 (EventLog.attach) |     – |     0 | low      |
| D5  | Read-only score builds still announce themselves to the debug panel.                           | apps/playground/src/blits/compile.ts:81 (compile)        |     1 |     3 | medium   |
| D6  | Disposing the player leaves its booker hooked                                                  | apps/playground/src/blits/events.ts:32 (EventLog)        |     – |     0 | low      |
| D7  | Unnamed builds create unnamed mixes for the score and diagrams                                 | apps/playground/src/blits/compile.ts:83 (compile)        |     – |     0 | low      |
| D8  | A generated solo score can reuse an authored score.                                            | apps/playground/src/blits/compile.ts:136 (soloScoresOf)  |     1 |     3 | low      |
| D9  | Fitted nested spans place their budget and hits using the authored seek.                       | apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)  |     1 |     2 | medium   |
| D10 | An outer owner masks an inner group's fade when both end together.                             | apps/playground/src/blits/scoreHeaders.ts:82 (cutUnder)  |     1 |     2 | medium   |
| D11 | A group header misdraws a fade-in interrupted by a fade-out.                                   | apps/playground/src/blits/scoreHeaders.ts:39 (headerOf)  |     1 |     2 | medium   |
| D12 | Authored announcements follow host time when playback speed changes.                           | apps/playground/src/blits/compile.ts:92 (compile)        |     1 |     2 | medium   |
| D13 | A stopped group's hit at its initial reading is booked but omitted from the score.             | apps/playground/src/blits/scoreHeaders.ts:71 (hitTimes)  |     2 |     1 | low      |
| D14 | Invalid packed RGB key values silently become other colors                                     | apps/playground/src/blits/spec.ts:187 (mixedStop)        |     – |     0 | low      |
| D15 | Invalid weight-expression results bypass the voice fault handler                               | apps/playground/src/blits/spec.ts:85 (specOf)            |     – |     0 | medium   |
| D16 | A motion can accept an option that its constructor silently ignores                            | apps/playground/src/blits/spec.ts:277 (patchOf)          |     – |     0 | medium   |
| D17 | Vector glide bounds compile but cannot round-trip through composition files                    | apps/playground/src/blits/spec.ts:281 (patchOf)          |     – |     0 | medium   |
| D18 | Reversed glide bounds pass validation                                                          | apps/playground/src/blits/spec.ts:163 (boundsRefusalOf)  |     – |     0 | low      |
| D19 | Keyframes silently wrap colors outside the authored RGB range                                  | apps/playground/src/blits/spec.ts:185 (mixedStop)        |     – |     0 | medium   |
| D20 | Bounded glides accept an inverted interval and settle at the wrong edge                        | apps/playground/src/blits/spec.ts:159 (boundsRefusalOf)  |     – |     0 | medium   |
| D21 | Misspelled motion options are accepted and silently ignored                                    | apps/playground/src/blits/spec.ts:275 (patchOf)          |     – |     0 | low      |
| D22 | Tween velocity is accepted but has no effect.                                                  | apps/playground/src/blits/spec.ts:275 (patchOf)          |     – |     0 | low      |
| D23 | A voice weight that returns the wrong type is silently coerced.                                | apps/playground/src/blits/spec.ts:86 (specOf)            |     – |     0 | medium   |
| D24 | Vector glide bounds are accepted by the compiler but cannot be loaded                          | apps/playground/src/blits/spec.ts:280 (patchOf)          |     – |     0 | medium   |
| D25 | A color tween with a failing duration expression falls back to a vector                        | apps/playground/src/blits/spec.ts:149 (fallbackOf)       |     – |     0 | medium   |
| D26 | A blank score changes which voices can answer an anchor                                        | apps/playground/src/blits/spec.ts:112 (markInto)         |     – |     0 | medium   |
| D27 | An invalid numeric color becomes an opaque black contribution                                  | apps/playground/src/blits/spec.ts:211 (patchOf)          |     – |     0 | medium   |
| D28 | Keyframe playback ignores the selected channel interpolation.                                  | apps/playground/src/blits/spec.ts:179 (patchOf)          |     – |     0 | medium   |
| D29 | A valid scalar glide bounds option is rejected as a nonnumber.                                 | apps/playground/src/blits/spec.ts:253 (patchOf)          |     – |     0 | medium   |
| D30 | Color functions that return nonfinite values contribute black without raising a runtime fault. | apps/playground/src/blits/spec.ts:158 (mixedDelta)       |     – |     0 | medium   |
| D31 | The replace-color documentation promises a weighted fade, but the color switches abruptly.     | apps/playground/src/blits/kit.ts:125 (ColorRuleSpec)     |     – |     0 | low      |
| D32 | Sparse vector results pass motion and patch value validation.                                  | apps/playground/src/blits/spec.ts:144 (refusalOf)        |     – |     0 | medium   |
| D33 | A target expression can silently select subjects it meant to exclude.                          | apps/playground/src/blits/spec.ts:76 (specOf)            |     – |     0 | low      |
| D34 | Duplicate writes in an imported function patch fold the same value twice                       | apps/playground/src/blits/spec.ts:264 (patchOf)          |     – |     0 | low      |
| D35 | A function patch with all write boxes unchecked compiles but fails to reload                   | apps/playground/src/blits/spec.ts:264 (patchOf)          |     – |     0 | medium   |
| D36 | Function patches accept arrays where the authoring format requires packed RGB.                 | apps/playground/src/blits/spec.ts:248 (patchOf)          |     – |     0 | medium   |
| D37 | An exception while reading a function patch result bypasses the voice fault counter.           | apps/playground/src/blits/spec.ts:248 (patchOf)          |     – |     0 | medium   |
| D38 | An invalid function result still participates in a role handoff.                               | apps/playground/src/blits/spec.ts:260 (patchOf)          |     – |     0 | medium   |
| D39 | A loaded empty role is silently stripped from plain voices.                                    | apps/playground/src/blits/spec.ts:104 (specOf)           |     – |     0 | low      |
| D40 | An authored score can collide with a generated solo score.                                     | apps/playground/src/blits/compile.ts:140 (soloScoresOf)  |     – |     0 | medium   |
| D41 | Solo copies of named announcements appear in the full mix's event log.                         | apps/playground/src/blits/compile.ts:94 (compile)        |     – |     0 | medium   |
| D42 | Read-only compiles announce temporary mixes to panel subscribers.                              | apps/playground/src/blits/compile.ts:130 (compile)       |     – |     0 | medium   |
| D43 | Editing the stage resets the booker's clock jump                                               | apps/playground/src/blits/events.ts:36 (EventLog)        |     4 |     3 | medium   |
| D44 | Bidirectional formatting marks take up visible stage columns                                   | apps/playground/src/blits/stage.ts:61 (subjectsOf)       |     4 |     4 | medium   |
| D45 | Glide bounds reject valid per-subject expressions                                              | apps/playground/src/blits/spec.ts:324 (patchOf)          |     4 |     3 | medium   |
| D46 | Changing the event tag erases the running event log                                            | apps/playground/src/blits/events.ts:66 (EventLog.retag)  |     5 |     2 | medium   |
| D47 | Non-unit booker rates schedule ahead at the wrong clock time                                   | apps/playground/src/blits/events.ts:48 (EventLog.attach) |     6 |     1 | medium   |
