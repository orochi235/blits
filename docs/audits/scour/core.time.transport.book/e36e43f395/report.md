# core.time.transport.book: saturation

Repeated blind reviews of the area `core.time.transport.book` (3 files, 738 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.15. `skulkr scour report core.time.transport.book` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       15 |  15 |       15 |  15 |   0 |          – |      – |        – | $0.26 |    $0.02 |     2.4 |
|   2 | codex  |       15 |   5 |       20 |  10 |  10 |       22.5 |    2.5 |    11.1% | $0.23 |    $0.02 |     2.0 |
|   3 | codex  |       21 |   3 |       23 |   6 |   7 |       24.7 |    1.7 |     5.5% | $0.34 |    $0.04 |     3.7 |
|   4 | codex  |        9 |   5 |       28 |  10 |   7 |       33.4 |    5.4 |    11.6% | $0.41 |    $0.04 |     2.7 |
|   5 | codex  |       10 |   4 |       32 |  11 |   9 |       37.4 |    5.4 |    11.3% | $0.46 |    $0.05 |     3.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         5 |       32 |        5.0 |    5.4 |    11.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                    | where                                                                                                  | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A take that cancels its own booker leaves its new booking scheduled                                                                       | src/engine/time/transport/book.ts:132 (Book.sync)                                                      |     1 |     3 | medium   |
| D2  | A throwing cancellation callback leaves the booker partly torn down                                                                       | src/engine/time/transport/book.ts:145 (Book.cancel)                                                    |     1 |     3 | medium   |
| D3  | A throwing retraction leaves stale items in the next sync's batch                                                                         | src/engine/time/transport/book.ts:204 (Book.marks)                                                     |     1 |     2 | medium   |
| D4  | A rate change can let a stale booking play at its old deadline                                                                            | src/engine/time/transport/book.ts:242 (Book.hits)                                                      |     1 |     3 | medium   |
| D5  | Hits in a fractional final pass are skipped                                                                                               | src/engine/time/transport/book.ts:260 (Book.hits)                                                      |     1 |     2 | medium   |
| D6  | A hit crossed before a ramp reverses can be missed                                                                                        | src/engine/time/transport/book.ts:251 (Book.hits)                                                      |     1 |     5 | medium   |
| D7  | A stalled frame loses eligible late hits from a voice that ended                                                                          | src/engine/time/transport/book.ts:225 (Book.hits)                                                      |     1 |     5 | medium   |
| D8  | A rate change without history rewrites the timestamps of earlier marks                                                                    | src/engine/time/transport/pace.ts:154 (Pace.change)                                                    |     1 |     3 | medium   |
| D9  | Stopping a ticker with an injected request and no cancellation still runs the queued frame                                                | src/engine/time/transport/ticker.ts:128 (ticker)                                                       |     1 |     3 | medium   |
| D10 | An old ticker removal handle removes a later registration                                                                                 | src/engine/time/transport/ticker.ts:176 (ticker.add)                                                   |     1 |     3 | medium   |
| D11 | Repeating an after-unsubscribe removes another subscription                                                                               | src/engine/time/transport/ticker.ts:186 (ticker.after)                                                 |     1 |     3 | low      |
| D12 | The timer ticker reads an injected clock twice for each frame                                                                             | src/engine/time/transport/ticker.ts:125 (ticker)                                                       |     1 |     1 | low      |
| D13 | Cueing partway into a voice books hits it started past                                                                                    | src/engine/time/transport/book.ts:229 (Book.hits)                                                      |     1 |     3 | medium   |
| D14 | Seeking from a take leaves the old batch active                                                                                           | src/engine/time/transport/book.ts:132 (Book.sync)                                                      |     1 |     3 | medium   |
| D15 | A held interval reads as advancing and then jumping back                                                                                  | src/engine/time/transport/pace.ts:162 (Pace.hold)                                                      |     1 |     3 | low      |
| D16 | A throwing retime cancellation can repeat takes from an aborted scan.                                                                     | src/engine/time/transport/book.ts:245 (Book.hits)                                                      |     2 |     1 | medium   |
| D17 | Infinite lookahead hangs when a voice loops forever.                                                                                      | src/engine/time/transport/book.ts:261 (Book.hits)                                                      |     2 |     2 | low      |
| D18 | A host clock restart can suppress every mark after a seek.                                                                                | src/engine/time/transport/book.ts:198 (Book.marks)                                                     |     2 |     2 | medium   |
| D19 | A valid hit on an infinite-duration patch is never taken.                                                                                 | src/engine/time/transport/book.ts:263 (Book.hits)                                                      |     2 |     2 | low      |
| D20 | A capped ticker stalls after its clock moves backward.                                                                                    | src/engine/time/transport/ticker.ts:148 (frame)                                                        |     2 |     2 | medium   |
| D21 | Retiming can replay a hit already handed off at the outside clock's current time.                                                         | src/engine/time/transport/book.ts:128 (Book.sync), src/engine/time/transport/book.ts:183 (Book.stands) |     3 |     2 | medium   |
| D22 | Expiring announcements before scanning them drops announcements still eligible under the late allowance.                                  | src/engine/time/transport/book.ts:194 (Book.marks)                                                     |     3 |     1 | medium   |
| D23 | An animation frame override causes the ticker to ignore an explicit timer grain.                                                          | src/engine/time/transport/ticker.ts:101 (ticker)                                                       |     3 |     1 | low      |
| D24 | Waking can retime a motion call that a seek already took back                                                                             | src/engine/time/transport/doze.ts:96 (wakeMotions)                                                     |     – |     0 | medium   |
| D25 | Reading ahead writes a subject's deferred fade into the live voice                                                                        | src/engine/time/transport/doze.ts:61 (wakeVoice)                                                       |     – |     0 | medium   |
| D26 | Waking an already sampled retarget can reverse its order relative to an explicit change.                                                  | src/engine/time/transport/doze.ts:96 (wakeMotions)                                                     |     – |     0 | medium   |
| D27 | A booker canceled from inside a mark retraction still delivers hits in that sync                                                          | src/engine/time/transport/book.ts:123 (Book.sync)                                                      |     4 |     2 | medium   |
| D28 | After a host clock restart, a hit the outside clock already played is booked again                                                        | src/engine/time/transport/book.ts:309 (Book.scan)                                                      |     4 |     1 | medium   |
| D29 | A bare transport maps a time to the wrong host time when its clock descends                                                               | src/engine/time/transport/pace.ts:95 (Pace.timeOf)                                                     |     4 |     2 | medium   |
| D30 | Stopping a ticker that has a custom RAF cancels the frame id with the browser's cancelAnimationFrame, which can cancel an unrelated frame | src/engine/time/transport/ticker.ts:129 (ticker)                                                       |     4 |     1 | low      |
| D31 | A retraction can call the same cancellation callback twice                                                                                | src/engine/time/transport/book.ts:310 (Book.scan)                                                      |     4 |     1 | medium   |
| D32 | A take that cancels its own booker can retract an item already handed over to play now                                                    | src/engine/time/transport/book.ts:140 (Book.sync)                                                      |     5 |     1 | low      |
| D33 | A seek can make a tag-filtered booker take hits from a voice its filter excludes                                                          | src/engine/time/transport/book.ts:178 (Book.sought), src/engine/time/transport/book.ts:258 (Book.hits) |     5 |     1 | medium   |
| D34 | Syncing from inside a take callback throws away the hits left in that batch                                                               | src/engine/time/transport/book.ts:115 (Book.sync)                                                      |     5 |     1 | medium   |
| D35 | A mix removed during a frame can still be synced after its removal                                                                        | src/engine/time/transport/ticker.ts:166 (ticker.frame)                                                 |     5 |     1 | low      |
| D36 | The first retained tape call loses its frame after pruning                                                                                | src/engine/time/transport/stamps.ts:58 (Stamps.of)                                                     |     – |     0 | high     |
| D37 | Calls in consecutive sync frames overwrite each other's stamp at a repeated host time                                                     | src/engine/time/transport/stamps.ts:53 (Stamps.mint)                                                   |     – |     0 | medium   |
| D38 | Tape pruning can discard a call at the next representable host timestamp                                                                  | src/engine/time/transport/stamps.ts:8 (above)                                                          |     – |     0 | low      |
| D39 | A fixed held step rounds away at large finite host timestamps.                                                                            | src/engine/time/transport/stamps.ts:5 (HELD)                                                           |     – |     0 | low      |
| D40 | A late call overwrites the replay phase of earlier calls in the same frame.                                                               | src/engine/time/transport/stamps.ts:89 (Stamps.mint)                                                   |     – |     0 | medium   |
| D41 | A held jump that crosses a host-time power of two replays from the wrong origin.                                                          | src/engine/time/transport/stamps.ts:12 (held)                                                          |     – |     0 | low      |
| D42 | A new branch overwrites the first call's frame metadata on a saved branch.                                                                | src/engine/time/transport/stamps.ts:95 (Stamps.put)                                                    |     – |     0 | medium   |
| D43 | Pruning can give the surviving branch a discarded branch's stamp.                                                                         | src/engine/time/transport/stamps.ts:110 (Stamps.prune)                                                 |     – |     0 | medium   |
| D44 | Stamp metadata persists after the bounded tape evicts the corresponding entries.                                                          | src/engine/time/transport/stamps.ts:66 (Stamps.made)                                                   |     – |     0 | medium   |
| D45 | A recorded jump can replay one frame after its source timestamp                                                                           | src/engine/time/transport/stamps.ts:43 (jumpFrom)                                                      |     – |     0 | low      |
| D46 | Pruning a branch's predecessor erases the stamp of a branch the tape still holds                                                          | src/engine/time/transport/stamps.ts:120 (Stamps.prune)                                                 |     – |     0 | medium   |
| D47 | Pruning a tape prefix erases the replay timing a surviving alternate branch still needs                                                   | src/engine/time/transport/stamps.ts:119 (Stamps.prune)                                                 |     – |     0 | medium   |
| D48 | The stamp map can grow without bound even when the tape is bounded                                                                        | src/engine/time/transport/stamps.ts:71 (Stamps)                                                        |     – |     0 | medium   |
