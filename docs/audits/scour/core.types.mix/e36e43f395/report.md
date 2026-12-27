# core.types.mix: saturation

Repeated blind reviews of the area `core.types.mix` (2 files, 907 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: D70 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.17. `skulkr ledger report core.types.mix` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.36 |    $0.03 |     2.3 |
|   2 | codex  |       12 |   6 |       17 |  11 |   6 |       22.0 |    5.0 |    22.9% | $0.35 |    $0.04 |     2.1 |
|   3 | codex  |       12 |   4 |       21 |  10 |   8 |       25.2 |    4.2 |    15.9% | $0.28 |    $0.05 |     2.2 |
|   4 | codex  |        7 |   4 |       25 |  13 |   7 |       34.1 |    9.1 |    22.8% | $0.50 |    $0.06 |     2.8 |
|   5 | codex  |       11 |   7 |       32 |  19 |   7 |       52.6 |   20.6 |    30.9% | $0.49 |    $0.06 |     2.6 |
|   6 | codex  |        9 |   4 |       36 |  22 |   7 |       64.8 |   28.8 |    32.0% | $0.58 |    $0.07 |     2.3 |
|   7 | codex  |        8 |   6 |       42 |  28 |   7 |       90.0 |   48.0 |    38.0% | $0.48 |    $0.07 |     3.2 |
|   8 | codex  |        8 |   4 |       46 |  31 |   8 |       98.6 |   52.6 |    39.0% | $0.66 |    $0.08 |     4.1 |
|   9 | codex  |        7 |   3 |       49 |  32 |   9 |       99.6 |   50.6 |    37.4% | $0.51 |    $0.09 |     2.6 |
|  10 | codex  |       11 |   8 |       57 |  40 |   8 |      147.0 |   90.0 |    43.0% | $0.67 |    $0.09 |     3.5 |
|  11 | codex  |        6 |   4 |       61 |  43 |   9 |      154.4 |   93.4 |    43.9% | $0.52 |    $0.09 |     2.5 |
|  12 | codex  |        6 |   1 |       62 |  41 |  11 |      132.0 |   70.0 |    39.5% | $0.63 |    $0.10 |     3.1 |
|  13 | codex  |        2 |   2 |       63 |  42 |  11 |      137.0 |   74.0 |    40.2% | $0.29 |    $0.10 |     1.3 |
|  14 | codex  |        3 |   2 |       65 |  44 |  11 |      146.7 |   81.7 |    41.5% | $0.36 |    $0.10 |     1.9 |
|  15 | codex  |        4 |   2 |       67 |  45 |  12 |      145.8 |   78.8 |    41.3% | $0.36 |    $0.10 |     1.6 |
|  16 | codex  |        3 |   1 |       68 |  45 |  13 |      141.0 |   73.0 |    40.5% | $0.31 |    $0.11 |     1.6 |
|  17 | codex  |        4 |   0 |       68 |  43 |  14 |      130.2 |   62.2 |    37.6% | $0.36 |    $0.11 |     1.6 |
|  18 | codex  |        5 |   4 |       72 |  47 |  14 |      146.5 |   74.5 |    39.8% | $0.38 |    $0.11 |     2.0 |
|  19 | codex  |        6 |   4 |       76 |  49 |  16 |      147.1 |   71.1 |    39.4% | $0.47 |    $0.11 |     2.6 |
|  20 | codex  |        5 |   2 |       78 |  50 |  15 |      157.2 |   79.2 |    38.8% | $0.34 |    $0.11 |     2.0 |
|  21 | codex  |        4 |   3 |       81 |  53 |  14 |      176.5 |   95.5 |    40.0% | $0.34 |    $0.11 |     2.0 |
|  22 | codex  |        5 |   3 |       84 |  55 |  15 |      180.3 |   96.3 |    40.0% | $0.42 |    $0.11 |     2.0 |
|  23 | codex  |        5 |   1 |       85 |  54 |  16 |      172.2 |   87.2 |    37.6% | $0.36 |    $0.12 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       17 |       42.2 |   25.2 |    34.2% |       – |
| all sources | Chao2     |        23 |       85 |       23.0 |   87.2 |    37.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                          | where                                             | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | Trace accepts numeric channel keys that its lookup rejects                                                                      | src/types/trace.ts:65 (NumberChannel)             |     1 |     3 | low      |
| D2  | Exact trace documentation gives the wrong overlap limit                                                                         | src/types/mix.ts:328 (Mix.trace)                  |     1 |     1 | low      |
| D3  | Approximate trace documentation promises uniform point spacing                                                                  | src/types/trace.ts:50 (Run.exact)                 |     1 |     2 | low      |
| D4  | Channel permits an additive rest without the scaling operation the mix requires                                                 | src/types/channel.ts:29 (Channel.scale)           |     1 |     6 | medium   |
| D5  | Empty pose is typed as if its channel values were already initialized                                                           | src/types/mix.ts:281 (Mix.pose)                   |     1 |     2 | medium   |
| D6  | Probe promises a required value on channels that can be absent                                                                  | src/types/mix.ts:272 (Mix.probe)                  |     1 |     4 | medium   |
| D7  | Subject callbacks receive never even when the caller specifies a subject type                                                   | src/types/mix.ts:73 (MixOptions.keyOf)            |     1 |     1 | medium   |
| D8  | Horizon documentation promises seeks when history has no tape                                                                   | src/types/mix.ts:368 (Mix.horizon)                |     1 |     3 | medium   |
| D9  | Sync documentation tells hosts to expect a throw for a clock reset                                                              | src/types/mix.ts:211 (Mix.sync)                   |     1 |     3 | medium   |
| D10 | Drop documentation promises release while pull still retains the subject                                                        | src/types/mix.ts:490 (Mix.drop)                   |     1 |     2 | medium   |
| D11 | A symbol-keyed kit passes type checking but its channel is never folded                                                         | src/types/channel.ts:52 (Kit)                     |     1 |     2 | low      |
| D12 | The trace grid limit is documented in points but enforced in intervals.                                                         | src/types/trace.ts:9 (TraceOptions.grid)          |     2 |     1 | low      |
| D13 | Transport.marks still lists announcements owned by a dropped mix.                                                               | src/types/transport.ts:93 (Transport.marks)       |     2 |     2 | medium   |
| D14 | Mix.blend accepts replaces in its type even though every call that supplies it throws.                                          | src/types/mix.ts:168 (Mix.blend)                  |     2 |     1 | low      |
| D15 | Mix.pull promises support for arbitrary numeric-array channels but assumes registered widths.                                   | src/types/mix.ts:143 (Columns)                    |     2 |     5 | medium   |
| D16 | Mix.trace documentation incorrectly rules out exact fades and rate ramps that the implementation can represent.                 | src/types/mix.ts:320 (Mix.trace)                  |     2 |     2 | low      |
| D17 | Mix.seek documentation incorrectly says rate writes cut the recorded future.                                                    | src/types/mix.ts:350 (Mix.seek)                   |     2 |     1 | medium   |
| D18 | An exact trace can omit a jump at the end of its window                                                                         | src/types/trace.ts:47 (Run.exact)                 |     3 |     1 | medium   |
| D19 | A negative rate on a sleeping mix throws during sync instead of assignment                                                      | src/types/mix.ts:222 (Mix.rate)                   |     3 |     1 | medium   |
| D20 | In-place fold can mutate a nested array rest                                                                                    | src/types/channel.ts:33 (Channel.fold)            |     3 |     1 | medium   |
| D21 | Exact traces erase small jumps inside the window                                                                                | src/types/trace.ts:47 (Run.exact)                 |     3 |     1 | low      |
| D22 | MixOptions accepts a history setting that the chosen transport forbids, so the conflict passes type checking                    | src/types/mix.ts:108 (MixOptions)                 |     4 |     3 | medium   |
| D23 | A typed host can be left out of MixOptions even when a weight signal needs it                                                   | src/types/mix.ts:32 (MixOptions.host)             |     4 |     1 | medium   |
| D24 | Run's interpolation instructions leave out bends, so a reader interpolates traces wrongly                                       | src/types/trace.ts:37 (Run)                       |     4 |     1 | low      |
| D25 | Transport.onSeek documentation promises a notification for a mix seek call that actually throws                                 | src/types/transport.ts:114 (Transport.onSeek)     |     4 |     1 | low      |
| D26 | A channel copy method loses its receiver when called to create a pose                                                           | src/types/channel.ts:43 (Channel.copy)            |     5 |     1 | medium   |
| D27 | Skipping the write when the mix is at rest can leave the last animated pose on screen                                           | src/types/mix.ts:405 (Mix.atRest)                 |     5 |     1 | medium   |
| D28 | Trace reports keyframes under a remapped clock as exact straight lines                                                          | src/types/mix.ts:324 (Mix.trace)                  |     5 |     1 | medium   |
| D29 | A sampled trace draws a slope into a known jump at the window end                                                               | src/types/trace.ts:39 (Run)                       |     5 |     1 | medium   |
| D30 | Preparing history for a later time evicts an earlier prepared time                                                              | src/types/transport.ts:64 (Transport.prepare)     |     5 |     2 | medium   |
| D31 | Trace documentation rules out exact runs for waves, which the implementation can represent exactly                              | src/types/mix.ts:324 (Mix.trace)                  |     5 |     1 | low      |
| D32 | A mix dropped from its transport still reports the transport's later frame timestamps                                           | src/types/transport.ts:117 (Transport.drop)       |     5 |     1 | medium   |
| D33 | Mix.prepare documentation leaves out that it is restricted on a shared transport                                                | src/types/mix.ts:373 (Mix.prepare)                |     6 |     1 | low      |
| D34 | A mix dropped from its transport still accepts position mutations                                                               | src/types/transport.ts:117 (Transport.drop)       |     6 |     1 | medium   |
| D35 | A trace covering a single timestamp marks an exact sample as approximate                                                        | src/types/trace.ts:53 (Run.exact)                 |     6 |     3 | medium   |
| D36 | Fixed-interval steps capped by maxDt can give different results at different frame rates                                        | src/types/mix.ts:52 (MixOptions.stepMs)           |     6 |     1 | low      |
| D37 | Kit's type accepts channels defined as class getters, but kit enumeration skips them, so those channels are never folded        | src/types/channel.ts:52 (Kit)                     |     7 |     1 | low      |
| D38 | Transport's current-time projection can leave out a mix that its frame-numbered projection still reads                          | src/types/transport.ts:104 (Transport.project)    |     7 |     1 | medium   |
| D39 | Seeking back to the frame where a mix was dropped leaves that mix detached from the transport                                   | src/types/transport.ts:128 (Transport.drop)       |     7 |     1 | medium   |
| D40 | A fresh pose can hold the kit's mutable rest object by reference, so changing the pose changes the kit                          | src/types/mix.ts:299 (Mix.pose)                   |     7 |     1 | medium   |
| D41 | Mix.played drops the part of a replayed sync that came before the mix was dropped                                               | src/types/mix.ts:416 (Mix.played)                 |     7 |     1 | medium   |
| D42 | Trace can mix cached values from before a touch with fresh values from after it in one result                                   | src/types/trace.ts:73 (Trace)                     |     7 |     3 | medium   |
| D43 | A channel declared without a rest can still merge contributions, which its type is meant to rule out                            | src/types/channel.ts:22 (Channel.rest)            |     8 |     2 | low      |
| D44 | A transport with only a clock still wakes its listeners, though the wake contract describes only mixes                          | src/types/transport.ts:115 (Transport.onWake)     |     8 |     1 | low      |
| D45 | Passing a numeric channel key explicitly can miss a velocity that inference finds                                               | src/types/mix.ts:698 (VelocityQuery.channel)      |     8 |     1 | low      |
| D46 | A bare clock keeps its ramp even when its transport explicitly asks for play seeks                                              | src/types/transport.ts:13 (TransportOptions.seek) |     8 |     2 | low      |
| D47 | The trace point format gives a left-continuous jump the wrong value at the jump time                                            | src/types/trace.ts:39 (Run)                       |     9 |     1 | medium   |
| D48 | Transport.marks docs send callers to a projection that cannot read marks                                                        | src/types/transport.ts:96 (Transport.marks)       |     9 |     1 | low      |
| D49 | A channel without a rest accepts a fold hook that probes silently ignore                                                        | src/types/channel.ts:37 (Channel.fold)            |     9 |     1 | low      |
| D50 | A kit accepts a channel whose merge arithmetic cannot handle the pose's values                                                  | src/types/channel.ts:27 (Channel.merge)           |    10 |     1 | medium   |
| D51 | An own non-enumerable kit channel is skipped during mix construction and never folded                                           | src/types/channel.ts:53 (Kit)                     |    10 |     1 | low      |
| D52 | A paused frame can require preparation even though its mix time is still held in memory                                         | src/types/transport.ts:60 (Transport.prepare)     |    10 |     3 | medium   |
| D53 | Fixed-step option promises frame-rate independence that weight-dependent patches do not get                                     | src/types/mix.ts:58 (MixOptions.stepMs)           |    10 |     1 | medium   |
| D54 | Fixed-step event timing is promised for events sent from the frame callback, which do not get it                                | src/types/mix.ts:610 (Mix.drain)                  |    10 |     1 | low      |
| D55 | A pair of square waves yields an exactly representable trace that is marked inexact                                             | src/types/trace.ts:56 (Run.exact)                 |    10 |     2 | low      |
| D56 | Projecting a prepared transport time changes the live history window                                                            | src/types/transport.ts:24 (TransportProjection)   |    10 |     1 | low      |
| D57 | A detached mix cannot project the time at which its own probe still reads                                                       | src/types/mix.ts:320 (Mix.project)                |    10 |     1 | low      |
| D58 | Kit rejects a replacement channel whose value is intentionally nullable                                                         | src/types/channel.ts:56 (Kit)                     |    11 |     2 | medium   |
| D59 | Historical projection docs promise the previous frame's pose for a time between frames                                          | src/types/mix.ts:326 (Mix.project)                |    11 |     1 | medium   |
| D60 | Frame-seek docs state history retention in host time rather than the unit actually used                                         | src/types/mix.ts:396 (Mix.seek)                   |    11 |     1 | low      |
| D61 | An explicitly undefined paging option passes Mix.blend's type check but throws at runtime                                       | src/types/mix.ts:191 (Mix.blend)                  |    11 |     1 | low      |
| D62 | Seeking to the current numbered frame does not advance seq                                                                      | src/types/mix.ts:429 (Mix.seq)                    |    12 |     1 | low      |
| D63 | A mix can promise callbacks a host that construction never supplied                                                             | src/types/mix.ts:42 (MixOptions.host)             |    13 |     6 | medium   |
| D64 | Transport.history permits replacing a store the transport has already bound                                                     | src/types/transport.ts:106 (Transport.history)    |    13 |     2 | medium   |
| D65 | Prepared history can expire while mix time stands still                                                                         | src/types/transport.ts:73 (Transport.prepare)     |    14 |     3 | medium   |
| D66 | Transport.rate documentation hides the bare clock's reverse playback contract                                                   | src/types/transport.ts:54 (Transport.rate)        |    14 |     1 | low      |
| D67 | A mix without history reports an unlimited horizon after its transport drops it                                                 | src/types/mix.ts:527 (Mix.horizon)                |    15 |     1 | low      |
| D68 | A historical transport projection exposes a mix before its join                                                                 | src/types/transport.ts:122 (Transport.project)    |    15 |     2 | medium   |
| D69 | A blend selector can run twice for one subject in one frame                                                                     | src/types/mix.ts:242 (Mix.blend)                  |    16 |     2 | low      |
| D70 | Mix.arc documentation says a fade skips the exit even when the exit has already started                                         | src/types/mix.ts:312 (Mix.arc)                    |    18 |     5 | medium   |
| D71 | ArcSpec.hold documentation does not say that loop false prevents the hold from repeating                                        | src/types/arc.ts:77 (ArcSpec.hold)                |    18 |     1 | low      |
| D72 | Mix.seek documentation says every host call except rate and ramp branches the tape, but grid also preserves the recorded future | src/types/mix.ts:508 (Mix.seek)                   |    18 |     3 | medium   |
| D73 | MixOptions.name documentation omits that mixes sharing a history store must be named                                            | src/types/mix.ts:140 (MixOptions.name)            |    18 |     1 | low      |
| D74 | Projection assessment can report uncertainty from a voice that has yet to contribute                                            | src/types/mix.ts:171 (Projection.assess)          |    19 |     1 | low      |
| D75 | Fading during the first half of the exit blend moves the out mark, which the ArcSpec.exit documentation does not account for    | src/types/arc.ts:71 (ArcSpec.exit)                |    19 |     4 | medium   |
| D76 | The fixed-step option documentation omits the reduced-motion override                                                           | src/types/mix.ts:60 (MixOptions.stepMs)           |    19 |     1 | low      |
| D77 | A dropped ungridded mix returns Infinity from next                                                                              | src/types/mix.ts:385 (Mix.next)                   |    19 |     2 | low      |
| D78 | ArcHandle.release documentation omits what a release does on a reversing arc                                                    | src/types/arc.ts:97 (ArcHandle.release)           |    20 |     1 | low      |
| D79 | Mix.prepare documentation wrongly says the method throws on a standalone mix                                                    | src/types/mix.ts:527 (Mix.prepare)                |    20 |     1 | low      |
| D80 | Mix.grid promises a held write survives replay even when the recorded transport grid wins                                       | src/types/mix.ts:376 (Mix.grid)                   |    21 |     1 | medium   |
| D81 | An arc part accepts a paging descriptor that cannot page the part                                                               | src/types/arc.ts:32 (ArcFields)                   |    21 |     3 | low      |
| D82 | MixOptions permits two mutually exclusive history sources in the same typed configuration                                       | src/types/mix.ts:95 (MixOptions.history)          |    21 |     1 | low      |
| D83 | Arc parts accept narrow patches paired with unrelated subjects                                                                  | src/types/arc.ts:23 (ArcVoice)                    |    22 |     2 | medium   |
| D84 | Blend cue loses member error details when a named subject's stagger throws                                                      | src/types/mix.ts:251 (Mix.blend)                  |    22 |     1 | low      |
| D85 | Mix.trace documentation describes interval sampling for traces that emit grid steps                                             | src/types/mix.ts:470 (Mix.trace)                  |    22 |     1 | low      |
| D86 | Columns advertises nullable channels that pull cannot write                                                                     | src/types/mix.ts:203 (Columns)                    |    23 |     1 | medium   |
