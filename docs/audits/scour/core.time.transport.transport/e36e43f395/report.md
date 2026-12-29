# core.time.transport.transport: saturation

Repeated blind reviews of the area `core.time.transport.transport` (1 file, 973 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D63 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.42. `skulkr ledger report core.time.transport.transport` rewrites this file from the ledger.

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
|   8 | codex  |        7 |   7 |       52 |  25 |  15 |       70.2 |   18.2 |    22.9% | $0.47 |    $0.08 |     3.1 |
|   9 | codex  |        4 |   2 |       54 |  25 |  17 |       70.3 |   16.3 |    22.0% | $0.38 |    $0.08 |     2.3 |
|  10 | codex  |        6 |   3 |       57 |  26 |  18 |       73.9 |   16.9 |    21.9% | $0.41 |    $0.09 |     2.8 |
|  11 | codex  |        5 |   2 |       59 |  25 |  21 |       72.5 |   13.5 |    19.8% | $0.45 |    $0.09 |     2.9 |
|  12 | codex  |        4 |   1 |       60 |  26 |  18 |       77.2 |   17.2 |    20.6% | $0.57 |    $0.10 |     3.5 |
|  13 | codex  |        6 |   1 |       61 |  25 |  18 |       77.0 |   16.0 |    18.9% | $0.47 |    $0.11 |     3.1 |
|  14 | codex  |        7 |   1 |       62 |  24 |  19 |       76.1 |   14.1 |    17.1% | $0.54 |    $0.11 |     3.6 |
|  15 | codex  |        4 |   4 |       66 |  28 |  19 |       85.3 |   19.3 |    19.8% | $0.45 |    $0.11 |     3.2 |
|  16 | codex  |        4 |   3 |       69 |  30 |  20 |       90.1 |   21.1 |    20.7% | $0.61 |    $0.12 |     3.9 |
|  17 | codex  |        3 |   0 |       69 |  28 |  21 |       86.6 |   17.6 |    18.8% | $0.58 |    $0.13 |     4.2 |
|  18 | codex  |        5 |   1 |       70 |  27 |  22 |       85.6 |   15.6 |    17.5% | $0.53 |    $0.13 |     3.4 |
|  19 | codex  |        3 |   2 |       72 |  29 |  22 |       90.1 |   18.1 |    18.6% | $0.37 |    $0.13 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       10 |       13.3 |    3.3 |    20.2% |       – |
| all sources | Chao2     |        19 |       72 |       19.0 |   18.1 |    18.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                         | where                                                            | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------|------:|------:|----------|
| D1  | A mark announced before the first sync never lands on an empty transport                                                       | src/engine/time/transport/transport.ts:780 (announce)            |     1 |     3 | medium   |
| D2  | A bare clock never retires its old announcements                                                                               | src/engine/time/transport/transport.ts:429 (Transport.syncAt)    |     1 |     2 | medium   |
| D3  | A negative rate without a tape throws on sync after the setter accepts it                                                      | src/engine/time/transport/transport.ts:737 (Transport.ramp)      |     1 |     3 | medium   |
| D4  | A repeated timestamp defers a queued rate past its promised sync                                                               | src/engine/time/transport/transport.ts:325 (Transport.unheld)    |     1 |     2 | medium   |
| D5  | A transport inert check can put one mix to sleep while the transport keeps running                                             | src/engine/time/transport/transport.ts:254 (Transport.inert)     |     1 |     2 | medium   |
| D6  | Applying a queued rate can notify onWake while sync is still running                                                           | src/engine/time/transport/transport.ts:313 (Transport.sync)      |     1 |     2 | medium   |
| D7  | A dropped mix's announcement remains visible in live transport marks                                                           | src/engine/time/transport/transport.ts:199 (Transport.drop)      |     1 |     2 | medium   |
| D8  | A dropped sleeping mix still wakes in response to signal input                                                                 | src/engine/time/transport/transport.ts:199 (Transport.drop)      |     1 |     3 | medium   |
| D9  | A sync leaves a member dropped during replay marked as syncing                                                                 | src/engine/time/transport/transport.ts:306 (Transport.sync)      |     1 |     2 | medium   |
| D10 | A replay landing on the sync timestamp leaves an empty transport's clock behind                                                | src/engine/time/transport/transport.ts:388 (Transport.syncAt)    |     1 |     2 | medium   |
| D11 | The first retained tape call loses its frame after pruning                                                                     | src/engine/time/transport/stamps.ts:58 (Stamps.of)               |     1 |     2 | high     |
| D12 | Calls in consecutive sync frames overwrite each other's stamp at a repeated host time                                          | src/engine/time/transport/stamps.ts:53 (Stamps.mint)             |     1 |     3 | medium   |
| D13 | Tape pruning can discard a call at the next representable host timestamp                                                       | src/engine/time/transport/stamps.ts:8 (above)                    |     1 |     3 | low      |
| D14 | Waking can retime a motion call that a seek already took back                                                                  | src/engine/time/transport/doze.ts:96 (wakeMotions)               |     1 |     3 | medium   |
| D15 | A same-timestamp sync leaves a sleeping cue pending                                                                            | src/engine/time/transport/transport.ts:395 (Transport.syncAt)    |     1 |     3 | medium   |
| D16 | Dropping a mix leaves its future bookings active                                                                               | src/engine/time/transport/transport.ts:199 (Transport.drop)      |     1 |     2 | medium   |
| D17 | One booker dropping its mix skips the next member's bookers                                                                    | src/engine/time/transport/transport.ts:437 (Transport.syncAt)    |     1 |     1 | medium   |
| D18 | Repeated rebases keep an unbounded pace log under finite history                                                               | src/engine/time/transport/transport.ts:352 (Transport.syncAt)    |     1 |     2 | medium   |
| D19 | A forward-driven sync does not count toward Mix.played                                                                         | src/engine/time/transport/transport.ts:339 (Transport.syncAt)    |     1 |     2 | medium   |
| D20 | Reading ahead writes a subject's deferred fade into the live voice                                                             | src/engine/time/transport/doze.ts:61 (wakeVoice)                 |     1 |     1 | medium   |
| D21 | Reverse playback keeps a negative rate when it lands exactly on the history boundary                                           | src/engine/time/transport/transport.ts:457 (Transport.driven)    |     1 |     1 | low      |
| D22 | A rebase can reuse its previous tape timestamp                                                                                 | src/engine/time/transport/transport.ts:351 (Transport.syncAt)    |     1 |     1 | low      |
| D23 | A reverse drive predicts arrival at times below its history floor                                                              | src/engine/time/transport/transport.ts:718 (Transport.when)      |     2 |     1 | medium   |
| D24 | A resting member delays rate changes for a shared transport that is still playing                                              | src/engine/time/transport/transport.ts:737 (Transport.ramp)      |     2 |     1 | medium   |
| D25 | A fixed held step rounds away at large finite host timestamps.                                                                 | src/engine/time/transport/stamps.ts:5 (HELD)                     |     3 |     1 | low      |
| D26 | A paused transport's tape keeps growing after its held frames expire.                                                          | src/engine/time/transport/transport.ts:412 (Transport.syncAt)    |     3 |     1 | medium   |
| D27 | An older sleeping rate change can overwrite a rate change made by a sync callback.                                             | src/engine/time/transport/transport.ts:313 (Transport.sync)      |     3 |     1 | medium   |
| D28 | Waking an already sampled retarget can reverse its order relative to an explicit change.                                       | src/engine/time/transport/doze.ts:96 (wakeMotions)               |     3 |     1 | medium   |
| D29 | If one booking callback drops its mix, the same mix's other bookers still run and take work                                    | src/engine/time/transport/transport.ts:342 (Transport.book)      |     4 |     4 | medium   |
| D30 | Pruning a tape prefix erases the replay timing a surviving alternate branch still needs                                        | src/engine/time/transport/stamps.ts:119 (Stamps.prune)           |     4 |     2 | medium   |
| D31 | Seeking back to the frame where a mix was dropped leaves the mix detached                                                      | src/engine/time/transport/transport.ts:202 (Transport.undrop)    |     4 |     4 | medium   |
| D32 | A paused transport keeps dropped mixes after their history frames expire                                                       | src/engine/time/transport/transport.ts:458 (Transport.syncAt)    |     4 |     3 | medium   |
| D33 | The stamp map can grow without bound even when the tape is bounded                                                             | src/engine/time/transport/stamps.ts:71 (Stamps)                  |     4 |     3 | medium   |
| D34 | A drop that is replayed freezes the mix at the outer sync's host timestamp                                                     | src/engine/time/transport/transport.ts:187 (Transport.drop)      |     4 |     1 | medium   |
| D35 | A mix loses the playback time leading up to its replayed drop                                                                  | src/engine/time/transport/transport.ts:327 (Transport.played)    |     4 |     1 | low      |
| D36 | A bare clock running in reverse returns the wrong host timestamp for a mix time it can reach                                   | src/engine/time/transport/transport.ts:677 (Transport.when)      |     4 |     3 | medium   |
| D37 | A mix that joins a bare clock running in reverse gets reverse playback without history                                         | src/engine/time/transport/transport.ts:171 (Transport.join)      |     4 |     1 | medium   |
| D38 | Dropping the last resting mix leaves the ticker asleep while the clock keeps running                                           | src/engine/time/transport/transport.ts:179 (Transport.drop)      |     5 |     2 | medium   |
| D39 | A canceled clock edit can still reanchor a voice at the next wake                                                              | src/engine/time/transport/doze.ts:74 (wakeVoice)                 |     5 |     1 | medium   |
| D40 | A pending sleeping rate can override a newer rate set on a reverse drive                                                       | src/engine/time/transport/transport.ts:728 (Transport.setRamp)   |     5 |     1 | medium   |
| D41 | A booking cancellation can seek back before the drop has been recorded                                                         | src/engine/time/transport/transport.ts:190 (Transport.drop)      |     5 |     1 | medium   |
| D42 | A sync at a repeated host timestamp skips the calls recorded in that frame                                                     | src/engine/time/transport/transport.ts:408 (syncAt)              |     6 |     2 | medium   |
| D43 | When a wake listener drops its own mix, the next mix's wake listener is skipped                                                | src/engine/time/transport/transport.ts:294 (unhush)              |     6 |     2 | medium   |
| D44 | A reverse drive can put its ticker to sleep before it moves                                                                    | src/engine/time/transport/transport.ts:240 (Transport.inert)     |     7 |     1 | medium   |
| D45 | A drop can wake the detached mix through a booking cancellation callback                                                       | src/engine/time/transport/transport.ts:190 (Transport.drop)      |     7 |     1 | medium   |
| D46 | A deferred rate change skips the next sleeping mix when a wake listener drops its own mix                                      | src/engine/time/transport/transport.ts:1142 (setRamp)            |     8 |     4 | medium   |
| D47 | A failed rebased sync leaves the previous frame using the new host offset                                                      | src/engine/time/transport/transport.ts:526 (cutShort)            |     8 |     4 | medium   |
| D48 | Announcing a score mark leaves a sleeping transport's booker asleep                                                            | src/engine/time/transport/transport.ts:370 (announce)            |     8 |     3 | medium   |
| D49 | A rate set before startup runs from the timestamp of a failed first sync                                                       | src/engine/time/transport/transport.ts:668 (syncAt)              |     8 |     2 | medium   |
| D50 | A seek made by a reverse-playback listener is counted as played time                                                           | src/engine/time/transport/transport.ts:501 (syncChecked)         |     8 |     2 | medium   |
| D51 | A paused transport with no mixes sleeps while a recorded call still needs a frame                                              | src/engine/time/transport/transport.ts:392 (inert)               |     8 |     5 | medium   |
| D52 | A read callback can add a mix to the transport being read                                                                      | src/engine/time/transport/transport.ts:275 (join)                |     8 |     1 | medium   |
| D53 | Clock queries run ahead during a partially replayed rebase gap                                                                 | src/engine/time/transport/transport.ts:1009 (time)               |     9 |     3 | medium   |
| D54 | Rebasing during a partially replayed pause spends the recorded pause                                                           | src/engine/time/transport/transport.ts:646 (syncAt)              |     9 |     1 | medium   |
| D55 | A failed first sync establishes a phantom history frame and birth time                                                         | src/engine/time/transport/transport.ts:530 (Transport.cutShort)  |    10 |     3 | medium   |
| D56 | Paused history retains dropped mixes from expired frames indefinitely                                                          | src/engine/time/transport/transport.ts:766 (Transport.syncAt)    |    10 |     1 | medium   |
| D57 | A grouped negative rate runs history backward without restoring it                                                             | src/engine/time/transport/transport.ts:1128 (Transport.setRamp)  |    10 |     3 | high     |
| D58 | Repeated pause writes grow the pace log without bound after the paused frames expire                                           | src/engine/time/transport/transport.ts:769 (syncAt)              |    11 |     2 | medium   |
| D59 | A rebased frame can reuse the previous frame's owner weight                                                                    | src/engine/time/transport/transport.ts:774 (syncAt)              |    11 |     1 | medium   |
| D60 | A reverse sync fires onWake on a dropped mix it restores, while the sync is still running                                      | src/engine/time/transport/transport.ts:351 (undrop)              |    12 |     1 | medium   |
| D61 | A recorded jump cannot wake playback from an earlier paused frame                                                              | src/engine/time/transport/transport.ts:869 (Transport.replaysAt) |    13 |     2 | medium   |
| D62 | A grouped rebase on a drive makes a later ordinary rebase enter the tape                                                       | src/engine/time/transport/transport.ts:635 (syncAt)              |    14 |     1 | low      |
| D63 | A booking cancellation that seeks forward while a mix is being dropped leaves that mix's later bookers armed                   | src/engine/time/transport/transport.ts:756 (unbook)              |    15 |     5 | medium   |
| D64 | Replaying a recorded jump adds the skipped interval to played time                                                             | src/engine/time/transport/transport.ts:658 (syncChecked)         |    15 |     1 | medium   |
| D65 | Sync accrues played time for a mix from before it joined the transport                                                         | src/engine/time/transport/transport.ts:706 (played)              |    15 |     2 | medium   |
| D66 | A nested sync from a booker clears the outer sync's wake suppression, so onWake can fire while the outer sync is still running | src/engine/time/transport/transport.ts:667 (syncChecked)         |    15 |     2 | medium   |
| D67 | Reverse playback shifts past clock queries onto the wrong host timeline                                                        | src/engine/time/transport/transport.ts:1260 (time, when)         |    16 |     2 | medium   |
| D68 | Shrinking in-memory history leaves old announced marks visible                                                                 | src/engine/time/transport/transport.ts:1207 (historyMs setter)   |    16 |     1 | low      |
| D69 | A paging error after a drive lands counts the same playback twice                                                              | src/engine/time/transport/transport.ts:682 (cutShort)            |    16 |     3 | medium   |
| D70 | Shortening history while the transport is parked leaves member mixes' history resident instead of releasing it                 | src/engine/time/transport/transport.ts:1218 (historyMs setter)   |    18 |     1 | low      |
| D71 | A sync inside a booker's take lets the older booking batch resume against a stale clock                                        | src/engine/time/transport/transport.ts:568 (validateSync)        |    19 |     1 | medium   |
| D72 | A transport paused from its first frame retains expired tape entries indefinitely                                              | src/engine/time/transport/transport.ts:1165 (shedHistory)        |    19 |     1 | medium   |
