# core.time.transport.transport: saturation

Repeated blind reviews of the area `core.time.transport.transport` (3 files, 973 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (9.0%). The next defect should cost about $0.26. `skulkr scour report core.time.transport.transport` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       22 |  22 |       22 |  22 |   0 |          – |      – |        – | $0.60 |    $0.03 |     4.9 |
|   2 | codex  |       16 |   2 |       24 |  11 |  13 |       26.3 |    2.3 |     8.8% | $0.44 |    $0.04 |     3.2 |
|   3 | codex  |       15 |   4 |       28 |  10 |  11 |       31.0 |    3.0 |     9.0% | $0.34 |    $0.05 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       28 |       31.0 |    3.0 |     9.0% |       – |
| all sources | Chao2     |         3 |       28 |        3.0 |    3.0 |     9.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                                         | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | A mark announced before the first sync never lands on an empty transport                 | src/engine/time/transport/transport.ts:780 (announce)         |     1 |     3 | medium   |
| D2  | A bare clock never retires its old announcements                                         | src/engine/time/transport/transport.ts:429 (Transport.syncAt) |     1 |     2 | medium   |
| D3  | A negative rate without a tape throws on sync after the setter accepts it                | src/engine/time/transport/transport.ts:737 (Transport.ramp)   |     1 |     3 | medium   |
| D4  | A repeated timestamp defers a queued rate past its promised sync                         | src/engine/time/transport/transport.ts:325 (Transport.unheld) |     1 |     2 | medium   |
| D5  | A transport inert check can put one mix to sleep while the transport keeps running       | src/engine/time/transport/transport.ts:254 (Transport.inert)  |     1 |     2 | medium   |
| D6  | Applying a queued rate can notify onWake while sync is still running                     | src/engine/time/transport/transport.ts:313 (Transport.sync)   |     1 |     2 | medium   |
| D7  | A dropped mix's announcement remains visible in live transport marks                     | src/engine/time/transport/transport.ts:199 (Transport.drop)   |     1 |     2 | medium   |
| D8  | A dropped sleeping mix still wakes in response to signal input                           | src/engine/time/transport/transport.ts:199 (Transport.drop)   |     1 |     3 | medium   |
| D9  | A sync leaves a member dropped during replay marked as syncing                           | src/engine/time/transport/transport.ts:306 (Transport.sync)   |     1 |     2 | medium   |
| D10 | A replay landing on the sync timestamp leaves an empty transport's clock behind          | src/engine/time/transport/transport.ts:388 (Transport.syncAt) |     1 |     2 | medium   |
| D11 | The first retained tape call loses its frame after pruning                               | src/engine/time/transport/stamps.ts:58 (Stamps.of)            |     1 |     2 | high     |
| D12 | Calls in consecutive sync frames overwrite each other's stamp at a repeated host time    | src/engine/time/transport/stamps.ts:53 (Stamps.mint)          |     1 |     3 | medium   |
| D13 | Tape pruning can discard a call at the next representable host timestamp                 | src/engine/time/transport/stamps.ts:8 (above)                 |     1 |     3 | low      |
| D14 | Waking can retime a motion call that a seek already took back                            | src/engine/time/transport/doze.ts:96 (wakeMotions)            |     1 |     3 | medium   |
| D15 | A same-timestamp sync leaves a sleeping cue pending                                      | src/engine/time/transport/transport.ts:395 (Transport.syncAt) |     1 |     3 | medium   |
| D16 | Dropping a mix leaves its future bookings active                                         | src/engine/time/transport/transport.ts:199 (Transport.drop)   |     1 |     2 | medium   |
| D17 | One booker dropping its mix skips the next member's bookers                              | src/engine/time/transport/transport.ts:437 (Transport.syncAt) |     1 |     1 | medium   |
| D18 | Repeated rebases keep an unbounded pace log under finite history                         | src/engine/time/transport/transport.ts:352 (Transport.syncAt) |     1 |     2 | medium   |
| D19 | A forward-driven sync does not count toward Mix.played                                   | src/engine/time/transport/transport.ts:339 (Transport.syncAt) |     1 |     2 | medium   |
| D20 | Reading ahead writes a subject's deferred fade into the live voice                       | src/engine/time/transport/doze.ts:61 (wakeVoice)              |     1 |     1 | medium   |
| D21 | Reverse playback keeps a negative rate when it lands exactly on the history boundary     | src/engine/time/transport/transport.ts:457 (Transport.driven) |     1 |     1 | low      |
| D22 | A rebase can reuse its previous tape timestamp                                           | src/engine/time/transport/transport.ts:351 (Transport.syncAt) |     1 |     1 | low      |
| D23 | A reverse drive predicts arrival at times below its history floor                        | src/engine/time/transport/transport.ts:718 (Transport.when)   |     2 |     1 | medium   |
| D24 | A resting member delays rate changes for a shared transport that is still playing        | src/engine/time/transport/transport.ts:737 (Transport.ramp)   |     2 |     1 | medium   |
| D25 | A fixed held step rounds away at large finite host timestamps.                           | src/engine/time/transport/stamps.ts:5 (HELD)                  |     3 |     1 | low      |
| D26 | A paused transport's tape keeps growing after its held frames expire.                    | src/engine/time/transport/transport.ts:412 (Transport.syncAt) |     3 |     1 | medium   |
| D27 | An older sleeping rate change can overwrite a rate change made by a sync callback.       | src/engine/time/transport/transport.ts:313 (Transport.sync)   |     3 |     1 | medium   |
| D28 | Waking an already sampled retarget can reverse its order relative to an explicit change. | src/engine/time/transport/doze.ts:96 (wakeMotions)            |     3 |     1 | medium   |
