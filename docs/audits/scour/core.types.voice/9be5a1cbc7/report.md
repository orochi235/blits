# core.types.voice: saturation

Repeated blind reviews of the area `core.types.voice` (2 files, 835 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.24. `skulkr ledger report core.types.voice` rewrites this file from the ledger.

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
|   6 | codex  |        7 |   1 |       27 |  15 |   7 |       40.4 |   13.4 |    26.3% | $0.51 |    $0.09 |     2.8 |
|   7 | codex  |       11 |   5 |       32 |  19 |   6 |       57.8 |   25.8 |    29.1% | $0.62 |    $0.09 |     3.1 |
|   8 | codex  |        9 |   1 |       33 |  19 |   7 |       55.6 |   22.6 |    26.0% | $0.40 |    $0.10 |     2.2 |
|   9 | codex  |        6 |   3 |       36 |  22 |   7 |       66.7 |   30.7 |    29.1% | $0.79 |    $0.12 |     9.2 |
|  10 | codex  |        8 |   4 |       40 |  24 |   9 |       68.8 |   28.8 |    28.8% | $0.61 |    $0.12 |     4.8 |
|  11 | codex  |        8 |   4 |       44 |  27 |   9 |       80.8 |   36.8 |    30.1% | $0.58 |    $0.12 |     3.7 |
|  12 | codex  |        6 |   1 |       45 |  27 |   9 |       82.1 |   37.1 |    28.9% | $0.60 |    $0.13 |     3.9 |
|  13 | codex  |        5 |   1 |       46 |  28 |   9 |       86.2 |   40.2 |    29.2% | $0.38 |    $0.14 |     2.5 |
|  14 | codex  |        7 |   1 |       47 |  29 |   9 |       90.4 |   43.4 |    29.1% | $0.71 |    $0.15 |     4.6 |
|  15 | codex  |        4 |   4 |       51 |  33 |   9 |      107.5 |   56.5 |    32.1% | $0.46 |    $0.15 |     2.3 |
|  16 | codex  |        7 |   6 |       57 |  38 |  10 |      124.7 |   67.7 |    34.6% | $0.51 |    $0.14 |     2.7 |
|  17 | codex  |        6 |   4 |       61 |  41 |  10 |      140.1 |   79.1 |    35.5% | $0.46 |    $0.14 |     2.2 |
|  18 | codex  |        4 |   1 |       62 |  40 |  12 |      125.0 |   63.0 |    33.3% | $0.50 |    $0.14 |     2.8 |
|  19 | codex  |        4 |   1 |       63 |  41 |  10 |      142.6 |   79.6 |    33.3% | $0.45 |    $0.15 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       16 |       42.4 |   26.4 |    46.1% |       – |
| all sources | Chao2     |        19 |       63 |       19.0 |   79.6 |    33.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id   | defect                                                                                                                       | where                                                          | first | codex | severity |
|------|------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------|------:|------:|----------|
| D1   | The documented store load policy loses older frames at a paused mix time                                                     | src/types/history.ts:50 (HistoryStore.load)                    |     1 |     8 | medium   |
| D2   | SpanSpec accepts a remap that span always rejects                                                                            | src/types/voice.ts:410 (SpanSpec)                              |     1 |     2 | medium   |
| D3   | History revivers cannot return specs with host-typed weight signals                                                          | src/types/history.ts:27 (HistoryOptions.revive)                |     1 |     2 | medium   |
| D4   | One priority field controls both budgets when spans nest                                                                     | src/types/voice.ts:414 (SpanSpec.priority)                     |     1 |    11 | medium   |
| D5   | A fitted voice's documented initial seek is reset to zero                                                                    | src/types/voice.ts:138 (VoiceSpec.seek)                        |     1 |     1 | medium   |
| D6   | Owner hits are documented on the same clock as child starts even with a remap                                                | src/types/voice.ts:393 (OwnerSpec.hits)                        |     1 |     2 | medium   |
| D7   | The shared handle promises fade modes that owner handles reject                                                              | src/types/voice.ts:566 (Handle.fade)                           |     1 |     3 | medium   |
| D8   | An owner's weightOf can return a nonzero weight before any subject is probed                                                 | src/types/voice.ts:580 (Handle.weightOf)                       |     1 |     3 | medium   |
| D9   | An explicit read time can return a function patch value for an excluded subject                                              | src/types/voice.ts:607 (Handle.read)                           |     1 |     1 | medium   |
| D10  | Reading a backward infinite function voice loses its current frame                                                           | src/types/voice.ts:607 (Handle.read)                           |     1 |     1 | medium   |
| D11  | Timed fade documentation leaves out the immediate zero-duration case on a sleeping mix                                       | src/types/voice.ts:567 (Handle.fade)                           |     1 |     1 | low      |
| D12  | An accepted whole-voice fade with an undefined subject is routed to the subject-specific path.                               | src/types/voice.ts:483 (VoiceFade.subject)                     |     2 |     2 | medium   |
| D13  | The default backward seek uses remap length instead of the documented patch duration.                                        | src/types/voice.ts:138 (VoiceSpec.seek)                        |     2 |     2 | low      |
| D14  | The name documentation says anchors ignore the name field even though they use it to place voices.                           | src/types/voice.ts:262 (VoiceSpec.name)                        |     2 |     1 | low      |
| D15  | The axis weights documentation omits grouped vector constraints.                                                             | src/types/voice.ts:200 (VoiceSpec.axes)                        |     3 |     1 | low      |
| D16  | Exact catch-up can produce different state depending on when probes start.                                                   | src/types/voice.ts:152 (VoiceSpec.catchUp)                     |     3 |     1 | medium   |
| D17  | An explicit read can invoke a stateful patch before the subject has state.                                                   | src/types/voice.ts:611 (Handle.read)                           |     3 |     1 | medium   |
| D18  | A subject-specific fade-out can run while the whole voice is fading.                                                         | src/types/voice.ts:566 (Handle.fade)                           |     3 |     1 | medium   |
| D19  | A fade scheduled before a pending voice starts is delayed until the voice starts.                                            | src/types/voice.ts:480 (VoiceFade.at)                          |     3 |     1 | medium   |
| D20  | A same-frame replacement can inherit velocity from a motion that has never been probed.                                      | src/types/voice.ts:243 (VoiceSpec.replaces)                    |     3 |     1 | low      |
| D21  | The owner handle type accepts an ordinary voice handle                                                                       | src/types/voice.ts:461 (OwnerHandle)                           |     4 |     4 | medium   |
| D22  | Fade options allow a deadline on a timed fade and silently ignore it                                                         | src/types/voice.ts:497 (VoiceFade.deadline)                    |     4 |     5 | low      |
| D23  | The documented remainder gives the wrong position for a backward loop                                                        | src/types/voice.ts:558 (Handle.elapsed)                        |     4 |     1 | low      |
| D24  | A second fade replaces a scheduled fade before it starts                                                                     | src/types/voice.ts:582 (Handle.fade)                           |     4 |     2 | medium   |
| D25  | A voice descriptor does not make an owned voice eligible for paging                                                          | src/types/voice.ts:95 (VoiceSpec.as)                           |     5 |     4 | medium   |
| D26  | A pending handle can report NaN for its starting position after a mix seek                                                   | src/types/voice.ts:557 (Handle.elapsed)                        |     5 |     1 | low      |
| D27  | The documented store key makes the two transport clock records from one rebase overwrite each other                          | src/types/history.ts:47 (HistoryStore.page)                    |     6 |     1 | medium   |
| D28  | A child's rate ramp runs on its owner's time instead of mix time, contrary to the documented contract                        | src/types/voice.ts:564 (Handle.ramp)                           |     7 |     2 | medium   |
| D29  | A remapped function voice reports nonzero velocity while its pose is clamped at the remap edge                               | src/types/voice.ts:162 (VoiceSpec.remap)                       |     7 |     1 | medium   |
| D30  | A handle parked by a mix seek can still retarget the same patch on the new branch                                            | src/types/voice.ts:608 (Handle.to)                             |     7 |     1 | medium   |
| D31  | landed can report true before a known staggered subject has started moving                                                   | src/types/voice.ts:632 (Handle.landed)                         |     7 |     1 | medium   |
| D32  | A current-frame motion read can initialize a subject's state before the first probe                                          | src/types/voice.ts:621 (Handle.read)                           |     7 |     1 | low      |
| D33  | The span order documentation leaves out that ranks reorder children before they start                                        | src/types/voice.ts:421 (SpanSpec.order)                        |     8 |     1 | low      |
| D34  | Subject fade options accept whole-voice timing controls that are then ignored                                                | src/types/voice.ts:531 (SubjectFade)                           |     9 |     5 | medium   |
| D35  | Store load groups records without the mix in the key, so records from different mixes can mix together                       | src/types/history.ts:52 (HistoryStore.load)                    |     9 |     2 | medium   |
| D36  | A span's default spill can place a child before its documented earliest time                                                 | src/types/voice.ts:37 (SpanHints.earliest)                     |     9 |     1 | medium   |
| D37  | A subject fade requested while the whole voice is fading is ignored, although the docs say it applies                        | src/types/voice.ts:599 (Handle.fade)                           |    10 |     5 | medium   |
| D38  | An ordinary owner accepts a ballast hint that its parent span then ignores                                                   | src/types/voice.ts:33 (SpanHints.ballast)                      |    10 |     1 | low      |
| D39  | A cue typechecks with a patch that needs a narrower subject type than the mix provides                                       | src/types/voice.ts:93 (VoiceSpec.patch)                        |    10 |     1 | medium   |
| D40  | The history store type accepts asynchronous writes but gives no contract for when they complete                              | src/types/history.ts:50 (HistoryStore.page)                    |    10 |     1 | medium   |
| D41  | Rest fades accept a ramp duration and silently ignore it                                                                     | src/types/voice.ts:508 (VoiceFade.over)                        |    11 |     1 | medium   |
| D42  | A projected frame calls its finder once per subject instead of once per frame                                                | src/types/voice.ts:78 (Finder.find)                            |    11 |     1 | medium   |
| D43  | A tape branch timestamp can differ from the host time its type promises                                                      | src/types/history.ts:143 (TapeBranch.timestamp)                |    11 |     1 | low      |
| D44  | Instant spill cannot skip an arc child even when the child is weaker than its span                                           | src/types/voice.ts:440 (SpanSpec.spill)                        |    11 |     2 | medium   |
| D45  | A cue can give both an anchor and an explicit start time, and the explicit timestamp is silently thrown away                 | src/types/voice.ts:275 (VoiceSpec.anchor)                      |    12 |     1 | low      |
| D46  | The owner remap type allows the window to be left out, though every owner needs one                                          | src/types/voice.ts:384 (OwnerSpec.remap)                       |    13 |     1 | low      |
| D47  | A fade backdated to before now on an already-live voice starts later than its declared time                                  | src/types/voice.ts:500 (VoiceFade)                             |    14 |     1 | low      |
| D48  | Trace accepts numeric channel keys that its lookup rejects                                                                   | src/types/trace.ts:65 (NumberChannel)                          |     – |     0 | low      |
| D49  | Approximate trace documentation promises uniform point spacing                                                               | src/types/trace.ts:50 (Run.exact)                              |     – |     0 | low      |
| D50  | The trace grid limit is documented in points but enforced in intervals.                                                      | src/types/trace.ts:9 (TraceOptions.grid)                       |     – |     0 | low      |
| D51  | An exact trace can omit a jump at the end of its window                                                                      | src/types/trace.ts:47 (Run.exact)                              |     – |     0 | medium   |
| D52  | Exact traces erase small jumps inside the window                                                                             | src/types/trace.ts:47 (Run.exact)                              |     – |     0 | low      |
| D53  | Run's interpolation instructions leave out bends, so a reader interpolates traces wrongly                                    | src/types/trace.ts:37 (Run)                                    |     – |     0 | low      |
| D54  | A sampled trace draws a slope into a known jump at the window end                                                            | src/types/trace.ts:39 (Run)                                    |     – |     0 | medium   |
| D55  | A trace covering a single timestamp marks an exact sample as approximate                                                     | src/types/trace.ts:53 (Run.exact)                              |     – |     0 | medium   |
| D56  | Trace can mix cached values from before a touch with fresh values from after it in one result                                | src/types/trace.ts:73 (Trace)                                  |     – |     0 | medium   |
| D57  | The trace point format gives a left-continuous jump the wrong value at the jump time                                         | src/types/trace.ts:39 (Run)                                    |     – |     0 | medium   |
| D58  | A pair of square waves yields an exactly representable trace that is marked inexact                                          | src/types/trace.ts:56 (Run.exact)                              |     – |     0 | low      |
| D59  | Arc and show voice restrictions can admit subjects the patch cannot read                                                     | src/types/voice.ts:347 (Limited)                               |    15 |     5 | medium   |
| D60  | Owner specs accept a ballast flag that the parent fit always discards                                                        | src/types/voice.ts:403 (OwnerSpec)                             |    15 |     1 | low      |
| D61  | A function patch reports velocity while a staggered subject holds its last frame                                             | src/types/voice.ts:729 (Handle.read)                           |    15 |     1 | medium   |
| D62  | The played promise documentation omits how owner handles resolve                                                             | src/types/voice.ts:760 (Handle.played)                         |    15 |     1 | low      |
| D63  | Owner handles expose motion methods that always throw                                                                        | src/types/voice.ts:525 (OwnerHandle)                           |    16 |     1 | medium   |
| D64  | The subject-fade type accepts an absent (undefined) subject from a lookup                                                    | src/types/voice.ts:620 (SubjectFade.subject)                   |    16 |     1 | low      |
| D65  | A store following the documented load contract can discard the snapshot a numbered seek needs                                | src/types/history.ts:60 (HistoryStore.load)                    |    16 |     1 | medium   |
| D66  | A forward stagger can keep sampling a finished subject past its promised last frame                                          | src/types/voice.ts:187 (VoiceSpec.stagger)                     |    16 |     1 | medium   |
| D67  | The remap documentation conflates clamped phase with elapsed source time                                                     | src/types/voice.ts:174 (VoiceSpec.remap)                       |    16 |     2 | low      |
| D68  | Widening an owner handle to the shared handle type makes fades that owners do not support typecheck                          | src/types/voice.ts:525 (OwnerHandle.fade)                      |    16 |     3 | medium   |
| D69  | A host touch can carry a voice ID even though the paging contract says it cannot                                             | src/types/history.ts:113 (Paged.voice)                         |    17 |     3 | medium   |
| D70  | The voice start documentation omits that an owned voice's start is on its owner's clock                                      | src/types/voice.ts:123 (VoiceSpec.start)                       |    17 |     1 | low      |
| D71  | Reverse playback of a staggered voice resolves played at the earliest stagger                                                | src/types/voice.ts:760 (Handle.played)                         |    17 |     1 | low      |
| D72  | An after-frozen voice can leave its frozen state without a fade                                                              | src/types/voice.ts:196 (VoiceSpec.freeze)                      |    17 |     1 | low      |
| D73  | Widening an arc handle lets it typecheck as a cue owner                                                                      | src/types/voice.ts:307 (VoiceSpec.owner)                       |    18 |     1 | low      |
| D74  | The replacement documentation promises a preview that mix.velocity does not give                                             | src/types/voice.ts:257 (VoiceSpec.replaces)                    |    19 |     1 | medium   |
| D75  | Cue accepts both kind and arc fields in a single object                                                                      | src/types/show.ts:112 (Cue)                                    |     – |     0 | medium   |
| D76  | ArcCue accepts a cue with no parts                                                                                           | src/types/show.ts:97 (ArcCue)                                  |     – |     0 | medium   |
| D77  | ShowHandle hides release on the handles returned for arcs                                                                    | src/types/show.ts:167 (ShowHandle.cues)                        |     – |     0 | medium   |
| D78  | Json admits numbers that change on a JSON round trip                                                                         | src/types/show.ts:11 (Json)                                    |     – |     0 | low      |
| D79  | KindCue accepts length and end together even though play rejects that combination.                                           | src/types/show.ts:65 (KindCue.length)                          |     – |     0 | medium   |
| D80  | A kind cue's reported length can exceed the duration of its actual voices.                                                   | src/types/show.ts:61 (KindCue.length)                          |     – |     0 | medium   |
| D81  | The KindVoice factory type omits the fallback fade supported at runtime.                                                     | src/types/show.ts:131 (KindVoice)                              |     – |     0 | low      |
| D82  | KindCue accepts an explicit end together with freeze set to after.                                                           | src/types/show.ts:74 (KindCue.freeze)                          |     – |     0 | medium   |
| D83  | A cue's explicit length silently stops limiting playback when freeze is after                                                | src/types/show.ts:72 (KindCue.length)                          |     – |     0 | medium   |
| D84  | ShowHandle exposes per-subject fades that its owner rejects                                                                  | src/types/show.ts:175 (ShowHandle)                             |     – |     0 | medium   |
| D85  | A kind cue's name points at its first layer's end                                                                            | src/types/show.ts:43 (CueBase.name)                            |     – |     0 | medium   |
| D86  | KindVoice accepts anchor settings that play silently replaces for a kind cue                                                 | src/types/show.ts:144 (KindVoice)                              |     – |     0 | medium   |
| D87  | KindCue.ease documentation promises a phase curve for endless patches, which have none                                       | src/types/show.ts:77 (KindCue.ease)                            |     – |     0 | low      |
| D88  | KindCue.ease documentation forbids an endless patch with ease, but play accepts that combination                             | src/types/show.ts:78 (KindCue.ease)                            |     – |     0 | low      |
| D89  | Setting an optional cue field to undefined can make a show fail before playback                                              | src/types/show.ts:56 (KindCue), src/types/show.ts:108 (ArcCue) |     – |     0 | low      |
| D90  | Kind accepts a bare patch that needs a different host type                                                                   | src/types/show.ts:179 (Kind)                                   |     – |     0 | medium   |
| D91  | A show cue's after-freeze is silently ignored for motions                                                                    | src/types/show.ts:85 (KindCue.freeze)                          |     – |     0 | low      |
| D92  | A kind can supply an arc duration through its return value that the KindVoice type does not declare                          | src/types/show.ts:147 (KindVoice)                              |     – |     0 | medium   |
| D93  | A kind can return an arc-only duration for an ordinary cue                                                                   | src/types/show.ts:157 (KindVoice)                              |     – |     0 | medium   |
| D94  | Anchoring to a layered cue's out mark waits until its fade has finished                                                      | src/types/show.ts:52 (KindCue)                                 |     – |     0 | medium   |
| D95  | A show's default duration also reaches factories for cues with no scheduled end                                              | src/types/show.ts:139 (Show.duration)                          |     – |     0 | low      |
| D96  | KindInput describes a scheduling limit as the cue's actual duration                                                          | src/types/show.ts:166 (KindInput)                              |     – |     0 | low      |
| D97  | Show duration documentation omits the end imposed on a motion that freezes after                                             | src/types/show.ts:146 (Show.duration)                          |     – |     0 | low      |
| D98  | A show nested under a freezing owner still schedules its inherited-freeze cues to end                                        | src/types/show.ts:73 (KindCue.length)                          |     – |     0 | medium   |
| D99  | The length documented for a kind factory differs from the one it gets when the cue starts beyond the show's duration         | src/types/show.ts:175 (KindInput.length)                       |     – |     0 | low      |
| D100 | A kind's layer name can redirect a show anchor away from its named cue                                                       | src/types/show.ts:47 (CueBase.name)                            |     – |     0 | medium   |
| D101 | Voices made from a show's arc pieces keep names that are reserved for cues, so a piece's name can collide with a cue's name  | src/types/show.ts:35 (CueBase.name)                            |     – |     0 | medium   |
| D102 | Cues on a named show owner still play on the unnamed score                                                                   | src/types/show.ts:183 (Kind)                                   |     – |     0 | medium   |
| D103 | Trace rejects long windows on a coarse mix grid before checking that grid                                                    | src/types/trace.ts:11 (TraceOptions.grid)                      |     – |     0 | medium   |
| D104 | An exact gridded trace returns the old value at a right endpoint that falls on a grid boundary                               | src/types/trace.ts:43 (Run)                                    |     – |     0 | medium   |
| D105 | A trace spanning a switch to or from a grid treats ungridded time as constant                                                | src/types/trace.ts:8 (TraceOptions.grid)                       |     – |     0 | medium   |
| D106 | Trace accepts numeric channel keys that its lookup rejects                                                                   | src/types/trace.ts:65 (NumberChannel)                          |     – |     0 | low      |
| D107 | Approximate trace documentation promises uniform point spacing                                                               | src/types/trace.ts:50 (Run.exact)                              |     – |     0 | low      |
| D108 | The trace grid limit is documented in points but enforced in intervals.                                                      | src/types/trace.ts:9 (TraceOptions.grid)                       |     – |     0 | low      |
| D109 | An exact trace can omit a jump at the end of its window                                                                      | src/types/trace.ts:47 (Run.exact)                              |     – |     0 | medium   |
| D110 | Exact traces erase small jumps inside the window                                                                             | src/types/trace.ts:47 (Run.exact)                              |     – |     0 | low      |
| D111 | Run's interpolation instructions leave out bends, so a reader interpolates traces wrongly                                    | src/types/trace.ts:37 (Run)                                    |     – |     0 | low      |
| D112 | A sampled trace draws a slope into a known jump at the window end                                                            | src/types/trace.ts:39 (Run)                                    |     – |     0 | medium   |
| D113 | A trace covering a single timestamp marks an exact sample as approximate                                                     | src/types/trace.ts:53 (Run.exact)                              |     – |     0 | medium   |
| D114 | Trace can mix cached values from before a touch with fresh values from after it in one result                                | src/types/trace.ts:73 (Trace)                                  |     – |     0 | medium   |
| D115 | The trace point format gives a left-continuous jump the wrong value at the jump time                                         | src/types/trace.ts:39 (Run)                                    |     – |     0 | medium   |
| D116 | A pair of square waves yields an exactly representable trace that is marked inexact                                          | src/types/trace.ts:56 (Run.exact)                              |     – |     0 | low      |
| D117 | Inexact historical traces on the mix grid do not sample on the documented grid                                               | src/types/trace.ts:57 (Run.exact)                              |     – |     0 | low      |
| D118 | The bends option promises curved stretches that the fitter deliberately samples                                              | src/types/trace.ts:17 (TraceOptions.bends)                     |     – |     0 | low      |
| D119 | Inheriting the mix grid can return more than the documented million-point limit                                              | src/types/trace.ts:9 (TraceOptions.grid)                       |     – |     0 | low      |
| D120 | Omitting the trace grid can fall back to 5 ms sampling even when the mix has its own grid                                    | src/types/trace.ts:10 (TraceOptions.grid)                      |     – |     0 | low      |
| D121 | Channels whose value type is only null qualify as numeric trace channels                                                     | src/types/trace.ts:73 (NumberChannel)                          |     – |     0 | low      |
| D122 | The trace time limit leaves both endpoints out of its count on the mix-grid path, so a trace can exceed the documented limit | src/types/trace.ts:23 (TraceOptions.grid)                      |     – |     0 | low      |
| D123 | The Stretch documentation sends callers to an API that returns individual timestamps                                         | src/types/timing.ts:19 (Stretch)                               |     – |     0 | low      |
| D124 | Timing documents subject-filtered playback bounds as voice-wide                                                              | src/types/timing.ts:71 (Timing.plays)                          |     – |     0 | medium   |
| D125 | Timing reports passes for other subjects when the requested subjects reach none                                              | src/types/timing.ts:13 (TimingOptions.subjects)                |     – |     0 | medium   |
| D126 | Timing.shows docs promise that a fade extends the shown time in wording that also reads as applying to a subject fade        | src/types/timing.ts:79 (Timing.shows)                          |     – |     0 | medium   |
| D127 | Timing.rate documentation omits that a completed voice reports its last-played rate                                          | src/types/timing.ts:65 (Timing.rate)                           |     – |     0 | low      |
| D128 | The timing loop override cannot take the documented single-pass loop setting                                                 | src/types/timing.ts:20 (TimingOptions.loop)                    |     – |     0 | low      |
| D129 | The Stretch documentation sends callers to an API that returns individual timestamps                                         | src/types/timing.ts:19 (Stretch)                               |     – |     0 | low      |
| D130 | Timing documents subject-filtered playback bounds as voice-wide                                                              | src/types/timing.ts:71 (Timing.plays)                          |     – |     0 | medium   |
| D131 | Timing reports passes for other subjects when the requested subjects reach none                                              | src/types/timing.ts:13 (TimingOptions.subjects)                |     – |     0 | medium   |
| D132 | Timing.shows docs promise that a fade extends the shown time in wording that also reads as applying to a subject fade        | src/types/timing.ts:79 (Timing.shows)                          |     – |     0 | medium   |
| D133 | Timing.rate documentation omits that a completed voice reports its last-played rate                                          | src/types/timing.ts:65 (Timing.rate)                           |     – |     0 | low      |
| D134 | The timing loop override cannot take the documented single-pass loop setting                                                 | src/types/timing.ts:20 (TimingOptions.loop)                    |     – |     0 | low      |
