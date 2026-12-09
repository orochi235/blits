# core.history.unpage-voice: saturation

Repeated blind reviews of the area `core.history.unpage-voice` (4 files, 674 lines) at the frozen commit
`26b67aeebd`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.3%). The next defect should cost about $0.59. `skulkr scour report core.history.unpage-voice` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   1 |        2 |   2 |   0 |          – |      – |        – | $0.52 |    $0.26 |     3.9 |
|   2 | codex  |        4 |   2 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.43 |    $0.19 |     3.5 |
|   3 | codex  |        5 |   1 |        7 |   4 |   2 |        9.7 |    2.7 |    24.2% | $0.46 |    $0.20 |     3.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        11 |       17 |       21.5 |    4.5 |    15.3% |       – |
| all sources | Chao2     |        11 |       17 |        3.0 |    4.5 |    15.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                            | where                                                 | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | Frames from an unordered store can become unseekable                                                                              | src/engine/history/unpage.ts:151 (unpageTransport)    |     – |     0 | medium   |
| D2  | A pending prepare can bring discarded history back after a cut                                                                    | src/engine/history/unpage.ts:117 (cut)                |     – |     0 | medium   |
| D3  | A seek before the retained store range mutates history before failing                                                             | src/engine/history/unpage.ts:25 (cover)               |     – |     0 | medium   |
| D4  | A mark can be restored twice when it was paged again after prepare                                                                | src/engine/history/unpage.ts:153 (unpageTransport)    |     – |     0 | medium   |
| D5  | Frame preflight accepts impossible frame numbers and defers the error                                                             | src/engine/history/unpage.ts:102 (reachable)          |     – |     0 | low      |
| D6  | A time-based store can satisfy its load contract while omitting the paused frame requested by number                              | src/engine/history/unpage.ts:38 (coverFrame)          |     – |     0 | medium   |
| D7  | Dropping and reprobing in one frame restores the new snapshot to the dropped record                                               | src/engine/history/unpage.ts:326 (lives)              |     1 |     2 | medium   |
| D8  | Rewinding a released motion run can resurrect a collected object as a string subject.                                             | src/engine/history/unpage.ts:280 (unpageVoice)        |     2 |     1 | low      |
| D9  | Restoring motion read markers loses subjects that share the first retained frame                                                  | src/engine/history/unpage.ts:316 (unpageVoice)        |     – |     0 | medium   |
| D10 | Restoring a paged mark shares the store's archived timestamp, so a later seek mutates the stored copy                             | src/engine/history/unpage.ts:182 (unpageTransport)    |     – |     0 | medium   |
| D11 | A numbered history request that was never prepared throws the wrong error type                                                    | src/engine/history/unpage.ts:110 (preparedFrame)      |     – |     0 | low      |
| D12 | An older preparation that cannot cover the request is still picked and blocks a later preparation that could serve the paged read | src/engine/history/unpage.ts:72 (covering)            |     – |     0 | medium   |
| D13 | A failed unpack consumes the preparation and leaves history partially restored                                                    | src/engine/history/unpage.ts:28 (restore)             |     3 |     1 | medium   |
| D14 | Mark queries can still throw HistoryMiss after all archived announcements are restored.                                           | src/engine/history/unpage.ts:25 (restore)             |     1 |     3 | medium   |
| D15 | A live subject's send page can overwrite a previous life in the same frame.                                                       | src/engine/history/leave-expiry.ts:29 (watchLeavings) |     2 |     2 | medium   |
| D16 | A compact history load can lose the rebuild marker that suppresses duplicate sends.                                               | src/engine/history/unpage-voice.ts:192 (unlog)        |     2 |     1 | medium   |
| D17 | Leavings accumulate for the entire duration of a stored pause.                                                                    | src/engine/history/leave-expiry.ts:27 (watchLeavings) |     3 |     1 | medium   |
