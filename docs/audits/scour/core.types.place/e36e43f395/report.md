# core.types.place: saturation

Repeated blind reviews of the area `core.types.place` (4 files, 568 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.12. `skulkr scour report core.types.place` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.18 |    $0.01 |     1.2 |
|   2 | codex  |       15 |   6 |       18 |  10 |   8 |       21.1 |    3.1 |    14.8% | $0.27 |    $0.02 |     2.3 |
|   3 | codex  |       12 |   2 |       20 |   9 |   3 |       29.0 |    9.0 |    17.3% | $0.20 |    $0.03 |     1.7 |
|   4 | codex  |       12 |   9 |       29 |  15 |   5 |       45.9 |   16.9 |    23.6% | $0.47 |    $0.04 |     3.0 |
|   5 | codex  |       10 |   1 |       30 |  11 |   8 |       36.0 |    6.1 |    12.8% | $0.49 |    $0.05 |     2.4 |
|   6 | codex  |       14 |   4 |       34 |  13 |   6 |       45.7 |   11.7 |    14.1% | $0.42 |    $0.06 |     2.2 |
|   7 | codex  |       10 |   5 |       39 |  18 |   5 |       66.8 |   27.8 |    18.7% | $0.47 |    $0.06 |     3.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         1 |       10 |          – |      – |        – |       – |
| all sources | Chao2     |         7 |       39 |        7.0 |   27.8 |    18.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                          | where                                       | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------|---------------------------------------------|------:|------:|----------|
| D1  | ArcSpec accepts an owner remap that arc rejects                                                                 | src/types/arc.ts:46 (ArcSpec)               |     1 |     4 | medium   |
| D2  | ArcVoice documents the wrong default length for a remapped part                                                 | src/types/arc.ts:26 (ArcVoice.duration)     |     1 |     4 | medium   |
| D3  | An arc's documented in mark can land after enter ends                                                           | src/types/arc.ts:47 (ArcSpec.enter)         |     1 |     3 | low      |
| D4  | The role lane reason can identify the voice that forces its own role off                                        | src/types/outline.ts:105 (OffLane)          |     1 |     3 | low      |
| D5  | Query documentation omits the sibling restriction and explicit-score escape                                     | src/types/place.ts:22 (Query)               |     1 |     2 | medium   |
| D6  | Numeric placements under an owner use the owner's clock                                                         | src/types/place.ts:57 (Placement)           |     1 |     3 | medium   |
| D7  | Hit offsets are bounded by the remapped pass                                                                    | src/types/place.ts:106 (Hit.at)             |     1 |     3 | medium   |
| D8  | BookOptions rejects existing handlers that take events without returning a cancellation                         | src/types/place.ts:162 (BookOptions.take)   |     1 |     1 | low      |
| D9  | Cue accepts both kind and arc fields in a single object                                                         | src/types/show.ts:112 (Cue)                 |     1 |     2 | medium   |
| D10 | ArcCue accepts a cue with no parts                                                                              | src/types/show.ts:97 (ArcCue)               |     1 |     6 | medium   |
| D11 | ShowHandle hides release on the handles returned for arcs                                                       | src/types/show.ts:167 (ShowHandle.cues)     |     1 |     5 | medium   |
| D12 | Json admits numbers that change on a JSON round trip                                                            | src/types/show.ts:11 (Json)                 |     1 |     3 | low      |
| D13 | Canceling a booker inside take leaves that call's future booking scheduled.                                     | src/types/place.ts:185 (Booker.cancel)      |     2 |     1 | medium   |
| D14 | KindCue accepts length and end together even though play rejects that combination.                              | src/types/show.ts:65 (KindCue.length)       |     2 |     5 | medium   |
| D15 | A kind cue's reported length can exceed the duration of its actual voices.                                      | src/types/show.ts:61 (KindCue.length)       |     2 |     2 | medium   |
| D16 | The KindVoice factory type omits the fallback fade supported at runtime.                                        | src/types/show.ts:131 (KindVoice)           |     2 |     1 | low      |
| D17 | A voice fails to stay pending when its end anchor is unresolved.                                                | src/types/place.ts:58 (Placement)           |     2 |     1 | low      |
| D18 | An arc's coast mark can occur before its played resolution.                                                     | src/types/place.ts:4 (Mark)                 |     2 |     1 | low      |
| D19 | A moved booking can be canceled without being taken again at the same sync.                                     | src/types/place.ts:154 (BookOptions.take)   |     3 |     1 | low      |
| D20 | KindCue accepts an explicit end together with freeze set to after.                                              | src/types/show.ts:74 (KindCue.freeze)       |     3 |     4 | medium   |
| D21 | Placement accepts mutually exclusive edges                                                                      | src/types/place.ts:70 (Placement)           |     4 |     4 | medium   |
| D22 | A composed anchor can silently ignore its fallback                                                              | src/types/place.ts:49 (Anchor)              |     4 |     2 | medium   |
| D23 | A score-local query can pick an announcement from another mix                                                   | src/types/place.ts:30 (Query)               |     4 |     1 | medium   |
| D24 | ArcVoice admits a reusable voice spec whose anchor aborts arc creation                                          | src/types/arc.ts:9 (ArcVoice)               |     4 |     3 | medium   |
| D25 | Seeking makes the outline forget a voice's last successful lane decision                                        | src/types/outline.ts:71 (OutlineVoice.lane) |     4 |     1 | low      |
| D26 | A cue's explicit length silently stops limiting playback when freeze is after                                   | src/types/show.ts:72 (KindCue.length)       |     4 |     3 | medium   |
| D27 | ShowHandle exposes per-subject fades that its owner rejects                                                     | src/types/show.ts:175 (ShowHandle)          |     4 |     3 | medium   |
| D28 | A kind cue's name points at its first layer's end                                                               | src/types/show.ts:43 (CueBase.name)         |     4 |     1 | medium   |
| D29 | A typed booker can receive a hit event of another type                                                          | src/types/place.ts:145 (BookOptions)        |     4 |     4 | medium   |
| D30 | The calls lane reason describes a narrower set of voices than qualification actually uses                       | src/types/outline.ts:107 (OffLane)          |     5 |     2 | low      |
| D31 | ArcSpec accepts a freeze setting carried in through a reused owner spec                                         | src/types/arc.ts:47 (ArcSpec)               |     6 |     1 | low      |
| D32 | Anchor accepts multiple selectors at once and silently discards one of them                                     | src/types/place.ts:49 (Anchor)              |     6 |     1 | medium   |
| D33 | KindVoice accepts anchor settings that play silently replaces for a kind cue                                    | src/types/show.ts:144 (KindVoice)           |     6 |     1 | medium   |
| D34 | ArcSpec documents the out mark as the exit's start even when a fade skips the exit                              | src/types/arc.ts:55 (ArcSpec.exit)          |     6 |     1 | low      |
| D35 | ArcSpec.exit documentation says a fade skips an exit that is already in progress, which the runtime does not do | src/types/arc.ts:58 (ArcSpec.exit)          |     7 |     1 | low      |
| D36 | ArcHandle.release documentation says the change happens later in the hold than it actually does                 | src/types/arc.ts:80 (ArcHandle.release)     |     7 |     1 | low      |
| D37 | OutlineVoice.role documentation leaves out the generated role that blend members report                         | src/types/outline.ts:51 (OutlineVoice.role) |     7 |     1 | low      |
| D38 | KindCue.ease documentation promises a phase curve for endless patches, which have none                          | src/types/show.ts:77 (KindCue.ease)         |     7 |     1 | low      |
| D39 | Query documentation leaves announced marks out of the resolver's candidates                                     | src/types/place.ts:22 (Query)               |     7 |     1 | low      |
