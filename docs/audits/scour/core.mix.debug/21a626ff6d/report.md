# core.mix.debug: saturation

Repeated blind reviews of the area `core.mix.debug` (3 files, 1000 lines) at the frozen commit
`21a626ff6d`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (6.0%). The next defect should cost about $0.15. `skulkr scour report core.mix.debug` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       25 |  25 |       25 |  25 |   0 |          – |      – |        – | $0.26 |    $0.01 |     2.6 |
|   2 | codex  |       30 |   7 |       32 |   9 |  23 |       32.9 |    0.9 |     2.7% | $0.30 |    $0.02 |     3.1 |
|   3 | codex  |       20 |   2 |       34 |   9 |   9 |       37.0 |    3.0 |     6.0% | $0.17 |    $0.02 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       34 |       37.0 |    3.0 |     6.0% |       – |
| all sources | Chao2     |         3 |       34 |        3.0 |    3.0 |     6.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                              | where                                                 | first | codex | severity |
|-----|-------------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | The clone fast path materializes hidden array elements                              | src/engine/mix/debug/clone.ts:39 (copied)             |     1 |     3 | low      |
| D2  | A throwing clone getter leaves its object graph in the global scratch array         | src/engine/mix/debug/clone.ts:12 (clone)              |     1 |     2 | medium   |
| D3  | A getter that reenters clone can break alias preservation                           | src/engine/mix/debug/clone.ts:12 (clone)              |     1 |     2 | low      |
| D4  | Copying a Node Buffer leaves the original bytes aliased                             | src/engine/mix/debug/clone.ts:80 (viewCopy)           |     1 |     3 | medium   |
| D5  | A DataView from another realm throws when copied                                    | src/engine/mix/debug/clone.ts:78 (viewCopy)           |     1 |     2 | low      |
| D6  | Driver comparisons lose prior frames when output is reused in place                 | src/engine/mix/debug/drivercheck.ts:127 (checkDriver) |     1 |     3 | medium   |
| D7  | The pause check accepts a one-time output change on entering pause                  | src/engine/mix/debug/drivercheck.ts:156 (checkDriver) |     1 |     3 | medium   |
| D8  | A non-restoring driver can escape the seek check before a later throw               | src/engine/mix/debug/drivercheck.ts:192 (checkDriver) |     1 |     3 | medium   |
| D9  | Driver construction can escape the diagnostic result during the optional-call check | src/engine/mix/debug/drivercheck.ts:260 (seeksAgain)  |     1 |     3 | medium   |
| D10 | A short driver check misreports ordinary history warmup as a leak                   | src/engine/mix/debug/drivercheck.ts:209 (checkDriver) |     1 |     3 | medium   |
| D11 | Watching pull consumes an oversized iterator beyond the normal stopping point       | src/engine/mix/debug/watch.ts:295 (tap)               |     1 |     3 | high     |
| D12 | A throwing registry subscriber interrupts mix construction and notification         | src/engine/mix/debug/watch.ts:151 (register)          |     1 |     3 | medium   |
| D13 | Subjects read while watched remain listed after arbitrarily many idle frames        | src/engine/mix/debug/watch.ts:357 (frameOf)           |     1 |     3 | medium   |
| D14 | A watcher that unsubscribes from its callback can make a host probe throw           | src/engine/mix/debug/watch.ts:291 (tap)               |     1 |     3 | medium   |
| D15 | Watching a large drain can throw after the messages have been removed               | src/engine/mix/debug/watch.ts:305 (tap)               |     1 |     3 | medium   |
| D16 | An invalid held sync timestamp is swallowed or poisons later syncs                  | src/engine/mix/debug/watch.ts:498 (hold)              |     1 |     3 | medium   |
| D17 | Queued seeks on a hold defer errors the caller would normally receive immediately   | src/engine/mix/debug/watch.ts:443 (hold)              |     1 |     3 | medium   |
| D18 | An old unsubscribe can stop a later watch using the same callback                   | src/engine/mix/debug/watch.ts:336 (stopper)           |     1 |     3 | medium   |
| D19 | A queued frame seek can change target after it was validated                        | src/engine/mix/debug/watch.ts:453 (hold)              |     1 |     1 | low      |
| D20 | One noncloneable channel makes watched poses alias otherwise copyable values        | src/engine/mix/debug/watch.ts:389 (copy)              |     1 |     2 | medium   |
| D21 | Driver seek checks assume that mix time always advances at host rate one            | src/engine/mix/debug/drivercheck.ts:77 (run)          |     1 |     2 | medium   |
| D22 | The clone fallback can evaluate a stateful getter twice and change its result       | src/engine/mix/debug/clone.ts:15 (clone)              |     1 |     3 | medium   |
| D23 | The taped-call check compares frame work on opposite sides of the call              | src/engine/mix/debug/drivercheck.ts:265 (seeksAgain)  |     1 |     2 | medium   |
| D24 | Bigint output turns a comparison failure into a misleading throw diagnostic         | src/engine/mix/debug/drivercheck.ts:100 (show)        |     1 |     2 | low      |
| D25 | A retained freed hold keeps all queued clock calls                                  | src/engine/mix/debug/watch.ts:568 (hold)              |     1 |     2 | low      |
| D26 | An infinite frame count hangs the checker.                                          | src/engine/mix/debug/drivercheck.ts:120 (checkDriver) |     2 |     2 | medium   |
| D27 | A retained debugger entry can reinstall hooks after its mix closes.                 | src/engine/mix/debug/watch.ts:147 (register)          |     2 |     1 | medium   |
| D28 | A watcher in another loaded copy can replace the transport's active hold.           | src/engine/mix/debug/watch.ts:221 (ctlOf)             |     2 |     1 | medium   |
| D29 | The fast clone accepts proxies that native structured cloning rejects.              | src/engine/mix/debug/clone.ts:49 (copied)             |     2 |     1 | low      |
| D30 | The checker can seek outside the history it configured.                             | src/engine/mix/debug/drivercheck.ts:61 (run)          |     2 |     1 | low      |
| D31 | The branch check can pass without switching to an old branch.                       | src/engine/mix/debug/drivercheck.ts:301 (seeksAgain)  |     2 |     1 | low      |
| D32 | A watcher can miss another mix's frame when it drops a transport member.            | src/engine/mix/debug/watch.ts:239 (fit)               |     2 |     1 | low      |
| D33 | Closing the last listed mix during the hold wake can strand the transport           | src/engine/mix/debug/watch.ts:508 (hold)              |     3 |     1 | medium   |
| D34 | A watched pull loses the column named __proto__                                     | src/engine/mix/debug/watch.ts:298 (tap)               |     3 |     1 | low      |
