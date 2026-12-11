# core.types.voice: saturation

Repeated blind reviews of the area `core.types.voice` (2 files, 835 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.26. `skulkr scour report core.types.voice` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.32 |    $0.03 |     2.1 |
|   2 | codex  |        7 |   3 |       14 |  10 |   4 |       20.3 |    6.3 |    30.9% | $0.33 |    $0.05 |     2.0 |
|   3 | codex  |       13 |   6 |       20 |  12 |   5 |       29.6 |    9.6 |    27.3% | $0.34 |    $0.05 |     2.5 |
|   4 | codex  |        6 |   4 |       24 |  15 |   6 |       38.1 |   14.1 |    32.0% | $0.43 |    $0.06 |     2.4 |
|   5 | codex  |        6 |   2 |       26 |  15 |   7 |       38.9 |   12.9 |    28.3% | $0.41 |    $0.07 |     2.3 |
|   6 | codex  |        7 |   1 |       27 |  15 |   6 |       42.6 |   15.6 |    25.9% | $0.51 |    $0.09 |     2.8 |
|   7 | codex  |       11 |   5 |       32 |  19 |   5 |       62.9 |   30.9 |    28.6% | $0.62 |    $0.09 |     3.1 |
|   8 | codex  |        9 |   1 |       33 |  18 |   7 |       53.3 |   20.3 |    23.1% | $0.40 |    $0.10 |     2.2 |
|   9 | codex  |        6 |   3 |       36 |  20 |   7 |       61.4 |   25.4 |    24.2% | $0.79 |    $0.12 |     9.2 |
|  10 | codex  |        8 |   4 |       40 |  22 |   9 |       64.2 |   24.2 |    24.0% | $0.61 |    $0.12 |     4.8 |
|  11 | codex  |        8 |   4 |       44 |  25 |   9 |       75.6 |   31.6 |    25.3% | $0.58 |    $0.12 |     3.7 |
|  12 | codex  |        6 |   1 |       45 |  24 |  10 |       71.4 |   26.4 |    22.8% | $0.60 |    $0.13 |     3.9 |
|  13 | codex  |        5 |   1 |       46 |  25 |  10 |       74.8 |   28.8 |    22.8% | $0.38 |    $0.14 |     2.5 |
|  14 | codex  |        7 |   1 |       47 |  25 |  11 |       73.4 |   26.4 |    21.3% | $0.71 |    $0.15 |     4.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        14 |       47 |       14.0 |   26.4 |    21.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                       | where                                           | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | The documented store load policy loses older frames at a paused mix time                                     | src/types/history.ts:50 (HistoryStore.load)     |     1 |    11 | medium   |
| D2  | SpanSpec accepts a remap that span always rejects                                                            | src/types/voice.ts:410 (SpanSpec)               |     1 |     2 | medium   |
| D3  | History revivers cannot return specs with host-typed weight signals                                          | src/types/history.ts:27 (HistoryOptions.revive) |     1 |     2 | medium   |
| D4  | One priority field controls both budgets when spans nest                                                     | src/types/voice.ts:414 (SpanSpec.priority)      |     1 |    11 | medium   |
| D5  | A fitted voice's documented initial seek is reset to zero                                                    | src/types/voice.ts:138 (VoiceSpec.seek)         |     1 |     1 | medium   |
| D6  | Owner hits are documented on the same clock as child starts even with a remap                                | src/types/voice.ts:393 (OwnerSpec.hits)         |     1 |     2 | medium   |
| D7  | The shared handle promises fade modes that owner handles reject                                              | src/types/voice.ts:566 (Handle.fade)            |     1 |     8 | medium   |
| D8  | An owner's weightOf can return a nonzero weight before any subject is probed                                 | src/types/voice.ts:580 (Handle.weightOf)        |     1 |     3 | medium   |
| D9  | An explicit read time can return a function patch value for an excluded subject                              | src/types/voice.ts:607 (Handle.read)            |     1 |     1 | medium   |
| D10 | Reading a backward infinite function voice loses its current frame                                           | src/types/voice.ts:607 (Handle.read)            |     1 |     1 | medium   |
| D11 | Timed fade documentation leaves out the immediate zero-duration case on a sleeping mix                       | src/types/voice.ts:567 (Handle.fade)            |     1 |     1 | low      |
| D12 | An accepted whole-voice fade with an undefined subject is routed to the subject-specific path.               | src/types/voice.ts:483 (VoiceFade.subject)      |     2 |     3 | medium   |
| D13 | The default backward seek uses remap length instead of the documented patch duration.                        | src/types/voice.ts:138 (VoiceSpec.seek)         |     2 |     2 | low      |
| D14 | The name documentation says anchors ignore the name field even though they use it to place voices.           | src/types/voice.ts:262 (VoiceSpec.name)         |     2 |     1 | low      |
| D15 | The axis weights documentation omits grouped vector constraints.                                             | src/types/voice.ts:200 (VoiceSpec.axes)         |     3 |     1 | low      |
| D16 | Exact catch-up can produce different state depending on when probes start.                                   | src/types/voice.ts:152 (VoiceSpec.catchUp)      |     3 |     1 | medium   |
| D17 | An explicit read can invoke a stateful patch before the subject has state.                                   | src/types/voice.ts:611 (Handle.read)            |     3 |     1 | medium   |
| D18 | A subject-specific fade-out can run while the whole voice is fading.                                         | src/types/voice.ts:566 (Handle.fade)            |     3 |     2 | medium   |
| D19 | A fade scheduled before a pending voice starts is delayed until the voice starts.                            | src/types/voice.ts:480 (VoiceFade.at)           |     3 |     4 | medium   |
| D20 | A same-frame replacement can inherit velocity from a motion that has never been probed.                      | src/types/voice.ts:243 (VoiceSpec.replaces)     |     3 |     1 | low      |
| D21 | The owner handle type accepts an ordinary voice handle                                                       | src/types/voice.ts:461 (OwnerHandle)            |     4 |     4 | medium   |
| D22 | Fade options allow a deadline on a timed fade and silently ignore it                                         | src/types/voice.ts:497 (VoiceFade.deadline)     |     4 |     5 | low      |
| D23 | The documented remainder gives the wrong position for a backward loop                                        | src/types/voice.ts:558 (Handle.elapsed)         |     4 |     1 | low      |
| D24 | A second fade replaces a scheduled fade before it starts                                                     | src/types/voice.ts:582 (Handle.fade)            |     4 |     2 | medium   |
| D25 | A voice descriptor does not make an owned voice eligible for paging                                          | src/types/voice.ts:95 (VoiceSpec.as)            |     5 |     4 | medium   |
| D26 | A pending handle can report NaN for its starting position after a mix seek                                   | src/types/voice.ts:557 (Handle.elapsed)         |     5 |     1 | low      |
| D27 | The documented store key makes the two transport clock records from one rebase overwrite each other          | src/types/history.ts:47 (HistoryStore.page)     |     6 |     1 | medium   |
| D28 | A child's rate ramp runs on its owner's time instead of mix time, contrary to the documented contract        | src/types/voice.ts:564 (Handle.ramp)            |     7 |     2 | medium   |
| D29 | A remapped function voice reports nonzero velocity while its pose is clamped at the remap edge               | src/types/voice.ts:162 (VoiceSpec.remap)        |     7 |     1 | medium   |
| D30 | A handle parked by a mix seek can still retarget the same patch on the new branch                            | src/types/voice.ts:608 (Handle.to)              |     7 |     1 | medium   |
| D31 | landed can report true before a known staggered subject has started moving                                   | src/types/voice.ts:632 (Handle.landed)          |     7 |     2 | medium   |
| D32 | A current-frame motion read can initialize a subject's state before the first probe                          | src/types/voice.ts:621 (Handle.read)            |     7 |     1 | low      |
| D33 | The span order documentation leaves out that ranks reorder children before they start                        | src/types/voice.ts:421 (SpanSpec.order)         |     8 |     1 | low      |
| D34 | Subject fade options accept whole-voice timing controls that are then ignored                                | src/types/voice.ts:531 (SubjectFade)            |     9 |     5 | medium   |
| D35 | Store load groups records without the mix in the key, so records from different mixes can mix together       | src/types/history.ts:52 (HistoryStore.load)     |     9 |     2 | medium   |
| D36 | A span's default spill can place a child before its documented earliest time                                 | src/types/voice.ts:37 (SpanHints.earliest)      |     9 |     1 | medium   |
| D37 | A subject fade requested while the whole voice is fading is ignored, although the docs say it applies        | src/types/voice.ts:599 (Handle.fade)            |    10 |     5 | medium   |
| D38 | An ordinary owner accepts a ballast hint that its parent span then ignores                                   | src/types/voice.ts:33 (SpanHints.ballast)       |    10 |     1 | low      |
| D39 | A cue typechecks with a patch that needs a narrower subject type than the mix provides                       | src/types/voice.ts:93 (VoiceSpec.patch)         |    10 |     1 | medium   |
| D40 | The history store type accepts asynchronous writes but gives no contract for when they complete              | src/types/history.ts:50 (HistoryStore.page)     |    10 |     1 | medium   |
| D41 | Rest fades accept a ramp duration and silently ignore it                                                     | src/types/voice.ts:508 (VoiceFade.over)         |    11 |     1 | medium   |
| D42 | A projected frame calls its finder once per subject instead of once per frame                                | src/types/voice.ts:78 (Finder.find)             |    11 |     2 | medium   |
| D43 | A tape branch timestamp can differ from the host time its type promises                                      | src/types/history.ts:143 (TapeBranch.timestamp) |    11 |     1 | low      |
| D44 | Instant spill cannot skip an arc child even when the child is weaker than its span                           | src/types/voice.ts:440 (SpanSpec.spill)         |    11 |     2 | medium   |
| D45 | A cue can give both an anchor and an explicit start time, and the explicit timestamp is silently thrown away | src/types/voice.ts:275 (VoiceSpec.anchor)       |    12 |     1 | low      |
| D46 | The owner remap type allows the window to be left out, though every owner needs one                          | src/types/voice.ts:384 (OwnerSpec.remap)        |    13 |     1 | low      |
| D47 | A fade backdated to before now on an already-live voice starts later than its declared time                  | src/types/voice.ts:500 (VoiceFade)              |    14 |     1 | low      |
| D48 | Trace accepts numeric channel keys that its lookup rejects                                                   | src/types/trace.ts:65 (NumberChannel)           |     – |     0 | low      |
| D49 | Approximate trace documentation promises uniform point spacing                                               | src/types/trace.ts:50 (Run.exact)               |     – |     0 | low      |
| D50 | The trace grid limit is documented in points but enforced in intervals.                                      | src/types/trace.ts:9 (TraceOptions.grid)        |     – |     0 | low      |
| D51 | An exact trace can omit a jump at the end of its window                                                      | src/types/trace.ts:47 (Run.exact)               |     – |     0 | medium   |
| D52 | Exact traces erase small jumps inside the window                                                             | src/types/trace.ts:47 (Run.exact)               |     – |     0 | low      |
| D53 | Run's interpolation instructions leave out bends, so a reader interpolates traces wrongly                    | src/types/trace.ts:37 (Run)                     |     – |     0 | low      |
| D54 | A sampled trace draws a slope into a known jump at the window end                                            | src/types/trace.ts:39 (Run)                     |     – |     0 | medium   |
| D55 | A trace covering a single timestamp marks an exact sample as approximate                                     | src/types/trace.ts:53 (Run.exact)               |     – |     0 | medium   |
| D56 | Trace can mix cached values from before a touch with fresh values from after it in one result                | src/types/trace.ts:73 (Trace)                   |     – |     0 | medium   |
| D57 | The trace point format gives a left-continuous jump the wrong value at the jump time                         | src/types/trace.ts:39 (Run)                     |     – |     0 | medium   |
| D58 | A pair of square waves yields an exactly representable trace that is marked inexact                          | src/types/trace.ts:56 (Run.exact)               |     – |     0 | low      |
