# core.time.transport.transport: saturation

Repeated blind reviews of the area `core.time.transport.transport` (3 files, 973 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (16.4%). The next defect should cost about $0.19. `skulkr scour report core.time.transport.transport` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       22 |  22 |       22 |  22 |   0 |          – |      – |        – | $0.60 |    $0.03 |     4.9 |
|   2 | codex  |       16 |   2 |       24 |  11 |  13 |       26.3 |    2.3 |     8.8% | $0.44 |    $0.04 |     3.2 |
|   3 | codex  |       15 |   4 |       28 |  10 |  11 |       31.0 |    3.0 |     9.0% | $0.34 |    $0.05 |     2.9 |
|   4 | codex  |        9 |   9 |       37 |  19 |  11 |       49.3 |   12.3 |    22.1% | $0.60 |    $0.05 |     3.8 |
|   5 | codex  |        8 |   4 |       41 |  19 |  15 |       50.6 |    9.6 |    19.5% | $0.54 |    $0.06 |     3.0 |
|   6 | codex  |        6 |   2 |       43 |  20 |  13 |       55.8 |   12.8 |    20.9% | $0.55 |    $0.07 |     2.6 |
|   7 | codex  |       10 |   2 |       45 |  18 |  15 |       54.3 |    9.3 |    16.4% | $0.66 |    $0.08 |     4.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |       17 |       23.0 |    6.0 |    18.2% |       – |
| all sources | Chao2     |         7 |       45 |        7.0 |    9.3 |    16.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                                          | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|----------------------------------------------------------------|------:|------:|----------|
| D1  | A mark announced before the first sync never lands on an empty transport                     | src/engine/time/transport/transport.ts:780 (announce)          |     1 |     3 | medium   |
| D2  | A bare clock never retires its old announcements                                             | src/engine/time/transport/transport.ts:429 (Transport.syncAt)  |     1 |     2 | medium   |
| D3  | A negative rate without a tape throws on sync after the setter accepts it                    | src/engine/time/transport/transport.ts:737 (Transport.ramp)    |     1 |     3 | medium   |
| D4  | A repeated timestamp defers a queued rate past its promised sync                             | src/engine/time/transport/transport.ts:325 (Transport.unheld)  |     1 |     2 | medium   |
| D5  | A transport inert check can put one mix to sleep while the transport keeps running           | src/engine/time/transport/transport.ts:254 (Transport.inert)   |     1 |     2 | medium   |
| D6  | Applying a queued rate can notify onWake while sync is still running                         | src/engine/time/transport/transport.ts:313 (Transport.sync)    |     1 |     2 | medium   |
| D7  | A dropped mix's announcement remains visible in live transport marks                         | src/engine/time/transport/transport.ts:199 (Transport.drop)    |     1 |     2 | medium   |
| D8  | A dropped sleeping mix still wakes in response to signal input                               | src/engine/time/transport/transport.ts:199 (Transport.drop)    |     1 |     3 | medium   |
| D9  | A sync leaves a member dropped during replay marked as syncing                               | src/engine/time/transport/transport.ts:306 (Transport.sync)    |     1 |     2 | medium   |
| D10 | A replay landing on the sync timestamp leaves an empty transport's clock behind              | src/engine/time/transport/transport.ts:388 (Transport.syncAt)  |     1 |     2 | medium   |
| D11 | The first retained tape call loses its frame after pruning                                   | src/engine/time/transport/stamps.ts:58 (Stamps.of)             |     1 |     2 | high     |
| D12 | Calls in consecutive sync frames overwrite each other's stamp at a repeated host time        | src/engine/time/transport/stamps.ts:53 (Stamps.mint)           |     1 |     3 | medium   |
| D13 | Tape pruning can discard a call at the next representable host timestamp                     | src/engine/time/transport/stamps.ts:8 (above)                  |     1 |     3 | low      |
| D14 | Waking can retime a motion call that a seek already took back                                | src/engine/time/transport/doze.ts:96 (wakeMotions)             |     1 |     3 | medium   |
| D15 | A same-timestamp sync leaves a sleeping cue pending                                          | src/engine/time/transport/transport.ts:395 (Transport.syncAt)  |     1 |     3 | medium   |
| D16 | Dropping a mix leaves its future bookings active                                             | src/engine/time/transport/transport.ts:199 (Transport.drop)    |     1 |     2 | medium   |
| D17 | One booker dropping its mix skips the next member's bookers                                  | src/engine/time/transport/transport.ts:437 (Transport.syncAt)  |     1 |     1 | medium   |
| D18 | Repeated rebases keep an unbounded pace log under finite history                             | src/engine/time/transport/transport.ts:352 (Transport.syncAt)  |     1 |     2 | medium   |
| D19 | A forward-driven sync does not count toward Mix.played                                       | src/engine/time/transport/transport.ts:339 (Transport.syncAt)  |     1 |     2 | medium   |
| D20 | Reading ahead writes a subject's deferred fade into the live voice                           | src/engine/time/transport/doze.ts:61 (wakeVoice)               |     1 |     1 | medium   |
| D21 | Reverse playback keeps a negative rate when it lands exactly on the history boundary         | src/engine/time/transport/transport.ts:457 (Transport.driven)  |     1 |     1 | low      |
| D22 | A rebase can reuse its previous tape timestamp                                               | src/engine/time/transport/transport.ts:351 (Transport.syncAt)  |     1 |     1 | low      |
| D23 | A reverse drive predicts arrival at times below its history floor                            | src/engine/time/transport/transport.ts:718 (Transport.when)    |     2 |     1 | medium   |
| D24 | A resting member delays rate changes for a shared transport that is still playing            | src/engine/time/transport/transport.ts:737 (Transport.ramp)    |     2 |     1 | medium   |
| D25 | A fixed held step rounds away at large finite host timestamps.                               | src/engine/time/transport/stamps.ts:5 (HELD)                   |     3 |     1 | low      |
| D26 | A paused transport's tape keeps growing after its held frames expire.                        | src/engine/time/transport/transport.ts:412 (Transport.syncAt)  |     3 |     1 | medium   |
| D27 | An older sleeping rate change can overwrite a rate change made by a sync callback.           | src/engine/time/transport/transport.ts:313 (Transport.sync)    |     3 |     1 | medium   |
| D28 | Waking an already sampled retarget can reverse its order relative to an explicit change.     | src/engine/time/transport/doze.ts:96 (wakeMotions)             |     3 |     1 | medium   |
| D29 | If one booking callback drops its mix, the same mix's other bookers still run and take work  | src/engine/time/transport/transport.ts:342 (Transport.book)    |     4 |     4 | medium   |
| D30 | Pruning a tape prefix erases the replay timing a surviving alternate branch still needs      | src/engine/time/transport/stamps.ts:119 (Stamps.prune)         |     4 |     2 | medium   |
| D31 | Seeking back to the frame where a mix was dropped leaves the mix detached                    | src/engine/time/transport/transport.ts:202 (Transport.undrop)  |     4 |     4 | medium   |
| D32 | A paused transport keeps dropped mixes after their history frames expire                     | src/engine/time/transport/transport.ts:458 (Transport.syncAt)  |     4 |     3 | medium   |
| D33 | The stamp map can grow without bound even when the tape is bounded                           | src/engine/time/transport/stamps.ts:71 (Stamps)                |     4 |     3 | medium   |
| D34 | A drop that is replayed freezes the mix at the outer sync's host timestamp                   | src/engine/time/transport/transport.ts:187 (Transport.drop)    |     4 |     1 | medium   |
| D35 | A mix loses the playback time leading up to its replayed drop                                | src/engine/time/transport/transport.ts:327 (Transport.played)  |     4 |     1 | low      |
| D36 | A bare clock running in reverse returns the wrong host timestamp for a mix time it can reach | src/engine/time/transport/transport.ts:677 (Transport.when)    |     4 |     3 | medium   |
| D37 | A mix that joins a bare clock running in reverse gets reverse playback without history       | src/engine/time/transport/transport.ts:171 (Transport.join)    |     4 |     1 | medium   |
| D38 | Dropping the last resting mix leaves the ticker asleep while the clock keeps running         | src/engine/time/transport/transport.ts:179 (Transport.drop)    |     5 |     2 | medium   |
| D39 | A canceled clock edit can still reanchor a voice at the next wake                            | src/engine/time/transport/doze.ts:74 (wakeVoice)               |     5 |     1 | medium   |
| D40 | A pending sleeping rate can override a newer rate set on a reverse drive                     | src/engine/time/transport/transport.ts:728 (Transport.setRamp) |     5 |     1 | medium   |
| D41 | A booking cancellation can seek back before the drop has been recorded                       | src/engine/time/transport/transport.ts:190 (Transport.drop)    |     5 |     1 | medium   |
| D42 | A sync at a repeated host timestamp skips the calls recorded in that frame                   | src/engine/time/transport/transport.ts:408 (syncAt)            |     6 |     2 | medium   |
| D43 | When a wake listener drops its own mix, the next mix's wake listener is skipped              | src/engine/time/transport/transport.ts:294 (unhush)            |     6 |     2 | medium   |
| D44 | A reverse drive can put its ticker to sleep before it moves                                  | src/engine/time/transport/transport.ts:240 (Transport.inert)   |     7 |     1 | medium   |
| D45 | A drop can wake the detached mix through a booking cancellation callback                     | src/engine/time/transport/transport.ts:190 (Transport.drop)    |     7 |     1 | medium   |
