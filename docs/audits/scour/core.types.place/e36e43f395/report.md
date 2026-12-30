# core.types.place: saturation

Repeated blind reviews of the area `core.types.place` (5 files, 568 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.46. `skulkr ledger report core.types.place` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.18 |    $0.01 |     1.2 |
|   2 | codex  |       15 |   6 |       18 |  10 |   8 |       21.1 |    3.1 |    14.8% | $0.27 |    $0.02 |     2.3 |
|   3 | codex  |       12 |   2 |       20 |   9 |   3 |       29.0 |    9.0 |    17.3% | $0.20 |    $0.03 |     1.7 |
|   4 | codex  |       12 |   9 |       28 |  15 |   4 |       49.1 |   21.1 |    25.5% | $0.47 |    $0.04 |     3.0 |
|   5 | codex  |       10 |   1 |       29 |  12 |   6 |       38.6 |    9.6 |    16.6% | $0.49 |    $0.06 |     2.4 |
|   6 | codex  |       14 |   4 |       33 |  14 |   5 |       49.3 |   16.3 |    17.5% | $0.42 |    $0.06 |     2.2 |
|   7 | codex  |       10 |   5 |       38 |  19 |   5 |       68.9 |   30.9 |    23.3% | $0.47 |    $0.07 |     3.1 |
|   8 | codex  |        7 |   5 |       43 |  24 |   5 |       93.4 |   50.4 |    28.3% | $0.51 |    $0.07 |     2.7 |
|   9 | codex  |        8 |   4 |       47 |  27 |   6 |      101.0 |   54.0 |    30.1% | $0.49 |    $0.07 |     2.2 |
|  10 | codex  |       10 |   3 |       50 |  28 |   8 |       94.1 |   44.1 |    29.3% | $0.41 |    $0.08 |     2.0 |
|  11 | codex  |        3 |   3 |       53 |  31 |   8 |      107.6 |   54.6 |    31.7% | $0.25 |    $0.08 |     1.4 |
|  12 | codex  |        6 |   4 |       56 |  32 |  10 |      102.9 |   46.9 |    30.9% | $0.27 |    $0.08 |     1.6 |
|  13 | codex  |        6 |   4 |       59 |  35 |   9 |      121.8 |   62.8 |    32.9% | $0.35 |    $0.08 |     1.9 |
|  14 | codex  |        5 |   1 |       60 |  34 |  11 |      108.8 |   48.8 |    30.6% | $0.29 |    $0.08 |     1.4 |
|  15 | codex  |        4 |   2 |       62 |  36 |  11 |      117.0 |   55.0 |    31.6% | $0.25 |    $0.09 |     1.1 |
|  16 | codex  |        4 |   2 |       64 |  38 |  11 |      125.5 |   61.5 |    33.0% | $0.23 |    $0.09 |     1.2 |
|  17 | codex  |        5 |   4 |       68 |  41 |  12 |      133.9 |   65.9 |    34.1% | $0.49 |    $0.09 |     2.5 |
|  18 | codex  |        3 |   3 |       71 |  44 |  12 |      147.2 |   76.2 |    35.8% | $0.46 |    $0.09 |     2.3 |
|  19 | codex  |        6 |   5 |       76 |  48 |  13 |      160.0 |   84.0 |    37.3% | $0.52 |    $0.09 |     3.1 |
|  20 | codex  |        4 |   3 |       79 |  50 |  14 |      163.8 |   84.8 |    37.7% | $0.39 |    $0.09 |     2.2 |
|  21 | codex  |        4 |   2 |       81 |  51 |  14 |      169.5 |   88.5 |    37.3% | $0.48 |    $0.10 |     2.2 |
|  22 | codex  |        3 |   0 |       81 |  49 |  16 |      152.6 |   71.6 |    34.9% | $0.29 |    $0.10 |     1.6 |
|  23 | codex  |        3 |   3 |       84 |  52 |  16 |      164.8 |   80.8 |    36.4% | $0.29 |    $0.10 |     1.4 |
|  24 | codex  |        5 |   1 |       85 |  50 |  19 |      148.0 |   63.0 |    33.6% | $0.36 |    $0.10 |     1.8 |
|  25 | codex  |        4 |   4 |       89 |  54 |  19 |      162.7 |   73.7 |    35.4% | $0.47 |    $0.10 |     2.6 |
|  26 | codex  |        4 |   3 |       92 |  56 |  20 |      167.4 |   75.4 |    35.8% | $0.45 |    $0.11 |     2.8 |
|  27 | codex  |        3 |   0 |       92 |  54 |  21 |      158.9 |   66.9 |    33.8% | $0.36 |    $0.11 |     1.9 |
|  28 | codex  |        3 |   1 |       93 |  55 |  20 |      165.9 |   72.9 |    33.9% | $0.42 |    $0.11 |     2.2 |
|  29 | codex  |        4 |   1 |       94 |  55 |  21 |      163.5 |   69.5 |    33.0% | $0.52 |    $0.12 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        29 |       94 |       29.0 |   69.5 |    33.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id   | defect                                                                                                                       | where                                                                  | first | codex | severity |
|------|------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1   | ArcSpec accepts an owner remap that arc rejects                                                                              | src/types/arc.ts:46 (ArcSpec)                                          |     1 |     3 | medium   |
| D2   | ArcVoice documents the wrong default length for a remapped part                                                              | src/types/arc.ts:26 (ArcVoice.duration)                                |     1 |     3 | medium   |
| D3   | An arc's documented in mark can land after enter ends                                                                        | src/types/arc.ts:47 (ArcSpec.enter)                                    |     1 |     3 | low      |
| D4   | The role lane reason can identify the voice that forces its own role off                                                     | src/types/outline.ts:105 (OffLane)                                     |     1 |     3 | low      |
| D5   | Query documentation omits the sibling restriction and explicit-score escape                                                  | src/types/place.ts:22 (Query)                                          |     1 |     2 | medium   |
| D6   | Numeric placements under an owner use the owner's clock                                                                      | src/types/place.ts:57 (Placement)                                      |     1 |     3 | medium   |
| D7   | Hit offsets are bounded by the remapped pass                                                                                 | src/types/place.ts:106 (Hit.at)                                        |     1 |     3 | medium   |
| D8   | BookOptions rejects existing handlers that take events without returning a cancellation                                      | src/types/place.ts:162 (BookOptions.take)                              |     1 |     1 | low      |
| D9   | Cue accepts both kind and arc fields in a single object                                                                      | src/types/show.ts:112 (Cue)                                            |     1 |     2 | medium   |
| D10  | ArcCue accepts a cue with no parts                                                                                           | src/types/show.ts:97 (ArcCue)                                          |     1 |     5 | medium   |
| D11  | ShowHandle hides release on the handles returned for arcs                                                                    | src/types/show.ts:167 (ShowHandle.cues)                                |     1 |     3 | medium   |
| D12  | Json admits numbers that change on a JSON round trip                                                                         | src/types/show.ts:11 (Json)                                            |     1 |     3 | low      |
| D13  | Canceling a booker inside take leaves that call's future booking scheduled.                                                  | src/types/place.ts:185 (Booker.cancel)                                 |     2 |     1 | medium   |
| D14  | KindCue accepts length and end together even though play rejects that combination.                                           | src/types/show.ts:65 (KindCue.length)                                  |     2 |     4 | medium   |
| D15  | A kind cue's reported length can exceed the duration of its actual voices.                                                   | src/types/show.ts:61 (KindCue.length)                                  |     2 |     1 | medium   |
| D16  | The KindVoice factory type omits the fallback fade supported at runtime.                                                     | src/types/show.ts:131 (KindVoice)                                      |     2 |     1 | low      |
| D17  | A voice fails to stay pending when its end anchor is unresolved.                                                             | src/types/place.ts:58 (Placement)                                      |     2 |     1 | low      |
| D18  | An arc's coast mark can occur before its played resolution.                                                                  | src/types/place.ts:4 (Mark)                                            |     2 |     1 | low      |
| D19  | A moved booking can be canceled without being taken again at the same sync.                                                  | src/types/place.ts:154 (BookOptions.take)                              |     3 |     1 | low      |
| D20  | KindCue accepts an explicit end together with freeze set to after.                                                           | src/types/show.ts:74 (KindCue.freeze)                                  |     3 |     4 | medium   |
| D21  | Placement accepts mutually exclusive edges                                                                                   | src/types/place.ts:70 (Placement)                                      |     4 |     7 | medium   |
| D22  | A composed anchor can silently ignore its fallback                                                                           | src/types/place.ts:49 (Anchor)                                         |     4 |     2 | medium   |
| D23  | A score-local query can pick an announcement from another mix                                                                | src/types/place.ts:30 (Query)                                          |     4 |     1 | medium   |
| D24  | ArcVoice admits a reusable voice spec whose anchor aborts arc creation                                                       | src/types/arc.ts:9 (ArcVoice)                                          |     4 |     2 | medium   |
| D25  | Seeking makes the outline forget a voice's last successful lane decision                                                     | src/types/outline.ts:71 (OutlineVoice.lane)                            |     4 |     1 | low      |
| D26  | A cue's explicit length silently stops limiting playback when freeze is after                                                | src/types/show.ts:72 (KindCue.length)                                  |     4 |     3 | medium   |
| D27  | ShowHandle exposes per-subject fades that its owner rejects                                                                  | src/types/show.ts:175 (ShowHandle)                                     |     4 |     3 | medium   |
| D28  | A kind cue's name points at its first layer's end                                                                            | src/types/show.ts:43 (CueBase.name)                                    |     4 |     1 | medium   |
| D29  | A typed booker can receive a hit event of another type                                                                       | src/types/place.ts:145 (BookOptions)                                   |     4 |     3 | medium   |
| D30  | The calls lane reason describes a narrower set of voices than qualification actually uses                                    | src/types/outline.ts:107 (OffLane)                                     |     5 |     2 | low      |
| D31  | ArcSpec accepts a freeze setting carried in through a reused owner spec                                                      | src/types/arc.ts:47 (ArcSpec)                                          |     6 |     1 | low      |
| D32  | Anchor accepts multiple selectors at once and silently discards one of them                                                  | src/types/place.ts:49 (Anchor)                                         |     6 |     1 | medium   |
| D33  | KindVoice accepts anchor settings that play silently replaces for a kind cue                                                 | src/types/show.ts:144 (KindVoice)                                      |     6 |     1 | medium   |
| D34  | ArcSpec documents the out mark as the exit's start even when a fade skips the exit                                           | src/types/arc.ts:55 (ArcSpec.exit)                                     |     6 |     1 | low      |
| D35  | ArcSpec.exit documentation says a fade skips an exit that is already in progress, which the runtime does not do              | src/types/arc.ts:58 (ArcSpec.exit)                                     |     7 |     1 | low      |
| D36  | ArcHandle.release documentation says the change happens later in the hold than it actually does                              | src/types/arc.ts:80 (ArcHandle.release)                                |     7 |     1 | low      |
| D37  | OutlineVoice.role documentation leaves out the generated role that blend members report                                      | src/types/outline.ts:51 (OutlineVoice.role)                            |     7 |     1 | low      |
| D38  | KindCue.ease documentation promises a phase curve for endless patches, which have none                                       | src/types/show.ts:77 (KindCue.ease)                                    |     7 |     1 | low      |
| D39  | Query documentation leaves announced marks out of the resolver's candidates                                                  | src/types/place.ts:22 (Query)                                          |     7 |     1 | low      |
| D40  | KindCue.ease documentation forbids an endless patch with ease, but play accepts that combination                             | src/types/show.ts:78 (KindCue.ease)                                    |     8 |     2 | low      |
| D41  | Setting an optional cue field to undefined can make a show fail before playback                                              | src/types/show.ts:56 (KindCue), src/types/show.ts:108 (ArcCue)         |     8 |     1 | low      |
| D42  | ArcSpec inherits a promise that it can be cued backward, which arcs don't support                                            | src/types/arc.ts:47 (ArcSpec)                                          |     8 |     2 | low      |
| D43  | Arc blend promises a frame before start for motion parts, which can't show one                                               | src/types/arc.ts:5 (ArcVoice), src/types/arc.ts:69 (ArcSpec.blend)     |     8 |     1 | medium   |
| D44  | An arc part's default length ignores its voices' playback rate                                                               | src/types/arc.ts:25 (ArcVoice.duration), src/types/arc.ts:33 (ArcPart) |     8 |     1 | medium   |
| D45  | ArcVoice accepts an ordinary voice spec whose placement the arc silently discards                                            | src/types/arc.ts:9 (ArcVoice)                                          |     9 |     1 | low      |
| D46  | The outline drops a layered show cue's end dependency                                                                        | src/types/outline.ts:66 (OutlineVoice.anchor)                          |     9 |     2 | low      |
| D47  | Kind accepts a bare patch that needs a different host type                                                                   | src/types/show.ts:179 (Kind)                                           |     9 |     1 | medium   |
| D48  | A show cue's after-freeze is silently ignored for motions                                                                    | src/types/show.ts:85 (KindCue.freeze)                                  |     9 |     1 | low      |
| D49  | ArcVoice types admit a freeze setting spread in from a part spec, which the arc silently overwrites                          | src/types/arc.ts:9 (ArcVoice)                                          |    10 |     1 | medium   |
| D50  | Booker.cancel can retract a booking that the outside clock has already played                                                | src/types/place.ts:249 (Booker.cancel)                                 |    10 |     1 | medium   |
| D51  | A kind can supply an arc duration through its return value that the KindVoice type does not declare                          | src/types/show.ts:147 (KindVoice)                                      |    10 |     1 | medium   |
| D52  | Trace accepts numeric channel keys that its lookup rejects                                                                   | src/types/trace.ts:65 (NumberChannel)                                  |     – |     0 | low      |
| D53  | Approximate trace documentation promises uniform point spacing                                                               | src/types/trace.ts:50 (Run.exact)                                      |     – |     0 | low      |
| D54  | The trace grid limit is documented in points but enforced in intervals.                                                      | src/types/trace.ts:9 (TraceOptions.grid)                               |     – |     0 | low      |
| D55  | An exact trace can omit a jump at the end of its window                                                                      | src/types/trace.ts:47 (Run.exact)                                      |     – |     0 | medium   |
| D56  | Exact traces erase small jumps inside the window                                                                             | src/types/trace.ts:47 (Run.exact)                                      |     – |     0 | low      |
| D57  | Run's interpolation instructions leave out bends, so a reader interpolates traces wrongly                                    | src/types/trace.ts:37 (Run)                                            |     – |     0 | low      |
| D58  | A sampled trace draws a slope into a known jump at the window end                                                            | src/types/trace.ts:39 (Run)                                            |     – |     0 | medium   |
| D59  | A trace covering a single timestamp marks an exact sample as approximate                                                     | src/types/trace.ts:53 (Run.exact)                                      |     – |     0 | medium   |
| D60  | Trace can mix cached values from before a touch with fresh values from after it in one result                                | src/types/trace.ts:73 (Trace)                                          |     – |     0 | medium   |
| D61  | The trace point format gives a left-continuous jump the wrong value at the jump time                                         | src/types/trace.ts:39 (Run)                                            |     – |     0 | medium   |
| D62  | A pair of square waves yields an exactly representable trace that is marked inexact                                          | src/types/trace.ts:56 (Run.exact)                                      |     – |     0 | low      |
| D63  | Ticker after callbacks skip frames that a hold keeps running                                                                 | src/types/ticker.ts:64 (Ticker.after)                                  |    11 |     5 | medium   |
| D64  | Trace rejects long windows on a coarse mix grid before checking that grid                                                    | src/types/trace.ts:11 (TraceOptions.grid)                              |    11 |     2 | medium   |
| D65  | Outline omits the generated roles of blend members                                                                           | src/types/outline.ts:52 (OutlineVoice.role)                            |    11 |     1 | medium   |
| D66  | A kind can return an arc-only duration for an ordinary cue                                                                   | src/types/show.ts:157 (KindVoice)                                      |    12 |     5 | medium   |
| D67  | An exact gridded trace returns the old value at a right endpoint that falls on a grid boundary                               | src/types/trace.ts:43 (Run)                                            |    12 |     2 | medium   |
| D68  | A trace spanning a switch to or from a grid treats ungridded time as constant                                                | src/types/trace.ts:8 (TraceOptions.grid)                               |    12 |     2 | medium   |
| D69  | Cancel can leave in place an outside-clock booking that has yet to play                                                      | src/types/place.ts:249 (Booker.cancel)                                 |    12 |     1 | medium   |
| D70  | Ticker detaches the mix's next method from its receiver                                                                      | src/types/ticker.ts:15 (Ticked.next)                                   |    13 |     2 | high     |
| D71  | Anchoring to a layered cue's out mark waits until its fade has finished                                                      | src/types/show.ts:52 (KindCue)                                         |    13 |     1 | medium   |
| D72  | A show's default duration also reaches factories for cues with no scheduled end                                              | src/types/show.ts:139 (Show.duration)                                  |    13 |     1 | low      |
| D73  | The earliest resolver stops considering an older mark once its voice is compacted                                            | src/types/place.ts:33 (Query)                                          |    13 |     1 | medium   |
| D74  | A booker take that failed can be called again when its item moves                                                            | src/types/place.ts:216 (BookOptions.take)                              |    14 |     1 | medium   |
| D75  | KindInput describes a scheduling limit as the cue's actual duration                                                          | src/types/show.ts:166 (KindInput)                                      |    15 |     1 | low      |
| D76  | Hit documentation promises events on backward passes                                                                         | src/types/place.ts:161 (Hit)                                           |    15 |     1 | low      |
| D77  | A frame cap can admit consecutive display frames closer together than its interval                                           | src/types/ticker.ts:25 (TickerOptions.fps)                             |    16 |     2 | low      |
| D78  | An inert second mix can keep after callbacks firing during a hold                                                            | src/types/ticker.ts:61 (Ticker.after)                                  |    16 |     2 | low      |
| D79  | The booker's documentation overstates the retiming guarantee for unplayed items behind host time                             | src/types/place.ts:225 (BookOptions.take)                              |    17 |     1 | low      |
| D80  | Show duration documentation omits the end imposed on a motion that freezes after                                             | src/types/show.ts:146 (Show.duration)                                  |    17 |     2 | low      |
| D81  | The outline's role lane explanation omits explicitly muted blend members                                                     | src/types/outline.ts:110 (OffLane)                                     |    17 |     1 | low      |
| D82  | A paused empty transport reports an immediate next frame despite its grid                                                    | src/types/transport.ts:69 (Transport.next)                             |    17 |     1 | low      |
| D83  | A booking taken exactly at the outside clock's current time cannot be canceled                                               | src/types/place.ts:209 (BookOptions)                                   |    18 |     5 | medium   |
| D84  | Starting a hold forces an after callback on an unchanged frame                                                               | src/types/ticker.ts:73 (Ticker.hold)                                   |    18 |     2 | medium   |
| D85  | The outline exposes a moving end anchor for a show cue whose end is fixed to its start                                       | src/types/outline.ts:66 (OutlineVoice.anchor)                          |    18 |     1 | low      |
| D86  | Removing a mix can trigger an extra ticker after callback when only inert mixes are left                                     | src/types/ticker.ts:61 (Ticker.after)                                  |    19 |     2 | low      |
| D87  | A mix loses its explicit grid if it joins a transport already using that grid                                                | src/types/transport.ts:63 (Transport.grid)                             |    19 |     1 | medium   |
| D88  | A show nested under a freezing owner still schedules its inherited-freeze cues to end                                        | src/types/show.ts:73 (KindCue.length)                                  |    19 |     1 | medium   |
| D89  | The outline drops an explicit start when the voice anchors only its end                                                      | src/types/outline.ts:65 (OutlineVoice.anchor)                          |    19 |     2 | low      |
| D90  | The Stretch documentation sends callers to an API that returns individual timestamps                                         | src/types/timing.ts:19 (Stretch)                                       |    19 |     1 | low      |
| D91  | The length documented for a kind factory differs from the one it gets when the cue starts beyond the show's duration         | src/types/show.ts:175 (KindInput.length)                               |    20 |     1 | low      |
| D92  | An after callback unsubscribed during the frame still runs in that frame                                                     | src/types/ticker.ts:67 (Ticker.after)                                  |    20 |     2 | medium   |
| D93  | The documented next resolver skips a departed mark even though history still keeps it                                        | src/types/place.ts:26 (Query)                                          |    20 |     1 | low      |
| D94  | A kind's layer name can redirect a show anchor away from its named cue                                                       | src/types/show.ts:47 (CueBase.name)                                    |    21 |     1 | medium   |
| D95  | A dropped mix's announced mark still places voices on other mixes                                                            | src/types/place.ts:37 (Query)                                          |    21 |     1 | medium   |
| D96  | A ticker driven by injected animation frames can sleep against the wrong clock                                               | src/types/ticker.ts:43 (TickerOptions.raf)                             |    23 |     1 | low      |
| D97  | Timing documents subject-filtered playback bounds as voice-wide                                                              | src/types/timing.ts:71 (Timing.plays)                                  |    23 |     2 | medium   |
| D98  | Preparing a resident frame can load the store when a paged frame shares its time                                             | src/types/transport.ts:85 (Transport.prepare)                          |    23 |     1 | medium   |
| D99  | An idle ungridded member prevents a transport ticker from sleeping between grid boundaries                                   | src/types/transport.ts:69 (Transport.next)                             |    24 |     1 | medium   |
| D100 | Trace accepts numeric channel keys that its lookup rejects                                                                   | src/types/trace.ts:65 (NumberChannel)                                  |     – |     0 | low      |
| D101 | Approximate trace documentation promises uniform point spacing                                                               | src/types/trace.ts:50 (Run.exact)                                      |     – |     0 | low      |
| D102 | The trace grid limit is documented in points but enforced in intervals.                                                      | src/types/trace.ts:9 (TraceOptions.grid)                               |     – |     0 | low      |
| D103 | An exact trace can omit a jump at the end of its window                                                                      | src/types/trace.ts:47 (Run.exact)                                      |     – |     0 | medium   |
| D104 | Exact traces erase small jumps inside the window                                                                             | src/types/trace.ts:47 (Run.exact)                                      |     – |     0 | low      |
| D105 | Run's interpolation instructions leave out bends, so a reader interpolates traces wrongly                                    | src/types/trace.ts:37 (Run)                                            |     – |     0 | low      |
| D106 | A sampled trace draws a slope into a known jump at the window end                                                            | src/types/trace.ts:39 (Run)                                            |     – |     0 | medium   |
| D107 | A trace covering a single timestamp marks an exact sample as approximate                                                     | src/types/trace.ts:53 (Run.exact)                                      |     – |     0 | medium   |
| D108 | Trace can mix cached values from before a touch with fresh values from after it in one result                                | src/types/trace.ts:73 (Trace)                                          |     – |     0 | medium   |
| D109 | The trace point format gives a left-continuous jump the wrong value at the jump time                                         | src/types/trace.ts:39 (Run)                                            |     – |     0 | medium   |
| D110 | A pair of square waves yields an exactly representable trace that is marked inexact                                          | src/types/trace.ts:56 (Run.exact)                                      |     – |     0 | low      |
| D111 | Inexact historical traces on the mix grid do not sample on the documented grid                                               | src/types/trace.ts:57 (Run.exact)                                      |     – |     0 | low      |
| D112 | The bends option promises curved stretches that the fitter deliberately samples                                              | src/types/trace.ts:17 (TraceOptions.bends)                             |     – |     0 | low      |
| D113 | Inheriting the mix grid can return more than the documented million-point limit                                              | src/types/trace.ts:9 (TraceOptions.grid)                               |     – |     0 | low      |
| D114 | Omitting the trace grid can fall back to 5 ms sampling even when the mix has its own grid                                    | src/types/trace.ts:10 (TraceOptions.grid)                              |     – |     0 | low      |
| D115 | Channels whose value type is only null qualify as numeric trace channels                                                     | src/types/trace.ts:73 (NumberChannel)                                  |     – |     0 | low      |
| D116 | Voices made from a show's arc pieces keep names that are reserved for cues, so a piece's name can collide with a cue's name  | src/types/show.ts:35 (CueBase.name)                                    |    25 |     5 | medium   |
| D117 | When an explicit clock is also given, it overrides the timestamps supplied by a custom animation frame source                | src/types/ticker.ts:43 (TickerOptions.raf)                             |    25 |     4 | medium   |
| D118 | The public type does not state that a mix must be a member of the projection before it is passed to of                       | src/types/transport.ts:39 (TransportProjection.of)                     |    25 |     1 | low      |
| D119 | The outline can merge a voice's ordinary role with an unrelated blend because the two report the same role                   | src/types/outline.ts:51 (OutlineVoice.role)                            |    25 |     1 | low      |
| D120 | The first hold on an empty ticker calls the after callback without a wake                                                    | src/types/ticker.ts:74 (Ticker.hold)                                   |    26 |     2 | low      |
| D121 | Cues on a named show owner still play on the unnamed score                                                                   | src/types/show.ts:183 (Kind)                                           |    26 |     2 | medium   |
| D122 | An empty composite anchor produced by filtering candidates strands a voice                                                   | src/types/place.ts:54 (Anchor)                                         |    26 |     1 | low      |
| D123 | The trace time limit leaves both endpoints out of its count on the mix-grid path, so a trace can exceed the documented limit | src/types/trace.ts:23 (TraceOptions.grid)                              |    28 |     1 | low      |
| D124 | Preparing by time can load from the store even while that time remains in memory                                             | src/types/transport.ts:81 (Transport.prepare)                          |    29 |     1 | low      |
| D125 | ArcSpec.hold documentation does not say that loop false prevents the hold from repeating                                     | src/types/arc.ts:77 (ArcSpec.hold)                                     |     – |     0 | low      |
| D126 | Fading during the first half of the exit blend moves the out mark, which the ArcSpec.exit documentation does not account for | src/types/arc.ts:71 (ArcSpec.exit)                                     |     – |     0 | medium   |
| D127 | ArcHandle.release documentation omits what a release does on a reversing arc                                                 | src/types/arc.ts:97 (ArcHandle.release)                                |     – |     0 | low      |
| D128 | An arc part accepts a paging descriptor that cannot page the part                                                            | src/types/arc.ts:32 (ArcFields)                                        |     – |     0 | low      |
| D129 | Arc parts accept narrow patches paired with unrelated subjects                                                               | src/types/arc.ts:23 (ArcVoice)                                         |     – |     0 | medium   |
| D130 | An explicit open hold loops the active patch even without a numeric hold                                                     | src/types/arc.ts:86 (ArcSpec.hold)                                     |     – |     0 | low      |
| D131 | Release without an exit can still wait for the enter to finish                                                               | src/types/arc.ts:108 (ArcHandle.release)                               |     – |     0 | low      |
| D132 | Reversing an arc can leave its earlier part missing                                                                          | src/types/arc.ts:58 (ArcSpec.rate)                                     |     – |     0 | medium   |
| D133 | A zero-duration arc exit can cut short a fade that should skip it                                                            | src/types/arc.ts:70 (ArcSpec.exit)                                     |     – |     0 | low      |
| D134 | Cue accepts both kind and arc fields in a single object                                                                      | src/types/show.ts:112 (Cue)                                            |     – |     0 | medium   |
| D135 | ArcCue accepts a cue with no parts                                                                                           | src/types/show.ts:97 (ArcCue)                                          |     – |     0 | medium   |
| D136 | ShowHandle hides release on the handles returned for arcs                                                                    | src/types/show.ts:167 (ShowHandle.cues)                                |     – |     0 | medium   |
| D137 | Json admits numbers that change on a JSON round trip                                                                         | src/types/show.ts:11 (Json)                                            |     – |     0 | low      |
| D138 | KindCue accepts length and end together even though play rejects that combination.                                           | src/types/show.ts:65 (KindCue.length)                                  |     – |     0 | medium   |
| D139 | A kind cue's reported length can exceed the duration of its actual voices.                                                   | src/types/show.ts:61 (KindCue.length)                                  |     – |     0 | medium   |
| D140 | The KindVoice factory type omits the fallback fade supported at runtime.                                                     | src/types/show.ts:131 (KindVoice)                                      |     – |     0 | low      |
| D141 | KindCue accepts an explicit end together with freeze set to after.                                                           | src/types/show.ts:74 (KindCue.freeze)                                  |     – |     0 | medium   |
| D142 | A cue's explicit length silently stops limiting playback when freeze is after                                                | src/types/show.ts:72 (KindCue.length)                                  |     – |     0 | medium   |
| D143 | ShowHandle exposes per-subject fades that its owner rejects                                                                  | src/types/show.ts:175 (ShowHandle)                                     |     – |     0 | medium   |
| D144 | A kind cue's name points at its first layer's end                                                                            | src/types/show.ts:43 (CueBase.name)                                    |     – |     0 | medium   |
| D145 | KindVoice accepts anchor settings that play silently replaces for a kind cue                                                 | src/types/show.ts:144 (KindVoice)                                      |     – |     0 | medium   |
| D146 | KindCue.ease documentation promises a phase curve for endless patches, which have none                                       | src/types/show.ts:77 (KindCue.ease)                                    |     – |     0 | low      |
| D147 | KindCue.ease documentation forbids an endless patch with ease, but play accepts that combination                             | src/types/show.ts:78 (KindCue.ease)                                    |     – |     0 | low      |
| D148 | Setting an optional cue field to undefined can make a show fail before playback                                              | src/types/show.ts:56 (KindCue), src/types/show.ts:108 (ArcCue)         |     – |     0 | low      |
| D149 | Kind accepts a bare patch that needs a different host type                                                                   | src/types/show.ts:179 (Kind)                                           |     – |     0 | medium   |
| D150 | A show cue's after-freeze is silently ignored for motions                                                                    | src/types/show.ts:85 (KindCue.freeze)                                  |     – |     0 | low      |
| D151 | A kind can supply an arc duration through its return value that the KindVoice type does not declare                          | src/types/show.ts:147 (KindVoice)                                      |     – |     0 | medium   |
| D152 | A kind can return an arc-only duration for an ordinary cue                                                                   | src/types/show.ts:157 (KindVoice)                                      |     – |     0 | medium   |
| D153 | Anchoring to a layered cue's out mark waits until its fade has finished                                                      | src/types/show.ts:52 (KindCue)                                         |     – |     0 | medium   |
| D154 | A show's default duration also reaches factories for cues with no scheduled end                                              | src/types/show.ts:139 (Show.duration)                                  |     – |     0 | low      |
| D155 | KindInput describes a scheduling limit as the cue's actual duration                                                          | src/types/show.ts:166 (KindInput)                                      |     – |     0 | low      |
| D156 | Show duration documentation omits the end imposed on a motion that freezes after                                             | src/types/show.ts:146 (Show.duration)                                  |     – |     0 | low      |
| D157 | A show nested under a freezing owner still schedules its inherited-freeze cues to end                                        | src/types/show.ts:73 (KindCue.length)                                  |     – |     0 | medium   |
| D158 | The length documented for a kind factory differs from the one it gets when the cue starts beyond the show's duration         | src/types/show.ts:175 (KindInput.length)                               |     – |     0 | low      |
| D159 | A kind's layer name can redirect a show anchor away from its named cue                                                       | src/types/show.ts:47 (CueBase.name)                                    |     – |     0 | medium   |
| D160 | Voices made from a show's arc pieces keep names that are reserved for cues, so a piece's name can collide with a cue's name  | src/types/show.ts:35 (CueBase.name)                                    |     – |     0 | medium   |
| D161 | Cues on a named show owner still play on the unnamed score                                                                   | src/types/show.ts:183 (Kind)                                           |     – |     0 | medium   |
