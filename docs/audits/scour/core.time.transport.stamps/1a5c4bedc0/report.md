# core.time.transport.stamps: saturation

Repeated blind reviews of the area `core.time.transport.stamps` (4 files, 955 lines) at the frozen commit
`1a5c4bedc0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.37. `skulkr ledger report core.time.transport.stamps` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   5 |        7 |   7 |   0 |          – |      – |        – | $0.36 |    $0.05 |     3.1 |
|   2 | codex  |        6 |   1 |        9 |   5 |   4 |       10.6 |    1.6 |    14.8% | $0.37 |    $0.08 |     4.2 |
|   3 | codex  |        6 |   0 |        9 |   3 |   2 |       10.5 |    1.5 |     9.5% | $0.33 |    $0.12 |     2.8 |
|   4 | codex  |        5 |   1 |       10 |   4 |   1 |       12.3 |    2.3 |    14.3% | $0.34 |    $0.14 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        15 |       18 |       25.5 |    7.5 |    17.4% |       – |
| all sources | Chao2     |        15 |       18 |        4.0 |    7.5 |    17.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                    | where                                                  | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------|--------------------------------------------------------|------:|------:|----------|
| D1  | A canceled clock edit can still reanchor a voice at the next wake                         | src/engine/time/transport/doze.ts:74 (wakeVoice)       |     – |     0 | medium   |
| D2  | Replaying multiple rate writes from one sleep moves the voice to the wrong elapsed time.  | src/engine/time/transport/doze.ts:36 (doze)            |     – |     0 | medium   |
| D3  | A sleeping motion edit can replay in the opposite order from live playback                | src/engine/time/transport/doze.ts:109 (wakeMotions)    |     – |     0 | medium   |
| D4  | Waking a sleeping voice rewrites the pose of a frame already read.                        | src/engine/time/transport/doze.ts:81 (wakeVoice)       |     – |     0 | medium   |
| D5  | An unseen staggered subject can wait an extra stagger interval after a sleeping retarget  | src/engine/time/transport/doze.ts:107 (wakeMotions)    |     – |     0 | medium   |
| D6  | A sleeping child clock write takes effect too early when its owner rewinds                | src/engine/time/transport/doze.ts:67 (wakeVoice)       |     – |     0 | medium   |
| D7  | Waking can retime a motion call that a seek already took back                             | src/engine/time/transport/doze.ts:96 (wakeMotions)     |     – |     0 | medium   |
| D8  | Reading ahead writes a subject's deferred fade into the live voice                        | src/engine/time/transport/doze.ts:61 (wakeVoice)       |     – |     0 | medium   |
| D9  | Waking an already sampled retarget can reverse its order relative to an explicit change.  | src/engine/time/transport/doze.ts:96 (wakeMotions)     |     – |     0 | medium   |
| D10 | Closing a ticker during wake registration leaves a listener attached                      | src/engine/time/transport/ticker.ts:230 (ticker.add)   |     – |     0 | low      |
| D11 | A fresh ticker calls after on a hold-only frame                                           | src/engine/time/transport/ticker.ts:111 (ticker)       |     – |     0 | low      |
| D12 | An exception while checking inert stops all ticker frames                                 | src/engine/time/transport/ticker.ts:198 (ticker.frame) |     – |     0 | medium   |
| D13 | A gridded ticker can draw before the grid crossing                                        | src/engine/time/transport/ticker.ts:153 (ticker.frame) |     – |     0 | medium   |
| D14 | A backward clock reset can strand a gridded ticker at the old boundary                    | src/engine/time/transport/ticker.ts:153 (ticker.frame) |     – |     0 | medium   |
| D15 | A mix removed during a later scheduling callback can keep the ticker running              | src/engine/time/transport/ticker.ts:206 (frame)        |     – |     0 | low      |
| D16 | The first retained tape call loses its frame after pruning                                | src/engine/time/transport/stamps.ts:58 (Stamps.of)     |     – |     0 | high     |
| D17 | Calls in consecutive sync frames overwrite each other's stamp at a repeated host time     | src/engine/time/transport/stamps.ts:53 (Stamps.mint)   |     – |     0 | medium   |
| D18 | Tape pruning can discard a call at the next representable host timestamp                  | src/engine/time/transport/stamps.ts:8 (above)          |     – |     0 | low      |
| D19 | A fixed held step rounds away at large finite host timestamps.                            | src/engine/time/transport/stamps.ts:5 (HELD)           |     – |     0 | low      |
| D20 | A late call overwrites the replay phase of earlier calls in the same frame.               | src/engine/time/transport/stamps.ts:89 (Stamps.mint)   |     – |     0 | medium   |
| D21 | A held jump that crosses a host-time power of two replays from the wrong origin.          | src/engine/time/transport/stamps.ts:12 (held)          |     – |     0 | low      |
| D22 | A new branch overwrites the first call's frame metadata on a saved branch.                | src/engine/time/transport/stamps.ts:95 (Stamps.put)    |     – |     0 | medium   |
| D23 | Pruning can give the surviving branch a discarded branch's stamp.                         | src/engine/time/transport/stamps.ts:110 (Stamps.prune) |     – |     0 | medium   |
| D24 | Stamp metadata persists after the bounded tape evicts the corresponding entries.          | src/engine/time/transport/stamps.ts:66 (Stamps.made)   |     – |     0 | medium   |
| D25 | A recorded jump can replay one frame after its source timestamp                           | src/engine/time/transport/stamps.ts:43 (jumpFrom)      |     – |     0 | low      |
| D26 | Pruning a branch's predecessor erases the stamp of a branch the tape still holds          | src/engine/time/transport/stamps.ts:120 (Stamps.prune) |     – |     0 | medium   |
| D27 | Pruning a tape prefix erases the replay timing a surviving alternate branch still needs   | src/engine/time/transport/stamps.ts:119 (Stamps.prune) |     – |     0 | medium   |
| D28 | The stamp map can grow without bound even when the tape is bounded                        | src/engine/time/transport/stamps.ts:71 (Stamps)        |     – |     0 | medium   |
| D29 | A branch cut at a repeated host timestamp keeps a mix that joined on the discarded future | src/engine/time/transport/joined.ts:40 (joinedHere)    |     1 |     4 | medium   |
| D30 | A discarded future can leave stamp metadata growing on a tape without eviction notices    | src/engine/time/transport/stamps.ts:168 (Stamps.prune) |     1 |     4 | medium   |
| D31 | Choosing a saved branch cannot restore a mix detached when that branch was replaced       | src/engine/time/transport/joined.ts:67 (dropReplaced)  |     2 |     2 | medium   |
| D32 | Separate branches can overwrite each other's call stamps on a tape without entry IDs      | src/engine/time/transport/stamps.ts:129 (Stamps.put)   |     – |     0 | medium   |
| D33 | Waking a fade overwrites the pending fade saved in history                                | src/engine/time/transport/doze.ts:83 (wakeVoice)       |     – |     0 | medium   |
| D34 | Forking a sleeping fade rewrites its wake on the saved branch                             | src/engine/time/transport/doze.ts:50 (cutWakes)        |     1 |     3 | medium   |
| D35 | A replayed fade can wake on its call frame while the mix clock is paused                  | src/engine/time/transport/doze.ts:133 (wakeVoice)      |     1 |     1 | medium   |
| D36 | The frame cap can suppress the first sync after the clock goes backward                   | src/engine/time/transport/ticker.ts:184 (frame)        |     1 |     4 | medium   |
| D37 | A mix that removes itself during its last sync can lose that frame's after callback       | src/engine/time/transport/ticker.ts:208 (frame)        |     1 |     1 | medium   |
| D38 | Closing a ticker can invoke a wake unsubscribe twice                                      | src/engine/time/transport/ticker.ts:273 (ticker)       |     1 |     3 | low      |
| D39 | Replaying a sleeping motion can wake it in an earlier frame with the same sampled time    | src/engine/time/transport/doze.ts:259 (wakeMotions)    |     2 |     1 | medium   |
| D40 | A ticker can call a mix's next after its inert getter closes the ticker                   | src/engine/time/transport/ticker.ts:26 (dueOf)         |     4 |     1 | low      |
