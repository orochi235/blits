# core.types.place: saturation

Repeated blind reviews of the area `core.types.place` (4 files, 568 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (17.3%). The next defect should cost about $0.09. `skulkr scour report core.types.place` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.18 |    $0.01 |     1.2 |
|   2 | codex  |       15 |   6 |       18 |  10 |   8 |       21.1 |    3.1 |    14.8% | $0.27 |    $0.02 |     2.3 |
|   3 | codex  |       12 |   2 |       20 |   9 |   3 |       29.0 |    9.0 |    17.3% | $0.20 |    $0.03 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       20 |       29.0 |    9.0 |    17.3% |       – |
| all sources | Chao2     |         3 |       20 |        3.0 |    9.0 |    17.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                  | where                                     | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------|-------------------------------------------|------:|------:|----------|
| D1  | ArcSpec accepts an owner remap that arc rejects                                         | src/types/arc.ts:46 (ArcSpec)             |     1 |     3 | medium   |
| D2  | ArcVoice documents the wrong default length for a remapped part                         | src/types/arc.ts:26 (ArcVoice.duration)   |     1 |     3 | low      |
| D3  | An arc's documented in mark can land after enter ends                                   | src/types/arc.ts:47 (ArcSpec.enter)       |     1 |     3 | low      |
| D4  | The role lane reason can identify the voice that forces its own role off                | src/types/outline.ts:105 (OffLane)        |     1 |     3 | low      |
| D5  | Query documentation omits the sibling restriction and explicit-score escape             | src/types/place.ts:22 (Query)             |     1 |     2 | medium   |
| D6  | Numeric placements under an owner use the owner's clock                                 | src/types/place.ts:57 (Placement)         |     1 |     3 | medium   |
| D7  | Hit offsets are bounded by the remapped pass                                            | src/types/place.ts:106 (Hit.at)           |     1 |     3 | medium   |
| D8  | BookOptions rejects existing handlers that take events without returning a cancellation | src/types/place.ts:162 (BookOptions.take) |     1 |     1 | low      |
| D9  | Cue accepts both kind and arc fields in a single object                                 | src/types/show.ts:112 (Cue)               |     1 |     2 | medium   |
| D10 | ArcCue accepts a cue with no parts                                                      | src/types/show.ts:97 (ArcCue)             |     1 |     2 | medium   |
| D11 | ShowHandle hides release on the handles returned for arcs                               | src/types/show.ts:167 (ShowHandle.cues)   |     1 |     3 | medium   |
| D12 | Json admits numbers that change on a JSON round trip                                    | src/types/show.ts:11 (Json)               |     1 |     3 | low      |
| D13 | Canceling a booker inside take leaves that call's future booking scheduled.             | src/types/place.ts:185 (Booker.cancel)    |     2 |     1 | medium   |
| D14 | KindCue accepts length and end together even though play rejects that combination.      | src/types/show.ts:65 (KindCue.length)     |     2 |     1 | low      |
| D15 | A kind cue's reported length can exceed the duration of its actual voices.              | src/types/show.ts:61 (KindCue.length)     |     2 |     1 | medium   |
| D16 | The KindVoice factory type omits the fallback fade supported at runtime.                | src/types/show.ts:131 (KindVoice)         |     2 |     1 | low      |
| D17 | A voice fails to stay pending when its end anchor is unresolved.                        | src/types/place.ts:58 (Placement)         |     2 |     1 | low      |
| D18 | An arc's coast mark can occur before its played resolution.                             | src/types/place.ts:4 (Mark)               |     2 |     1 | low      |
| D19 | A moved booking can be canceled without being taken again at the same sync.             | src/types/place.ts:154 (BookOptions.take) |     3 |     1 | low      |
| D20 | KindCue accepts an explicit end together with freeze set to after.                      | src/types/show.ts:74 (KindCue.freeze)     |     3 |     1 | medium   |
