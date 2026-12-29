# core.voice.stagger.ledger: saturation

Repeated blind reviews of the area `core.voice.stagger.ledger` (4 files, 846 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.40. `skulkr ledger report core.voice.stagger.ledger` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.48 |    $0.08 |     3.7 |
|   2 | codex  |        2 |   0 |        6 |   4 |   2 |        8.0 |    2.0 |    25.0% | $0.32 |    $0.13 |     2.2 |
|   3 | codex  |        3 |   1 |        7 |   4 |   2 |        9.7 |    2.7 |    24.2% | $0.36 |    $0.16 |     3.2 |
|   4 | codex  |        4 |   1 |        8 |   4 |   2 |       11.0 |    3.0 |    20.0% | $0.44 |    $0.20 |     3.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        16 |       30 |       40.2 |   10.2 |    22.6% |       – |
| all sources | Chao2     |        16 |       30 |        4.0 |   10.2 |    22.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                    | where                                                     | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------|-----------------------------------------------------------|------:|------:|----------|
| D1  | Reviving an unnamed motion subject without history can use two different staggers                         | src/engine/voice/stagger/delay.ts:50 (delayAhead)         |     – |     0 | medium   |
| D2  | A held revive delay can expire before the subject's first probe                                           | src/engine/voice/stagger/staggers.ts:184 (shed)           |     – |     0 | medium   |
| D3  | Replay treats NaN stagger answers as subject departures                                                   | src/engine/voice/stagger/staggers.ts:22 (isLeaving)       |     – |     0 | low      |
| D4  | Expired stagger answers retain dropped objects until another journal write                                | src/engine/voice/stagger/staggers.ts:176 (push)           |     – |     0 | medium   |
| D5  | Dropping an unprobed revived subject leaves its reserved delay behind                                     | src/engine/voice/stagger/staggers.ts:101 (leave)          |     – |     0 | medium   |
| D6  | Read ahead misses a new stagger after dropping a long-lived subject                                       | src/engine/voice/stagger/staggers.ts:115 (leave)          |     – |     0 | medium   |
| D7  | A new tape branch can consume a discarded branch's stagger answers                                        | src/engine/voice/stagger/staggers.ts:103 (leave)          |     – |     0 | medium   |
| D8  | Seeking backward past a stagger reservation leaves the future reservation in place.                       | src/engine/voice/stagger/staggers.ts:126 (Staggers.back)  |     – |     0 | medium   |
| D9  | A replayed revival can consume the next drop and skip its own delay.                                      | src/engine/voice/stagger/staggers.ts:103 (Staggers.leave) |     – |     0 | medium   |
| D10 | Stagger history grows without bound while the mix clock is paused.                                        | src/engine/voice/stagger/staggers.ts:187 (Staggers.shed)  |     – |     0 | medium   |
| D11 | Disabling history causes read-ahead to discard a held stagger answer.                                     | src/engine/voice/stagger/delay.ts:39 (delayAhead)         |     – |     0 | medium   |
| D12 | A stagger reservation made before the first sync prevents all subsequent stagger history eviction.        | src/engine/voice/stagger/staggers.ts:184 (Staggers.shed)  |     – |     0 | medium   |
| D13 | Seeking back discards a revival's reserved stagger delay, so the replayed revival cannot reuse it         | src/engine/voice/stagger/staggers.ts:217 (back)           |     – |     0 | medium   |
| D14 | Stagger history keeps trace-only subjects past the history window instead of pruning them                 | src/engine/voice/stagger/staggers.ts:277 (Staggers.prune) |     – |     0 | medium   |
| D15 | Replaying the same meeting repeatedly leaves spent journal entries that prune never removes               | src/engine/voice/stagger/staggers.ts:283 (Staggers.prune) |     – |     0 | medium   |
| D16 | History-free traces keep every trace-only primitive subject on the live voice                             | src/engine/voice/stagger/delay.ts:107 (delayAhead)        |     – |     0 | medium   |
| D17 | An unprobed motion revival leaves its delay journal pinned after the voice expires                        | src/engine/voice/stagger/staggers.ts:485 (Staggers.prune) |     – |     0 | medium   |
| D18 | A revival can stamp a retarget against a stagger delay that its subject never uses                        | src/engine/voice/stagger/delay.ts:93 (delayAhead)         |     – |     0 | medium   |
| D19 | Timing can report a different stagger from the one recorded by a meeting made inside the stagger callback | src/engine/voice/stagger/delay.ts:93 (delayAhead)         |     – |     0 | medium   |
| D20 | Switching stagger branches repeatedly at a fixed frame grows the stagger journal                          | src/engine/voice/stagger/staggers.ts:343 (Staggers.fork)  |     – |     0 | medium   |
| D21 | Saving a branch can move its first stagger answer behind a later drop                                     | src/engine/voice/stagger/staggers.ts:343 (fork)           |     – |     0 | medium   |
| D22 | Stagger answers expire before the store-backed history that needs them                                    | src/engine/voice/stagger/ledger.ts:8 (pruneStaggers)      |     – |     0 | medium   |
| D23 | A failed forward seek can turn a trace reservation into a lasting stagger answer                          | src/engine/voice/stagger/staggers.ts:455 (save)           |     1 |     4 | medium   |
| D24 | Replaying a drop can spend a first stagger answer that belongs to a later paused frame                    | src/engine/voice/stagger/staggers.ts:331 (leave)          |     1 |     1 | medium   |
| D25 | A coarse sample grid can expire stagger history from the current frame                                    | src/engine/voice/stagger/staggers.ts:556 (prune)          |     1 |     1 | medium   |
| D26 | A finished voice without history can retain all its unspent timing reservations                           | src/engine/voice/stagger/delay.ts:137 (delayAhead)        |     1 |     1 | low      |
| D27 | A nested timing read can reserve one stagger while the outer read returns another                         | src/engine/voice/stagger/delay.ts:114 (delayAhead)        |     1 |     2 | medium   |
| D28 | Stagger history grows while a paused mix evicts frames from inside its history window                     | src/engine/voice/stagger/staggers.ts:550 (prune)          |     1 |     3 | medium   |
| D29 | A projection of the current paused frame can use the stagger delay from a later stay                      | src/engine/voice/stagger/staggers.ts:259 (Staggers.next)  |     3 |     2 | medium   |
| D30 | Shortening history leaves expired stagger reservations available until another frame                      | src/engine/voice/stagger/delay.ts:52 (staggerKept)        |     4 |     1 | medium   |
