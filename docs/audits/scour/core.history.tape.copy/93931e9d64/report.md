# core.history.tape.copy: saturation

Repeated blind reviews of the area `core.history.tape.copy` (4 files, 751 lines) at the frozen commit
`93931e9d64`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next defect would cost about $0.50, over the limit of $0.36 (4× the $0.09 going rate). The next defect should cost about $0.50. `skulkr scour report core.history.tape.copy` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.56 |    $0.28 |     3.1 |
|   2 | codex  |        1 |   0 |        2 |   1 |   1 |        2.0 |    0.0 |    11.1% | $0.52 |    $0.54 |     2.6 |
|   3 | codex  |        1 |   0 |        2 |   1 |   0 |        2.0 |    0.0 |     0.0% | $0.39 |    $0.73 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        10 |       16 |       51.1 |   35.1 |    60.9% |       – |
| all sources | Chao2     |        10 |       16 |        3.0 |   35.1 |    60.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                      | where                                             | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | Projecting a subject fade during sleep changes the live fade's start                        | src/engine/history/tape/ahead.ts:199 (copyAhead)  |     – |     0 | medium   |
| D2  | A read ahead loses a pending forward seek on a reversed owner                               | src/engine/history/tape/ahead.ts:233 (copyVoices) |     – |     0 | medium   |
| D3  | The final projection replay keeps live mixes reachable after teardown                       | src/engine/history/tape/ahead.ts:69 (playAhead)   |     – |     0 | low      |
| D4  | A projection before the first sync skips every known start and mark.                        | src/engine/history/tape/ahead.ts:125 (nextEvent)  |     – |     0 | medium   |
| D5  | Read ahead folds separately recorded paused frames into one stop.                           | src/engine/history/tape/ahead.ts:148 (playTo)     |     – |     0 | medium   |
| D6  | Projecting beyond a paused clock prematurely starts host-pinned cues.                       | src/engine/history/tape/ahead.ts:150 (playTo)     |     – |     0 | medium   |
| D7  | A replayed rate change can hide a host-pinned start from the event scan.                    | src/engine/history/tape/ahead.ts:54 (playAhead)   |     – |     0 | medium   |
| D8  | An ahead copy loses anchor targets that finished before the copy was made.                  | src/engine/history/tape/ahead.ts:192 (copyAhead)  |     – |     0 | medium   |
| D9  | Read ahead applies a rest fade recorded after a probe at the earlier probe time.            | src/engine/history/tape/ahead.ts:62 (playAhead)   |     – |     0 | medium   |
| D10 | A nested projection of the same tape can spin forever.                                      | src/engine/history/tape/ahead.ts:41 (playAhead)   |     – |     0 | high     |
| D11 | Read-ahead stages lose a role's switch state when they hand off the chain head.             | src/engine/history/tape/copy.ts:194 (handOn)      |     – |     0 | medium   |
| D12 | A carried delayed record retains its old step origin when its start moves earlier.          | src/engine/history/tape/copy.ts:229 (carry)       |     – |     0 | medium   |
| D13 | Projecting a sleeping cue's wake writes to the live voice's initial controls.               | src/engine/history/tape/copy.ts:46 (copyAhead)    |     – |     0 | medium   |
| D14 | Read-ahead stages lose the live pose history used by from-current cues.                     | src/engine/history/tape/copy.ts:87 (mirror)       |     – |     0 | medium   |
| D15 | A dropped mix's announcement still adds a read-ahead sample                                 | src/engine/history/tape/ahead.ts:131 (nextEvent)  |     – |     0 | medium   |
| D16 | Read ahead loses the last sample time of a voice that has no patch step                     | src/engine/history/tape/copy.ts:232 (carry)       |     – |     0 | medium   |
| D17 | A frame whose only tape calls came late skips its resting sample from before those calls    | src/engine/history/tape/ahead.ts:49 (playAhead)   |     – |     0 | medium   |
| D18 | Read ahead skips known events when a patch keeps its state in its sampler                   | src/engine/history/tape/ahead.ts:88 (carries)     |     – |     0 | medium   |
| D19 | A nested projection on another transport consumes the outer replay's frame flags            | src/engine/history/tape/ahead.ts:39 (playAhead)   |     – |     0 | medium   |
| D20 | Projecting the current time reruns a sampler that already produced the frame                | src/engine/history/tape/copy.ts:237 (carry)       |     – |     0 | medium   |
| D21 | Read ahead records a frame ID instead of a time as the last sample time of an owner weight  | src/engine/history/tape/copy.ts:239 (carry)       |     – |     0 | medium   |
| D22 | Read ahead reuses the first recorded stagger after several drops instead of each drop's own | src/engine/history/tape/copy.ts:159 (Link.delay)  |     – |     0 | medium   |
| D23 | A late transport grid write changes how an earlier replay stage samples                     | src/engine/history/tape/ahead.ts:192 (restage)    |     1 |     3 | medium   |
| D24 | A subject drop changes a projection that was already created                                | src/engine/history/tape/copy.ts:272 (carry)       |     1 |     1 | medium   |
