# core.history.tape.copy: saturation

Repeated blind reviews of the area `core.history.tape.copy` (4 files, 751 lines) at the frozen commit
`93931e9d64`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.30. `skulkr ledger report core.history.tape.copy` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.56 |    $0.28 |     3.1 |
|   2 | codex  |        1 |   0 |        2 |   1 |   1 |        2.0 |    0.0 |    11.1% | $0.52 |    $0.54 |     2.6 |
|   3 | codex  |        1 |   0 |        2 |   1 |   0 |        2.0 |    0.0 |     0.0% | $0.39 |    $0.73 |     2.5 |
|   4 | codex  |        4 |   4 |        6 |   5 |   0 |       13.5 |    7.5 |    53.6% | $0.51 |    $0.33 |     2.9 |
|   5 | codex  |        3 |   3 |        8 |   7 |   0 |       24.8 |   16.8 |    64.6% | $0.63 |    $0.33 |     3.7 |
|   6 | codex  |        3 |   2 |       10 |   8 |   1 |       21.7 |   11.7 |    58.6% | $0.68 |    $0.33 |     4.6 |
|   7 | codex  |        3 |   1 |       11 |   9 |   1 |       26.4 |   15.4 |    62.0% | $0.57 |    $0.35 |     3.2 |
|   8 | codex  |        3 |   1 |       12 |   8 |   3 |       21.3 |    9.3 |    42.5% | $0.61 |    $0.37 |     3.7 |
|   9 | codex  |        3 |   3 |       15 |  11 |   3 |       32.9 |   17.9 |    51.5% | $0.64 |    $0.34 |     4.7 |
|  10 | codex  |        3 |   2 |       17 |  12 |   4 |       33.2 |   16.2 |    48.6% | $0.68 |    $0.34 |     4.0 |
|  11 | codex  |        4 |   4 |       21 |  16 |   4 |       50.1 |   29.1 |    56.4% | $0.72 |    $0.31 |     4.3 |
|  12 | codex  |        3 |   2 |       23 |  18 |   4 |       60.1 |   37.1 |    59.7% | $0.67 |    $0.31 |     4.1 |
|  13 | codex  |        3 |   2 |       25 |  20 |   3 |       86.5 |   61.5 |    61.0% | $0.77 |    $0.32 |     4.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       13 |       65.8 |   52.8 |    76.5% |       – |
| all sources | Chao2     |        20 |       39 |       13.0 |  121.6 |    64.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                                       | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | Projecting a subject fade during sleep changes the live fade's start                          | src/engine/history/tape/ahead.ts:199 (copyAhead)            |     – |     0 | medium   |
| D2  | A read ahead loses a pending forward seek on a reversed owner                                 | src/engine/history/tape/ahead.ts:233 (copyVoices)           |     – |     0 | medium   |
| D3  | The final projection replay keeps live mixes reachable after teardown                         | src/engine/history/tape/ahead.ts:69 (playAhead)             |     – |     0 | low      |
| D4  | A projection before the first sync skips every known start and mark.                          | src/engine/history/tape/ahead.ts:125 (nextEvent)            |     – |     0 | medium   |
| D5  | Read ahead folds separately recorded paused frames into one stop.                             | src/engine/history/tape/ahead.ts:148 (playTo)               |     – |     0 | medium   |
| D6  | Projecting beyond a paused clock prematurely starts host-pinned cues.                         | src/engine/history/tape/ahead.ts:150 (playTo)               |     – |     0 | medium   |
| D7  | A replayed rate change can hide a host-pinned start from the event scan.                      | src/engine/history/tape/ahead.ts:54 (playAhead)             |     – |     0 | medium   |
| D8  | An ahead copy loses anchor targets that finished before the copy was made.                    | src/engine/history/tape/ahead.ts:192 (copyAhead)            |     7 |     1 | medium   |
| D9  | Read ahead applies a rest fade recorded after a probe at the earlier probe time.              | src/engine/history/tape/ahead.ts:62 (playAhead)             |     – |     0 | medium   |
| D10 | A nested projection of the same tape can spin forever.                                        | src/engine/history/tape/ahead.ts:41 (playAhead)             |     – |     0 | high     |
| D11 | Read-ahead stages lose a role's switch state when they hand off the chain head.               | src/engine/history/tape/copy.ts:194 (handOn)                |     – |     0 | medium   |
| D12 | A carried delayed record retains its old step origin when its start moves earlier.            | src/engine/history/tape/copy.ts:229 (carry)                 |     – |     0 | medium   |
| D13 | Projecting a sleeping cue's wake writes to the live voice's initial controls.                 | src/engine/history/tape/copy.ts:46 (copyAhead)              |     – |     0 | medium   |
| D14 | Read-ahead stages lose the live pose history used by from-current cues.                       | src/engine/history/tape/copy.ts:87 (mirror)                 |     – |     0 | medium   |
| D15 | A dropped mix's announcement still adds a read-ahead sample                                   | src/engine/history/tape/ahead.ts:131 (nextEvent)            |     – |     0 | medium   |
| D16 | Read ahead loses the last sample time of a voice that has no patch step                       | src/engine/history/tape/copy.ts:232 (carry)                 |     – |     0 | medium   |
| D17 | A frame whose only tape calls came late skips its resting sample from before those calls      | src/engine/history/tape/ahead.ts:49 (playAhead)             |     – |     0 | medium   |
| D18 | Read ahead skips known events when a patch keeps its state in its sampler                     | src/engine/history/tape/ahead.ts:88 (carries)               |     – |     0 | medium   |
| D19 | A nested projection on another transport consumes the outer replay's frame flags              | src/engine/history/tape/ahead.ts:39 (playAhead)             |     – |     0 | medium   |
| D20 | Projecting the current time reruns a sampler that already produced the frame                  | src/engine/history/tape/copy.ts:237 (carry)                 |     – |     0 | medium   |
| D21 | Read ahead records a frame ID instead of a time as the last sample time of an owner weight    | src/engine/history/tape/copy.ts:239 (carry)                 |     – |     0 | medium   |
| D22 | Read ahead reuses the first recorded stagger after several drops instead of each drop's own   | src/engine/history/tape/copy.ts:159 (Link.delay)            |     – |     0 | medium   |
| D23 | A late transport grid write changes how an earlier replay stage samples                       | src/engine/history/tape/ahead.ts:192 (restage)              |     1 |     3 | medium   |
| D24 | A subject drop changes a projection that was already created                                  | src/engine/history/tape/copy.ts:272 (carry)                 |     1 |     1 | medium   |
| D25 | A projection can leave a span child waiting after its earliest mark becomes available         | src/engine/history/tape/ahead.ts:178 (playTo)               |     4 |     1 | medium   |
| D26 | An intermediate projection stop forgets voices that depart during the projection              | src/engine/history/tape/ahead.ts:68 (playAhead)             |     4 |     1 | medium   |
| D27 | Copying a mix after an earlier member drops can reverse cross-mix placement order             | src/engine/history/tape/copy.ts:25 (standIn)                |     4 |     2 | medium   |
| D28 | Debugger page inspection splits the restored history of a shared motion                       | src/engine/history/tape/inspect-page.ts:114 (historySource) |     4 |     1 | medium   |
| D29 | An ahead read can take a pending retarget's base after it starts                              | src/engine/history/tape/ahead.ts:55 (playAhead)             |     5 |     2 | medium   |
| D30 | A resting fade cannot settle at an announced stop the projection reads                        | src/engine/history/tape/ahead.ts:69 (playAhead)             |     5 |     3 | medium   |
| D31 | Timing skips placement on a held drive even when its next sync lands anchors                  | src/engine/history/tape/placed.ts:26 (asPlaced)             |     5 |     1 | low      |
| D32 | Read-ahead starts a sleeping cue before its next grid boundary                                | src/engine/history/tape/ahead.ts:178 (playTo)               |     6 |     1 | medium   |
| D33 | Eager record copying runs patch clone callbacks outside the live read guard                   | src/engine/history/tape/copy.ts:62 (copyAhead)              |     6 |     1 | low      |
| D34 | Several read-ahead stops in one grid cell run a stateful sampler several times                | src/engine/history/tape/ahead.ts:177 (playTo)               |     7 |     2 | medium   |
| D35 | A projection samples an obsolete host-pinned mark after a rate change                         | src/engine/history/tape/ahead.ts:134 (nextEvent)            |     8 |     1 | medium   |
| D36 | Prepared debugger reads count late motion changes from their own frame                        | src/engine/history/tape/inspect-page.ts:26 (inspectPage)    |     9 |     3 | medium   |
| D37 | A read ahead misses a pending wake inside a paced grid cell                                   | src/engine/history/tape/copy.ts:58 (standIn)                |     9 |     1 | medium   |
| D38 | Reviving a paged voice can overwrite a resident voice's motion run during debugger inspection | src/engine/history/tape/inspect-page.ts:36 (inspectPage)    |     9 |     1 | medium   |
| D39 | Timing skips a span fit that the next sync will retry                                         | src/engine/history/tape/placed.ts:64 (placedCopies)         |    10 |     1 | low      |
| D40 | An unread sampler that keeps state skips the known events before its first projected probe    | src/engine/history/tape/ahead.ts:108 (carries)              |    10 |     1 | medium   |
| D41 | Ahead replay skips the samples that carry a role's band through a taped weight change         | src/engine/history/tape/ahead.ts:108 (carries)              |    11 |     1 | medium   |
| D42 | A historical child reads its retired owner's latest clock                                     | src/engine/history/tape/copy.ts:176 (copyVoices)            |    11 |     1 | medium   |
| D43 | A reduce callback can change the live mix while a projection advances its copy                | src/engine/history/tape/ahead.ts:200 (playTo)               |    11 |     1 | medium   |
| D44 | A later live probe can switch on a role in an already-created projection                      | src/engine/history/tape/copy.ts:112 (copyAhead)             |    11 |     1 | medium   |
| D45 | A read ahead skips the first grid sample that can start an off-grid cue                       | src/engine/history/tape/ahead.ts:152 (nextEvent)            |    12 |     1 | medium   |
| D46 | A read ahead misses a start placed before a newly announced mark                              | src/engine/history/tape/ahead.ts:44 (playAhead)             |    12 |     1 | medium   |
| D47 | Timing throws when placing a pinned start with frame-based catch-up                           | src/engine/history/tape/placed.ts:77 (standingCopies)       |    13 |     1 | medium   |
| D48 | Read-ahead samples a sibling before its recorded pre-read call                                | src/engine/history/tape/ahead.ts:77 (playAhead)             |    13 |     1 | medium   |
