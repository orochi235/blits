# core.history.unpage-voice: saturation

Repeated blind reviews of the area `core.history.unpage-voice` (4 files, 995 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next defect would cost about $0.53, over the limit of $0.41 (4× the $0.10 going rate). The next defect should cost about $0.53. `skulkr ledger report core.history.unpage-voice` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        1 |   1 |        1 |   1 |   0 |          – |      – |        – | $0.36 |    $0.36 |     2.5 |
|   2 | codex  |        3 |   2 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.37 |    $0.24 |     2.8 |
|   3 | codex  |        3 |   2 |        5 |   3 |   2 |        6.5 |    1.5 |    25.7% | $0.33 |    $0.21 |     2.3 |
|   4 | codex  |        2 |   2 |        7 |   5 |   2 |       11.7 |    4.7 |    43.9% | $0.61 |    $0.24 |     3.6 |
|   5 | codex  |        2 |   1 |        8 |   5 |   3 |       11.3 |    3.3 |    35.0% | $0.56 |    $0.28 |     3.5 |
|   6 | codex  |        3 |   1 |        9 |   5 |   3 |       12.5 |    3.5 |    28.8% | $0.49 |    $0.30 |     3.1 |
|   7 | codex  |        2 |   0 |        9 |   4 |   4 |       10.7 |    1.7 |    18.8% | $0.47 |    $0.35 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        5 |        6.1 |    1.1 |    27.3% |       – |
| all sources | Chao2     |        13 |       21 |        7.0 |    7.7 |    23.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                            | where                                                                                                | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A live subject's send page can overwrite a previous life in the same frame.                                                       | src/engine/history/leave-expiry.ts:29 (watchLeavings)                                                |     – |     0 | medium   |
| D2  | Leavings accumulate for the entire duration of a stored pause.                                                                    | src/engine/history/leave-expiry.ts:27 (watchLeavings)                                                |     – |     0 | medium   |
| D3  | Historical projection recomputes the bounds of an already committed glide.                                                        | src/engine/history/then.ts:34 (sampleThen)                                                           |     – |     0 | medium   |
| D4  | Retrying a failed leaving pack loses earlier lives' archived send counts.                                                         | src/engine/history/sent-pages.ts:48 (pageSent)                                                       |     – |     0 | medium   |
| D5  | A held clock can age out frames while leaving their subject leavings unexpired.                                                   | src/engine/history/leave-expiry.ts:56 (expireLeavings)                                               |     – |     0 | medium   |
| D6  | Paging can give one keep owner another owner's state when their call order changes.                                               | src/engine/history/pack.ts:57 (packHeld)                                                             |     – |     0 | medium   |
| D7  | Packing keeps separately breaks shared state across nested keep owners.                                                           | src/engine/history/pack.ts:70 (packHeld)                                                             |     – |     0 | medium   |
| D8  | A historical motion read can keep a backdated set made after its frame                                                            | src/engine/history/then.ts:30 (sampleThen)                                                           |     – |     0 | medium   |
| D9  | A historical motion read silently skips pending backdated changes                                                                 | src/engine/history/then.ts:44 (sampleThen)                                                           |     – |     0 | medium   |
| D10 | Restoring kept values can consume an in-memory store's saved copy                                                                 | src/engine/history/pack.ts:82 (unpackHeld)                                                           |     – |     0 | medium   |
| D11 | A backdated future motion change can become the starting state of an earlier projection                                           | src/engine/history/then.ts:30 (sampleThen)                                                           |     – |     0 | medium   |
| D12 | Packing a subject's leaving drops the band transitions needed before it left                                                      | src/engine/history/pack.ts:35 (packHeld)                                                             |     – |     0 | medium   |
| D13 | Historical motion projection can cache initial runs for every requested ID.                                                       | src/engine/history/then.ts:25 (sampleThen)                                                           |     – |     0 | medium   |
| D14 | Historical motion sampling drops untimed changes already made by the cut.                                                         | src/engine/history/then.ts:36 (sampleThen)                                                           |     – |     0 | medium   |
| D15 | A state serializer that returns undefined loses its state on restore.                                                             | src/engine/history/pack.ts:69 (unpackHeld)                                                           |     – |     0 | medium   |
| D16 | A later tween change makes past projections recompute an already-recorded duration                                                | src/engine/history/then.ts:19 (sampleThen)                                                           |     – |     0 | medium   |
| D17 | A historical motion read shows a sleeping change in frames before the change woke                                                 | src/engine/history/then.ts:16 (sampleThen)                                                           |     – |     0 | medium   |
| D18 | Frames from an unordered store can become unseekable                                                                              | src/engine/history/unpage.ts:151 (unpageTransport)                                                   |     – |     0 | medium   |
| D19 | A pending prepare can bring discarded history back after a cut                                                                    | src/engine/history/unpage.ts:117 (cut)                                                               |     – |     0 | medium   |
| D20 | A seek before the retained store range mutates history before failing                                                             | src/engine/history/unpage.ts:25 (cover)                                                              |     – |     0 | medium   |
| D21 | A mark can be restored twice when it was paged again after prepare                                                                | src/engine/history/unpage.ts:153 (unpageTransport)                                                   |     – |     0 | medium   |
| D22 | Frame preflight accepts impossible frame numbers and defers the error                                                             | src/engine/history/unpage.ts:102 (reachable)                                                         |     – |     0 | low      |
| D23 | A time-based store can satisfy its load contract while omitting the paused frame requested by number                              | src/engine/history/unpage.ts:38 (coverFrame)                                                         |     – |     0 | medium   |
| D24 | Dropping and reprobing in one frame restores the new snapshot to the dropped record                                               | src/engine/history/unpage.ts:326 (lives)                                                             |     – |     0 | medium   |
| D25 | Rewinding a released motion run can resurrect a collected object as a string subject.                                             | src/engine/history/unpage.ts:280 (unpageVoice)                                                       |     – |     0 | low      |
| D26 | Restoring motion read markers loses subjects that share the first retained frame                                                  | src/engine/history/unpage.ts:316 (unpageVoice)                                                       |     – |     0 | medium   |
| D27 | Restoring a paged mark shares the store's archived timestamp, so a later seek mutates the stored copy                             | src/engine/history/unpage.ts:182 (unpageTransport)                                                   |     – |     0 | medium   |
| D28 | A numbered history request that was never prepared throws the wrong error type                                                    | src/engine/history/unpage.ts:110 (preparedFrame)                                                     |     – |     0 | low      |
| D29 | An older preparation that cannot cover the request is still picked and blocks a later preparation that could serve the paged read | src/engine/history/unpage.ts:72 (covering)                                                           |     – |     0 | medium   |
| D30 | A failed unpack consumes the preparation and leaves history partially restored                                                    | src/engine/history/unpage.ts:28 (restore)                                                            |     – |     0 | medium   |
| D31 | Mark queries can still throw HistoryMiss after all archived announcements are restored.                                           | src/engine/history/unpage.ts:25 (restore)                                                            |     – |     0 | medium   |
| D32 | A compact history load can lose the rebuild marker that suppresses duplicate sends.                                               | src/engine/history/unpage-voice.ts:192 (unlog)                                                       |     – |     0 | medium   |
| D33 | Retrying a failed whole-voice page overwrites an earlier life's send count                                                        | src/engine/history/sent-pages.ts:77 (pageSent)                                                       |     1 |     2 | medium   |
| D34 | Batched history records can all retain the last state serialized by a patch.                                                      | src/engine/history/pack.ts:113 (packHeld)                                                            |     2 |     2 | medium   |
| D35 | Re-paging a partially restored keep record loses identities already rebound to the live patch.                                    | src/engine/history/pack.ts:97 (packHeld)                                                             |     2 |     1 | medium   |
| D36 | Re-paging a restored send row can append the same life repeatedly.                                                                | src/engine/history/sent-pages.ts:75 (pageSent)                                                       |     3 |     1 | low      |
| D37 | Store-backed history can lose numbered frames from the middle of a long pause.                                                    | src/engine/history/unpage.ts:124 (preparedFrame), src/engine/history/unpage.ts:213 (unpageTransport) |     3 |     2 | medium   |
| D38 | A compact archive can restore a prior subject life's send count onto a later life                                                 | src/engine/history/unpage-voice.ts:309 (lives)                                                       |     4 |     1 | medium   |
| D39 | An archived announcement made after a drop returns after a seek to before the drop                                                | src/engine/history/unpage.ts:165 (cut)                                                               |     4 |     4 | medium   |
| D40 | A reset-only send row can retain the step count from the row it replaced                                                          | src/engine/history/unpage-voice.ts:244 (unlog)                                                       |     5 |     1 | medium   |
| D41 | A retained snapshot seed blocks restoration of newer snapshots from a pause                                                       | src/engine/history/unpage-voice.ts:138 (unpageVoice)                                                 |     6 |     2 | medium   |
