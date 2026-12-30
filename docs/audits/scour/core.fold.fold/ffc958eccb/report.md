# core.fold.fold: saturation

Repeated blind reviews of the area `core.fold.fold` (6 files, 994 lines) at the frozen commit
`ffc958eccb`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next defect would cost about $0.44, over the limit of $0.44 (4× the $0.11 going rate). The next defect should cost about $0.44. `skulkr ledger report core.fold.fold` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   3 |        6 |   6 |   0 |          – |      – |        – | $0.47 |    $0.08 |     3.2 |
|   2 | codex  |        5 |   1 |        7 |   3 |   4 |        7.6 |    0.6 |     7.4% | $0.34 |    $0.12 |     2.4 |
|   3 | codex  |        6 |   3 |       11 |   6 |   3 |       15.0 |    4.0 |    22.2% | $0.36 |    $0.11 |     2.4 |
|   4 | codex  |        5 |   5 |       14 |   9 |   3 |       24.1 |   10.1 |    35.1% | $0.25 |    $0.10 |     1.4 |
|   5 | codex  |        6 |   3 |       17 |  11 |   4 |       29.1 |   12.1 |    37.2% | $0.28 |    $0.10 |     1.5 |
|   6 | codex  |        5 |   3 |       20 |  13 |   4 |       37.6 |   17.6 |    38.6% | $0.28 |    $0.10 |     1.5 |
|   7 | codex  |        4 |   1 |       21 |  13 |   5 |       35.5 |   14.5 |    34.9% | $0.36 |    $0.11 |     2.2 |
|   8 | codex  |        6 |   2 |       23 |  13 |   6 |       35.3 |   12.3 |    30.2% | $0.30 |    $0.11 |     1.8 |
|   9 | codex  |        4 |   1 |       24 |  14 |   5 |       41.4 |   17.4 |    31.3% | $0.36 |    $0.13 |     1.9 |
|  10 | codex  |        4 |   1 |       25 |  15 |   5 |       45.3 |   20.3 |    31.7% | $0.25 |    $0.13 |     1.5 |
|  11 | codex  |        5 |   5 |       30 |  20 |   5 |       66.4 |   36.4 |    38.9% | $0.35 |    $0.12 |     2.2 |
|  12 | codex  |       11 |   4 |       35 |  21 |   9 |       57.5 |   22.5 |    33.6% | $0.51 |    $0.12 |     3.9 |
|  13 | codex  |        6 |   1 |       36 |  20 |   8 |       59.1 |   23.1 |    29.3% | $0.46 |    $0.13 |     2.9 |
|  14 | codex  |        6 |   1 |       37 |  20 |   7 |       63.5 |   26.5 |    27.1% | $0.46 |    $0.14 |     3.2 |
|  15 | codex  |        5 |   0 |       37 |  19 |   8 |       58.1 |   21.1 |    23.9% | $0.32 |    $0.14 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       12 |       14.1 |    2.1 |     9.4% |       – |
| all sources | Chao2     |        21 |       56 |       15.0 |   21.5 |    21.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                      | where                                                                                        | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A kit silently drops its non-enumerable own channels                                                                        | src/engine/fold/channels.ts:433 (namesOf)                                                    |     – |     0 | low      |
| D2  | A bounded stock channel can never report rest when its neutral value is outside the bounds                                  | src/engine/fold/fold.ts:37 (restsAt)                                                         |     – |     0 | medium   |
| D3  | A stock array channel can overwrite its own patch input when used as the probe output                                       | src/engine/fold/fold.ts:305 (foldWith)                                                       |     – |     0 | medium   |
| D4  | Replacement poses share nested arrays with their input deltas                                                               | src/engine/fold/fold.ts:176 (apply)                                                          |     – |     0 | medium   |
| D5  | Numeric channel bounds can change without updating compatibility checks                                                     | src/engine/fold/channels.ts:274 (numberChannel)                                              |     – |     0 | low      |
| D6  | Reusing a probe output leaves an own property for a channel that should be absent                                           | src/engine/fold/fold.ts:301 (foldWith)                                                       |     – |     0 | low      |
| D7  | Keys use the original vector interpolation after the channel's lerp is replaced                                             | src/engine/fold/channels.ts:31 (lerpInto)                                                    |     – |     0 | medium   |
| D8  | Bounded rest-less channels appear on fresh poses with no contribution                                                       | src/engine/fold/fold.ts:188 (clamp)                                                          |     – |     0 | low      |
| D9  | Folding into a custom merge result can overwrite a shared array                                                             | src/engine/fold/fold.ts:98 (merged)                                                          |     – |     0 | medium   |
| D10 | A reentrant probe can replace an outer voice's vector contribution mid-fold.                                                | src/engine/fold/fold.ts:137 (apply)                                                          |     – |     0 | medium   |
| D11 | Reused vector outputs bypass the channel's custom rest copy.                                                                | src/engine/fold/fold.ts:305 (foldWith)                                                       |     – |     0 | low      |
| D12 | Changing a vector axis channel's merge leaves the vector using stock lane arithmetic.                                       | src/engine/fold/channels.ts:122 (stockFold)                                                  |     – |     0 | low      |
| D13 | A channel that copies a class instance fails its rest check even with no active voices.                                     | src/engine/fold/fold.ts:39 (restsAt)                                                         |     – |     0 | medium   |
| D14 | An angle lane loses whole-turn rest equivalence when its vector also contains a custom scalar channel.                      | src/engine/fold/fold.ts:41 (restsAt)                                                         |     – |     0 | medium   |
| D15 | A nested probe can cause the outer fold to skip a later voice when that voice starts keeping state.                         | src/engine/fold/fold.ts:394 (foldDetour)                                                     |     – |     0 | medium   |
| D16 | A stock vector remains eligible for GPU interpolation after one of its axes is given a custom lerp.                         | src/engine/fold/channels.ts:113 (numericOf)                                                  |     1 |     1 | medium   |
| D17 | Fade-at-rest can discard a bounded contribution that still changes the pose.                                                | src/engine/fold/fold.ts:37 (restsAt)                                                         |     3 |     1 | medium   |
| D18 | A reused output can supply a phantom contribution from its prototype                                                        | src/engine/fold/fold.ts:320 (foldWith)                                                       |     1 |     2 | medium   |
| D19 | An existing mix keeps using stock addition after its channel merge changes                                                  | src/engine/fold/fold.ts:169 (apply)                                                          |     1 |     1 | low      |
| D20 | A plain-object channel with a nested Map fails its rest check even when untouched.                                          | src/engine/fold/rest-equality.ts:37 (near)                                                   |     1 |     3 | medium   |
| D21 | Bounds are silently ignored for bigint typed arrays.                                                                        | src/engine/fold/typed-bounds.ts:37 (clampIndexed)                                            |     1 |     3 | low      |
| D22 | A throwing channel callback leaves replacement-band history out of sync with the live fold.                                 | src/engine/fold/fold.ts:197 (apply)                                                          |     1 |     2 | medium   |
| D23 | A copied Date from another realm is reported as moving even when it is at rest.                                             | src/engine/fold/rest-equality.ts:30 (near)                                                   |     2 |     2 | low      |
| D24 | Copied binary values are reported as active even when their contents match the rest value.                                  | src/engine/fold/rest-equality.ts:37 (near)                                                   |     3 |     1 | low      |
| D25 | An array channel can report rest after a named field changes.                                                               | src/engine/fold/rest-equality.ts:24 (near)                                                   |     3 |     1 | low      |
| D26 | The merge shortcut drops named fields from an array contribution.                                                           | src/engine/fold/fold.ts:117 (merged)                                                         |     3 |     1 | low      |
| D27 | A channel named __proto__ disappears from a blank pose                                                                      | src/engine/fold/blank.ts:24 (Pose)                                                           |     – |     0 | low      |
| D28 | A callable field in a plain-object rest makes pose creation throw                                                           | src/engine/fold/blank.ts:26 (blanks)                                                         |     – |     0 | medium   |
| D29 | A class instance nested inside a copied fold rest loses its methods                                                         | src/engine/fold/blank.ts:38 (checkFoldCopy)                                                  |     – |     0 | medium   |
| D30 | Blank poses call a rest's custom copy method with the wrong receiver                                                        | src/engine/fold/blank.ts:30 (blanks)                                                         |     – |     0 | medium   |
| D31 | Two laned replacement colors share one output array, so one overwrites the other                                            | src/engine/fold/blank.ts:50 (exclusiveArray), src/engine/fold/blank.ts:72 (createExclusive)  |     – |     0 | medium   |
| D32 | Blank poses put the __proto__ channel ahead of kit channels declared before it                                              | src/engine/fold/blank.ts:29 (blanks)                                                         |     – |     0 | low      |
| D33 | Blank pose creation calls a custom channel copier with the wrong receiver                                                   | src/engine/fold/blank.ts:31 (blanks)                                                         |     – |     0 | medium   |
| D34 | Probing into an array shared with a replacement channel can erase the patch's value.                                        | src/engine/fold/blank.ts:81 (createExclusive)                                                |     – |     0 | medium   |
| D35 | A callable rest is reused without copying, allowing mutations to persist across folds.                                      | src/engine/fold/blank.ts:42 (checkFold)                                                      |     – |     0 | low      |
| D36 | Standalone fold loses a channel literally named __proto__                                                                   | src/engine/fold/stack.ts:25 (fold)                                                           |     – |     0 | low      |
| D37 | Standalone fold treats inherited properties in a partial delta as contributions                                             | src/engine/fold/stack.ts:33 (fold)                                                           |     – |     0 | medium   |
| D38 | A standalone in-place fold can mutate a channel's class-instance rest.                                                      | src/engine/fold/stack.ts:25 (fold)                                                           |     – |     0 | medium   |
| D39 | Standalone fold silently treats a channel with a rest and no scale as a switch                                              | src/engine/fold/stack.ts:38 (fold)                                                           |     – |     0 | medium   |
| D40 | Standalone fold's type requires the last value even though it may be absent                                                 | src/engine/fold/stack.ts:16 (fold)                                                           |    12 |     1 | medium   |
| D41 | Standalone fold's docs say rest-less channels are replaced, but they still merge                                            | src/engine/fold/stack.ts:10 (fold)                                                           |     – |     0 | low      |
| D42 | An empty standalone fold creates a field the mix omits.                                                                     | src/engine/fold/stack.ts:28 (fold)                                                           |     – |     0 | medium   |
| D43 | Standalone fold accepts a five-component ink pose as a replacement contribution.                                            | src/engine/fold/stack.ts:43 (fold)                                                           |     – |     0 | low      |
| D44 | Standalone fold shares nested arrays in replacement objects with the input delta.                                           | src/engine/fold/stack.ts:46 (fold)                                                           |     – |     0 | medium   |
| D45 | Standalone fold's return type requires a replacement field that the implementation can omit.                                | src/engine/fold/stack.ts:18 (fold)                                                           |     – |     0 | medium   |
| D46 | A foreign floating-point array can throw when its bounds have valid endpoints                                               | src/engine/fold/typed-bounds.ts:28 (fitting)                                                 |     – |     0 | low      |
| D47 | Fade-at-rest treats different foreign DataViews as equal                                                                    | src/engine/fold/rest-equality.ts:5 (indexed)                                                 |     – |     0 | low      |
| D48 | Copying a DataView rest makes its channel report movement with no voices                                                    | src/engine/fold/rest-equality.ts:27 (near)                                                   |     – |     0 | medium   |
| D49 | Rest comparison ignores symbol-keyed channel fields, so differences in them go unnoticed                                    | src/engine/fold/rest-equality.ts:28 (near)                                                   |     – |     0 | low      |
| D50 | A copied Date inside a resting value makes atRest return false                                                              | src/engine/fold/rest-equality.ts:27 (near)                                                   |     – |     0 | medium   |
| D51 | Foreign floating-point typed arrays are clamped to integer endpoints                                                        | src/engine/fold/typed-bounds.ts:27 (fitting)                                                 |     – |     0 | low      |
| D52 | Rest comparison ignores symbol-keyed fields of plain values                                                                 | src/engine/fold/rest-equality.ts:28 (near)                                                   |     – |     0 | low      |
| D53 | Rest comparison treats distinct iframe DataViews as empty arrays                                                            | src/engine/fold/rest-equality.ts:5 (indexed)                                                 |     – |     0 | low      |
| D54 | Standalone fold changes the identity of rest-less object contributions between merges                                       | src/engine/fold/stack.ts:49 (fold)                                                           |     4 |     3 | medium   |
| D55 | Rest comparison treats arrays and typed arrays as interchangeable                                                           | src/engine/fold/rest-equality.ts:31 (near)                                                   |     4 |     4 | low      |
| D56 | A live rest-less object pose exposes the patch's own object instead of a copy                                               | src/engine/fold/fold.ts:212 (apply)                                                          |     4 |     5 | medium   |
| D57 | Rest comparison misses changes in shared references                                                                         | src/engine/fold/rest-equality.ts:30 (near)                                                   |     4 |     6 | low      |
| D58 | Bounds change clamped BigInt tuple elements to numbers                                                                      | src/engine/fold/typed-bounds.ts:65 (clampIndexed)                                            |     4 |     5 | low      |
| D59 | Using the subject as the probe output erases a vector before its patch reads it                                             | src/engine/fold/fold.ts:345 (foldWith)                                                       |     5 |     1 | medium   |
| D60 | Moving a pure merge result into an array accumulator can lose the channel's associated state                                | src/engine/fold/fold.ts:112 (merged)                                                         |     5 |     1 | medium   |
| D61 | BigInt bounds can emit integers outside an infinite singleton range                                                         | src/engine/fold/typed-bounds.ts:38 (clampBigInt)                                             |     5 |     1 | low      |
| D62 | A rest-less channel throws on a reusable output whose inherited getter returns undefined                                    | src/engine/fold/blank.ts:77 (clearAbsent)                                                    |     6 |     2 | medium   |
| D63 | Paused send counts are discarded before the history store can receive them                                                  | src/engine/fold/step-sends.ts:117 (trimHeldFrames)                                           |     6 |     1 | medium   |
| D64 | The array merge shortcut writes into a frozen accumulator from a custom channel                                             | src/engine/fold/fold.ts:122 (merged)                                                         |     6 |     2 | medium   |
| D65 | Rest-less channels silently accept a scale function that can never run                                                      | src/engine/fold/blank.ts:41 (checkFold)                                                      |     7 |     1 | low      |
| D66 | A bounded neutral pose can fail its channel's custom rest comparison                                                        | src/engine/fold/fold.ts:77 (restingValue)                                                    |     8 |     1 | low      |
| D67 | Paused send trimming can strand archived life rows in an active log                                                         | src/engine/fold/step-sends.ts:116 (trimHeldFrames)                                           |     8 |     1 | low      |
| D68 | Rebuilding and probing one voice repeatedly in a frame grows its send log without a bound                                   | src/engine/fold/step-sends.ts:59 (logSend)                                                   |     9 |     1 | medium   |
| D69 | Reusing an output array can overwrite another channel's previous value                                                      | src/engine/fold/blank.ts:98 (exclusiveArray), src/engine/fold/blank.ts:130 (createExclusive) |    10 |     1 | low      |
| D70 | Rest comparison treats a copied regular expression as different from its rest, so an empty mix reports that it is active    | src/engine/fold/rest-equality.ts:51 (nativeNear)                                             |    11 |     5 | medium   |
| D71 | Clamping a frozen array loses metadata that the channel's copy preserved                                                    | src/engine/fold/fold.ts:221 (bound)                                                          |    11 |     5 | medium   |
| D72 | A rested channel cannot probe into a getter-only output that a rest-less channel accepts                                    | src/engine/fold/fold.ts:335 (foldWith)                                                       |    11 |     4 | medium   |
| D73 | Bounds replace numeric-looking text elements in plain array channels                                                        | src/engine/fold/typed-bounds.ts:76 (clampIndexed)                                            |    11 |     3 | medium   |
| D74 | A failed cleanup can leave the lending stack holding channels permanently                                                   | src/engine/fold/take.ts:37 (closeLent)                                                       |    11 |     4 | medium   |
| D75 | Masking an absent inherited channel on a reused output leaves an own property, so a spread of the pose includes the channel | src/engine/fold/blank.ts:80 (clearAbsent)                                                    |    12 |     1 | low      |
| D76 | Two fields can both get the last value when a channel's merge returns a reused scratch object                               | src/engine/fold/take.ts:60 (take)                                                            |    12 |     1 | medium   |
| D77 | A reused output bypasses a custom copy installed on the channel after the mix was constructed                               | src/engine/fold/fold.ts:325 (foldWith)                                                       |    12 |     2 | medium   |
| D78 | pose() keeps using the old copy callback after a channel is customized                                                      | src/engine/fold/blank.ts:29 (blanks)                                                         |    12 |     2 | low      |
| D79 | A same-time rest read at zero weight leaves hysteresis switched on                                                          | src/engine/fold/fold.ts:364 (foldWith)                                                       |    13 |     2 | medium   |
| D80 | A mutating fold can change callback state inside its declared rest                                                          | src/engine/fold/blank.ts:41 (checkFold)                                                      |    14 |     1 | medium   |
| D81 | Paused send history retains frames the transport removes from the middle of a run                                           | src/engine/fold/step-sends.ts:122 (trimHeldFrames)                                           |     – |     0 | medium   |
| D82 | A pause off the sampling grid never trims its expired send frames                                                           | src/engine/fold/step-sends.ts:121 (trimHeldFrames)                                           |     – |     0 | medium   |
| D83 | A coarse sampling grid can evict send counts for frames still in history                                                    | src/engine/fold/step-sends.ts:94 (trimSendLog)                                               |     – |     0 | medium   |
| D84 | A failed history write can leave a replayed rebuild logged with zero sends                                                  | src/engine/fold/step-sends.ts:79 (logSend)                                                   |     – |     0 | medium   |
| D85 | A grid-rounded send row can hide the count needed by an earlier archived frame                                              | src/engine/fold/step-sends.ts:78 (logSend)                                                   |     – |     0 | medium   |
| D86 | An active send log stops shedding expired frames when the paused pose is cached                                             | src/engine/fold/step-sends.ts:86 (trimSendLog)                                               |     – |     0 | low      |
