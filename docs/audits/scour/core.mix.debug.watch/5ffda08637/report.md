# core.mix.debug.watch: saturation

Repeated blind reviews of the area `core.mix.debug.watch` (4 files, 782 lines) at the frozen commit
`5ffda08637`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.37. `skulkr ledger report core.mix.debug.watch` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       19 |  12 |       16 |  16 |   0 |          – |      – |        – | $0.34 |    $0.02 |     3.9 |
|   2 | codex  |       16 |   4 |       21 |  14 |   7 |       28.0 |    7.0 |    25.0% | $0.32 |    $0.03 |     2.9 |
|   3 | codex  |       14 |   2 |       23 |  12 |   8 |       29.0 |    6.0 |    19.5% | $0.29 |    $0.04 |     2.0 |
|   4 | codex  |       10 |   5 |       29 |  18 |   8 |       44.2 |   15.2 |    32.3% | $0.60 |    $0.05 |     3.8 |
|   5 | codex  |       10 |   3 |       32 |  18 |  11 |       43.8 |   11.8 |    28.1% | $0.49 |    $0.06 |     2.6 |
|   6 | codex  |        7 |   7 |       39 |  25 |  11 |       62.7 |   23.7 |    38.0% | $0.34 |    $0.06 |     1.9 |
|   7 | codex  |        8 |   5 |       44 |  27 |  14 |       66.3 |   22.3 |    36.0% | $0.43 |    $0.06 |     2.6 |
|   8 | codex  |        7 |   2 |       46 |  26 |  15 |       65.7 |   19.7 |    31.4% | $0.35 |    $0.07 |     1.9 |
|   9 | codex  |        6 |   1 |       47 |  27 |  13 |       71.9 |   24.9 |    31.7% | $0.37 |    $0.08 |     2.2 |
|  10 | codex  |       10 |   4 |       51 |  29 |  14 |       78.0 |   27.0 |    30.5% | $0.45 |    $0.08 |     2.7 |
|  11 | codex  |        4 |   3 |       54 |  32 |  14 |       87.2 |   33.2 |    33.1% | $0.45 |    $0.08 |     2.8 |
|  12 | codex  |        4 |   4 |       58 |  36 |  14 |      100.4 |   42.4 |    36.2% | $0.42 |    $0.08 |     2.5 |
|  13 | codex  |        5 |   2 |       60 |  35 |  17 |       93.3 |   33.3 |    33.0% | $0.44 |    $0.09 |     3.0 |
|  14 | codex  |        4 |   2 |       62 |  36 |  17 |       97.4 |   35.4 |    32.9% | $0.34 |    $0.09 |     2.1 |
|  15 | codex  |        6 |   4 |       66 |  40 |  16 |      112.7 |   46.7 |    35.0% | $0.43 |    $0.09 |     2.6 |
|  16 | codex  |        4 |   2 |       68 |  40 |  18 |      109.7 |   41.7 |    33.7% | $0.34 |    $0.09 |     2.1 |
|  17 | codex  |        5 |   2 |       70 |  41 |  18 |      113.9 |   43.9 |    33.5% | $0.32 |    $0.10 |     1.7 |
|  18 | codex  |        3 |   1 |       71 |  42 |  16 |      123.1 |   52.1 |    33.8% | $0.47 |    $0.10 |     2.6 |
|  19 | codex  |        3 |   1 |       72 |  42 |  16 |      124.2 |   52.2 |    33.0% | $0.28 |    $0.10 |     1.2 |
|  20 | codex  |        5 |   2 |       74 |  42 |  18 |      120.5 |   46.5 |    31.9% | $0.41 |    $0.11 |     2.4 |
|  21 | codex  |        5 |   1 |       75 |  41 |  20 |      115.0 |   40.0 |    29.8% | $0.31 |    $0.11 |     1.6 |
|  22 | codex  |        4 |   0 |       75 |  41 |  19 |      117.2 |   42.2 |    29.3% | $0.35 |    $0.11 |     2.0 |
|  23 | codex  |        4 |   4 |       79 |  45 |  19 |      130.0 |   51.0 |    31.4% | $0.39 |    $0.11 |     2.2 |
|  24 | codex  |        6 |   4 |       83 |  47 |  21 |      133.4 |   50.4 |    31.4% | $0.53 |    $0.11 |     3.0 |
|  25 | codex  |        5 |   3 |       86 |  49 |  21 |      140.9 |   54.9 |    31.8% | $0.52 |    $0.12 |     3.4 |
|  26 | codex  |        3 |   0 |       86 |  48 |  21 |      138.7 |   52.7 |    30.5% | $0.57 |    $0.12 |     3.5 |
|  27 | codex  |        4 |   1 |       87 |  48 |  21 |      139.8 |   52.8 |    29.8% | $0.51 |    $0.13 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       13 |       27.4 |   14.4 |    38.8% |       – |
| all sources | Chao2     |        30 |      106 |       27.0 |   60.6 |    27.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id   | defect                                                                                                                 | where                                                                | first | codex | severity |
|------|------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|------:|------:|----------|
| D1   | Watching a pull can throw after its output has already been written                                                    | src/engine/mix/debug/tap.ts:113 (tap)                                |     1 |     1 | medium   |
| D2   | Watched pulls can report a different buffer from the one the engine wrote                                              | src/engine/mix/debug/tap.ts:109 (tap)                                |     1 |     2 | medium   |
| D3   | A reentrant probe can be overwritten while the tap delivers the preceding frame                                        | src/engine/mix/debug/tap.ts:212 (readyFrame)                         |     1 |     1 | medium   |
| D4   | A second watch with the same callback replaces the first subscription                                                  | src/engine/mix/debug/tap.ts:141 (tap)                                |     – |     0 | medium   |
| D5   | A held frame seek accepts paged-out frames that have never been prepared                                               | src/engine/mix/debug/hold.ts:70 (pin)                                |     – |     0 | medium   |
| D6   | A step can overshoot when it replays a rate increase                                                                   | src/engine/mix/debug/hold.ts:171 (hold.step)                         |     2 |     2 | medium   |
| D7   | A held sync reports virtual time as the host timestamp                                                                 | src/engine/mix/debug/hold.ts:122 (hold)                              |     1 |     1 | medium   |
| D8   | Collecting a dropped watched mix leaves its transport permanently tapped                                               | src/engine/mix/debug/watch.ts:49 (registry finalizer)                |     – |     0 | low      |
| D9   | A registry listener can receive gone before add for the same mix                                                       | src/engine/mix/debug/watch.ts:74 (tell)                              |     – |     0 | medium   |
| D10  | A dropped registry entry can acquire a hold on a transport it no longer plays on                                       | src/engine/mix/debug/watch.ts:151 (register)                         |     – |     0 | medium   |
| D11  | Reading a dropped mix at its frozen time throws through its registry entry                                             | src/engine/mix/debug/watch.ts:150 (register)                         |     – |     0 | medium   |
| D12  | Stepping or seeking does not deliver a pending watched frame                                                           | src/engine/mix/debug/hold.ts:157 (hold.seek and hold.step)           |     – |     0 | medium   |
| D13  | Watching can make a probe throw on an unrelated property of its output object                                          | src/engine/mix/debug/tap.ts:247 (copy)                               |     – |     0 | low      |
| D14  | A watched subject probed or pulled before the first sync is unknown without a watcher                                  | src/engine/mix/debug/watch.ts:149 (register)                         |     – |     0 | medium   |
| D15  | A step after a pending rebase advances two frame numbers                                                               | src/engine/mix/debug/hold.ts:55 (at)                                 |     – |     0 | medium   |
| D16  | An old registry unsubscribe can remove a later subscription                                                            | src/engine/mix/debug/watch.ts:65 (registry.on)                       |     – |     0 | low      |
| D17  | Watching a pull can report subjects in the wrong order.                                                                | src/engine/mix/debug/tap.ts:113 (tap)                                |     – |     0 | medium   |
| D18  | Driving out of a reverse seek postpones the clock handoff until the hold is freed.                                     | src/engine/mix/debug/hold.ts:94 (hold)                               |     – |     0 | medium   |
| D19  | A paused hold accumulates an unbounded history of frames at the same timestamp.                                        | src/engine/mix/debug/hold.ts:120 (hold.sync)                         |     1 |     2 | high     |
| D20  | Dropping a watched mix strands its last frame.                                                                         | src/engine/mix/debug/tap.ts:42 (fit)                                 |     – |     0 | medium   |
| D21  | Taking a hold throws with a valid frozen tape.                                                                         | src/engine/mix/debug/hold.ts:83 (hold)                               |     – |     0 | low      |
| D22  | Repeated reads within one frame discard the preceding frame's subjects.                                                | src/engine/mix/debug/tap.ts:212 (readyFrame)                         |     – |     0 | medium   |
| D23  | Taking a hold skips wake listeners on the held mixes.                                                                  | src/engine/mix/debug/hold.ts:207 (hold)                              |     – |     0 | medium   |
| D24  | A held transport accepts invalid negative rates that fail asynchronously on release.                                   | src/engine/mix/debug/hold.ts:94 (hold)                               |     – |     0 | medium   |
| D25  | Editing a drained event changes the pending watched frame.                                                             | src/engine/mix/debug/tap.ts:121 (tap)                                |     1 |     1 | medium   |
| D26  | A host ramp issued from an onSeek listener bypasses a hold.                                                            | src/engine/mix/debug/hold.ts:47 (later)                              |     1 |     1 | medium   |
| D27  | An invalid sync delivers a watched frame before rejecting its timestamp.                                               | src/engine/mix/debug/tap.ts:42 (fit)                                 |     – |     0 | medium   |
| D28  | Early primitive reads accumulate for the lifetime of the mix.                                                          | src/engine/mix/debug/early-reads.ts:13 (readEarly)                   |     1 |    10 | medium   |
| D29  | Registry notifications can arrive out of order across different copies of blits.                                       | src/engine/mix/debug/watch.ts:84 (tell)                              |     1 |     1 | medium   |
| D30  | A watcher can execute a seek or step after freeing the hold.                                                           | src/engine/mix/debug/hold.ts:171 (hold, handle.seek and handle.step) |     1 |     3 | medium   |
| D31  | A queued frame seek can lose its prepared paged frame target.                                                          | src/engine/mix/debug/hold.ts:77 (hold, pin)                          |     1 |     3 | medium   |
| D32  | Watching mixes from two copies can disable frame delivery on a shared transport.                                       | src/engine/mix/debug/tap.ts:37 (fit)                                 |     1 |     3 | medium   |
| D33  | Two copies can take simultaneous holds on the same transport.                                                          | src/engine/mix/debug/hold.ts:23 (hold)                               |     1 |     2 | medium   |
| D34  | A dropped mix retains strong references to watched subjects after their frames expire.                                 | src/engine/mix/debug/tap.ts:69 (ageEach)                             |     1 |     3 | medium   |
| D35  | Reading a dropped mix through the registry mutates its live subject state.                                             | src/engine/mix/debug/watch.ts:171 (register, entry.read)             |     1 |     2 | medium   |
| D36  | Registry entries disagree about how a shared transport acquired its history.                                           | src/engine/mix/debug/watch.ts:142 (register, entry.history)          |     1 |     2 | low      |
| D37  | Finite debugger rates and timestamps can corrupt a hold's clock.                                                       | src/engine/mix/debug/hold.ts:137 (hold, held.sync)                   |     1 |     1 | low      |
| D38  | A running hold can write jump entries to the tape.                                                                     | src/engine/mix/debug/hold.ts:89 (hold)                               |     1 |     1 | medium   |
| D39  | A rejected debugger seek delivers the current watched frame prematurely.                                               | src/engine/mix/debug/hold.ts:174 (hold, handle.seek)                 |     1 |     2 | low      |
| D40  | A watched pull can report different subjects from those it sampled because it rereads the input array slots.           | src/engine/mix/debug/tap.ts:151 (tap)                                |     2 |     2 | low      |
| D41  | A backward seek retains reads from the discarded frame.                                                                | src/engine/mix/debug/tap.ts:208 (recent)                             |     2 |     1 | medium   |
| D42  | A clock change pending before the hold can execute after later clock changes.                                          | src/engine/mix/debug/hold.ts:56 (later)                              |     2 |     2 | medium   |
| D43  | A host seek starts a new frame without delivering the previous watched frame.                                          | src/engine/mix/debug/tap.ts:37 (fit)                                 |     2 |     1 | medium   |
| D44  | A probe snapshot can capture a pose written by the previous frame's watcher.                                           | src/engine/mix/debug/tap.ts:134 (tap)                                |     3 |     1 | low      |
| D45  | Reading a listed mix at the default time before its first sync throws.                                                 | src/engine/mix/debug/watch.ts:169 (register)                         |     3 |     1 | low      |
| D46  | Watching pull consumes an oversized iterator beyond the normal stopping point                                          | src/engine/mix/debug/watch.ts:295 (tap)                              |     – |     0 | high     |
| D47  | A throwing registry subscriber interrupts mix construction and notification                                            | src/engine/mix/debug/watch.ts:151 (register)                         |     – |     0 | medium   |
| D48  | Subjects read while watched remain listed after arbitrarily many idle frames                                           | src/engine/mix/debug/watch.ts:357 (frameOf)                          |     – |     0 | medium   |
| D49  | A watcher that unsubscribes from its callback can make a host probe throw                                              | src/engine/mix/debug/watch.ts:291 (tap)                              |     – |     0 | medium   |
| D50  | Watching a large drain can throw after the messages have been removed                                                  | src/engine/mix/debug/watch.ts:305 (tap)                              |     – |     0 | medium   |
| D51  | An invalid held sync timestamp is swallowed or poisons later syncs                                                     | src/engine/mix/debug/watch.ts:498 (hold)                             |     – |     0 | medium   |
| D52  | Queued seeks on a hold defer errors the caller would normally receive immediately                                      | src/engine/mix/debug/watch.ts:443 (hold)                             |     – |     0 | medium   |
| D53  | An old unsubscribe can stop a later watch using the same callback                                                      | src/engine/mix/debug/watch.ts:336 (stopper)                          |     – |     0 | medium   |
| D54  | A queued frame seek can change target after it was validated                                                           | src/engine/mix/debug/watch.ts:453 (hold)                             |     – |     0 | low      |
| D55  | One noncloneable channel makes watched poses alias otherwise copyable values                                           | src/engine/mix/debug/watch.ts:389 (copy)                             |     – |     0 | medium   |
| D56  | A retained freed hold keeps all queued clock calls                                                                     | src/engine/mix/debug/watch.ts:568 (hold)                             |     – |     0 | low      |
| D57  | A retained debugger entry can reinstall hooks after its mix closes.                                                    | src/engine/mix/debug/watch.ts:147 (register)                         |     – |     0 | medium   |
| D58  | A watcher in another loaded copy can replace the transport's active hold.                                              | src/engine/mix/debug/watch.ts:221 (ctlOf)                            |     – |     0 | medium   |
| D59  | A watcher can miss another mix's frame when it drops a transport member.                                               | src/engine/mix/debug/watch.ts:239 (fit)                              |     – |     0 | low      |
| D60  | Closing the last listed mix during the hold wake can strand the transport                                              | src/engine/mix/debug/watch.ts:508 (hold)                             |     – |     0 | medium   |
| D61  | A watched pull loses the column named __proto__                                                                        | src/engine/mix/debug/watch.ts:298 (tap)                              |     – |     0 | low      |
| D62  | Suppressing a tape entry still overwrites the next recorded call's stamp                                               | src/engine/mix/debug/hold.ts:92 (hold)                               |     – |     0 | medium   |
| D63  | Watched pull can throw after writing a valid output column                                                             | src/engine/mix/debug/tap.ts:132 (tap)                                |     – |     0 | medium   |
| D64  | Watched pull reads an accessor-backed output column twice                                                              | src/engine/mix/debug/tap.ts:133 (tap)                                |     – |     0 | medium   |
| D65  | Watched pull can report subjects that were never sampled                                                               | src/engine/mix/debug/tap.ts:139 (tap)                                |     – |     0 | medium   |
| D66  | A held step can overshoot when the tape replays a rate change                                                          | src/engine/mix/debug/hold.ts:132 (stepBy)                            |     – |     0 | medium   |
| D67  | A hold can silently discard a rate change requested before it was taken                                                | src/engine/mix/debug/hold.ts:54 (later)                              |     – |     0 | medium   |
| D68  | Invalid negative rates are deferred until free                                                                         | src/engine/mix/debug/hold.ts:103 (hold)                              |     – |     0 | medium   |
| D69  | A frame seek beyond memory can be queued before its data is prepared                                                   | src/engine/mix/debug/hold.ts:79 (pin)                                |     – |     0 | medium   |
| D70  | A watcher can free a hold and the old step still moves the clock                                                       | src/engine/mix/debug/hold.ts:193 (step)                              |     – |     0 | medium   |
| D71  | A paused hold can lose its synthetic clock with finite timestamps                                                      | src/engine/mix/debug/hold.ts:145 (hold)                              |     – |     0 | low      |
| D72  | A dropped mix's watched frame is stranded at the next transport sync                                                   | src/engine/mix/debug/tap.ts:59 (flushEach)                           |     – |     0 | medium   |
| D73  | Shared registry changes can arrive out of order across copies                                                          | src/engine/mix/debug/watch.ts:83 (tell)                              |     – |     0 | medium   |
| D74  | A paused hold grows frame history without bound while the host keeps syncing                                           | src/engine/mix/debug/hold.ts:147 (hold)                              |     – |     0 | medium   |
| D75  | Dropping one held mix in its wake callback skips the next mix's wake                                                   | src/engine/mix/debug/hold.ts:176 (hold)                              |     – |     0 | medium   |
| D76  | A reentrant watcher read can cause the same frame to be delivered on two successive syncs                              | src/engine/mix/debug/tap.ts:263 (flush)                              |     – |     0 | medium   |
| D77  | A live Mix.call callback can change the clock during a hold                                                            | src/engine/mix/debug/hold.ts:57 (later)                              |     – |     0 | medium   |
| D78  | A probe can be attributed to a frame that began after the probe sampled                                                | src/engine/mix/debug/tap.ts:121 (tap)                                |     – |     0 | medium   |
| D79  | A hold cannot step a mix whose host has paused it at rate zero                                                         | src/engine/mix/debug/hold.ts:133 (stepBy)                            |     – |     0 | medium   |
| D80  | Watched frames report the hold's synthetic timestamp as the host timestamp                                             | src/engine/mix/debug/tap.ts:250 (readyFrame)                         |     – |     0 | medium   |
| D81  | A dropped entry's reach moves past its last readable time                                                              | src/engine/mix/debug/watch.ts:143 (register, reach getter)           |     4 |     1 | medium   |
| D82  | The registry forgets unwatched probes made before the first sync                                                       | src/engine/mix/debug/watch.ts:166 (register, knows)                  |     – |     0 | low      |
| D83  | A held transport with no members rejects valid backward clock seeks                                                    | src/engine/mix/debug/hold.ts:100 (pin)                               |     4 |     2 | low      |
| D84  | A sync made by a deferred seek listener uses up the rebase meant for release, leaving the clock on the hold's time     | src/engine/mix/debug/hold.ts:253 (free)                              |     4 |     2 | medium   |
| D85  | A step that crosses the host boundary of a taped jump can overshoot the requested mix time                             | src/engine/mix/debug/hold.ts:171 (stepBy)                            |     4 |     2 | medium   |
| D86  | A prepared page can be seeked to below the reach the hold advertises                                                   | src/engine/mix/debug/hold.ts:16 (reachOf)                            |     4 |     1 | low      |
| D87  | A step that cannot be taken still delivers the watched frame before any new frame begins                               | src/engine/mix/debug/hold.ts:243 (step)                              |     4 |     1 | low      |
| D88  | An exception thrown while a pending rebase settles can leave a newly acquired hold stranded                            | src/engine/mix/debug/hold.ts:282 (hold)                              |     5 |     1 | medium   |
| D89  | Reading a prepared past pose through a registry entry changes the live transport's history                             | src/engine/mix/debug/watch.ts:177 (register, Watched.read)           |     5 |     1 | medium   |
| D90  | A booker clock that throws leaves the watched frame labeled with the previous host time                                | src/engine/mix/debug/tap.ts:54 (fit)                                 |     5 |     1 | low      |
| D91  | Holding a mix postpones mutations made inside a read callback that the engine must refuse                              | src/engine/mix/debug/hold.ts:135 (hold)                              |     6 |     3 | medium   |
| D92  | Watching a mix drops the probe's role options                                                                          | src/engine/mix/debug/tap.ts:151 (tap)                                |     6 |     5 | high     |
| D93  | Reads of a dropped mix are numbered with the advancing transport's frames                                              | src/engine/mix/debug/tap.ts:278 (recordFrame)                        |     6 |     4 | medium   |
| D94  | A sync refused inside a read can publish a watched frame and move the hold's clock inputs                              | src/engine/mix/debug/tap.ts:47 (fit)                                 |     6 |     2 | medium   |
| D95  | Wake listeners can make immediate host clock changes during a held grid edit                                           | src/engine/mix/debug/hold.ts:264 (hold)                              |     6 |     4 | medium   |
| D96  | A watched pre-sync read is still reported as known after the first sync                                                | src/engine/mix/debug/watch.ts:177 (register)                         |     6 |     4 | medium   |
| D97  | A watch reports nested patch reads as host reads                                                                       | src/engine/mix/debug/tap.ts:151 (tap)                                |     6 |     1 | low      |
| D98  | Tag edits after drain change the event the watcher receives                                                            | src/engine/mix/debug/tap.ts:175 (tap)                                |     7 |     1 | medium   |
| D99  | Closing a held mix from a wake listener can wake other members twice                                                   | src/engine/mix/debug/hold.ts:333 (hold)                              |     7 |     1 | low      |
| D100 | A refused release still destroys the hold and its queued calls                                                         | src/engine/mix/debug/hold.ts:284 (free)                              |     7 |     1 | medium   |
| D101 | A dropped mix can advertise a history reach after its own stopping time                                                | src/engine/mix/debug/watch.ts:151 (register, reach)                  |     7 |     2 | medium   |
| D102 | Ordinary forward seeks retain subjects older than the watched frame window                                             | src/engine/mix/debug/tap.ts:85 (ageEach)                             |     7 |     1 | low      |
| D103 | A debugger grid change made through a hold can be written into the host tape                                           | src/engine/mix/debug/hold.ts:264 (hold.setGrid)                      |     8 |     1 | medium   |
| D104 | A paused hold on a mix with history retains watched subjects across arbitrarily many host frames                       | src/engine/mix/debug/tap.ts:281 (recordFrame)                        |     8 |     1 | medium   |
| D105 | Held seeks bypass the guard against seeking inside Mix.call                                                            | src/engine/mix/debug/hold.ts:245 (hold, handle.seek)                 |     9 |     2 | medium   |
| D106 | Hold.seek can change a mix while its patch is sampling                                                                 | src/engine/mix/debug/hold.ts:245 (Hold.seek)                         |    10 |     1 | medium   |
| D107 | Host rate writes from onWake during a held seek escape the hold's queue and take effect immediately                    | src/engine/mix/debug/hold.ts:63 (seekHeld)                           |    10 |     1 | medium   |
| D108 | A freed hold keeps former transport members alive                                                                      | src/engine/mix/debug/hold.ts:301 (Hold.free)                         |    10 |     1 | low      |
| D109 | A queued numbered seek can fail on release even though its frame is still in memory                                    | src/engine/mix/debug/hold.ts:120 (pin)                               |    10 |     1 | medium   |
| D110 | A held step ages reads made by its wake listeners as if they came from the preceding frame                             | src/engine/mix/debug/hold.ts:301 (hold)                              |    11 |     1 | medium   |
| D111 | The first watched read after a drop can report the held clock as the host timestamp                                    | src/engine/mix/debug/tap.ts:305 (recordFrame)                        |    11 |     3 | low      |
| D112 | Dropping a sibling can switch a live mix's current inspection to the historical pose                                   | src/engine/mix/debug/watch.ts:189 (register)                         |    11 |     1 | medium   |
| D113 | A second hold counts time from the first hold's synthetic clock instead of the host's                                  | src/engine/mix/debug/hold.ts:54 (hold)                               |    12 |     2 | medium   |
| D114 | Subjects read by a booker's take callback expire from the watched frame window one frame early                         | src/engine/mix/debug/tap.ts:62 (fit)                                 |    12 |     5 | medium   |
| D115 | A booking canceled by a held seek can change the host rate immediately instead of having the change queued by the hold | src/engine/mix/debug/hold.ts:75 (defer)                              |    12 |     2 | medium   |
| D116 | A partial first sync erases the early reads of a mix that has yet to sample                                            | src/engine/mix/debug/early-reads.ts:32 (forgetEarly)                 |    12 |     4 | low      |
| D117 | Watching drops reads made after a watcher callback seeks back to the frame being delivered                             | src/engine/mix/debug/tap.ts:288 (recordFrame)                        |    13 |     4 | medium   |
| D118 | A first sync that fails still latches the paused hold's clock origin                                                   | src/engine/mix/debug/hold.ts:222 (held.sync)                         |    13 |     3 | medium   |
| D119 | Dropping an unwatched mix throws halfway through detachment                                                            | src/engine/mix/debug/tap.ts:252 (retireTap)                          |    14 |     2 | high     |
| D120 | A watcher can reopen a frame another mix already delivered                                                             | src/engine/mix/debug/tap.ts:82 (flushEach)                           |    14 |     4 | medium   |
| D121 | Stopping the last watcher during delivery can seed stale timestamps for a later watch                                  | src/engine/mix/debug/tap.ts:49 (fit)                                 |    15 |     2 | medium   |
| D122 | A pending frame watcher can change an in-flight held seek's selector                                                   | src/engine/mix/debug/hold.ts:263 (hold)                              |    15 |     1 | low      |
| D123 | A transport sync callback bound before a hold keeps advancing the paused clock                                         | src/engine/mix/debug/tap.ts:44 (fit)                                 |    15 |     1 | medium   |
| D124 | Starting a watch bypasses an existing transport sync wrapper                                                           | src/engine/mix/debug/tap.ts:53 (fit)                                 |    15 |     1 | medium   |
| D125 | A dropped mix's reported reach can move backward when its transport is empty                                           | src/engine/mix/debug/watch.ts:152 (register, reach getter)           |    16 |     2 | low      |
| D126 | Seeking a hold to the frame it is already on publishes that frame's reads and then expires them                        | src/engine/mix/debug/hold.ts:263 (Hold.seek)                         |    16 |     1 | low      |
| D127 | Probing a dropped mix can leave a watched frame pending forever                                                        | src/engine/mix/debug/tap.ts:280 (recordFrame)                        |    17 |     2 | medium   |
| D128 | A shorter retry of a failed hold step overshoots                                                                       | src/engine/mix/debug/hold.ts:205 (stepBy)                            |    17 |     1 | medium   |
| D129 | A sync leaves behind, undelivered, the watched frame begun by a reentrant watcher during its flush                     | src/engine/mix/debug/tap.ts:47 (fit)                                 |    18 |     1 | medium   |
| D130 | A watched frame begun by a held step is labeled with the timestamp of an earlier host sync                             | src/engine/mix/debug/tap.ts:305 (recordFrame)                        |    19 |     1 | medium   |
| D131 | A held sync suppresses tape entries for host actions made by bookers                                                   | src/engine/mix/debug/hold.ts:144 (hold)                              |    20 |     1 | medium   |
| D132 | A host's role probe leaves its subject unknown to the debugger                                                         | src/engine/mix/debug/watch.ts:179 (register)                         |    20 |     3 | low      |
| D133 | A hold seek can lose its validated frame while handing watchers the previous one                                       | src/engine/mix/debug/hold.ts:263 (seek)                              |    21 |     1 | medium   |
| D134 | Watching a mix bypasses, and can discard, host wrappers installed on its read methods                                  | src/engine/mix/debug/tap.ts:166 (tap)                                |    23 |     5 | medium   |
| D135 | A sync that fails loses later reads of the frame it left in place                                                      | src/engine/mix/debug/tap.ts:41 (Ctl.frame)                           |    23 |     1 | medium   |
| D136 | A failed hold acquisition silently drops clock writes a watcher made during it                                         | src/engine/mix/debug/hold.ts:233 (hold)                              |    23 |     3 | medium   |
| D137 | Garbage-collecting the last listed mix after a drop can strand its transport in a hold                                 | src/engine/mix/debug/watch.ts:61 (registry)                          |    23 |     1 | medium   |
| D138 | Watched poses drop symbol-keyed data that the copy contract promises to keep                                           | src/engine/mix/debug/tap.ts:186 (tap)                                |    24 |     1 | low      |
| D139 | Replacing the last watcher can hide a frame that began in its callback                                                 | src/engine/mix/debug/tap.ts:335 (recordFrame)                        |    24 |     1 | medium   |
| D140 | Registry dispatch still calls a listener that was stopped earlier in the same notification                             | src/engine/mix/debug/watch.ts:99 (tell)                              |    24 |     3 | medium   |
| D141 | A read ahead through a registry entry can sample on a different grid from the one sampledAt reports                    | src/engine/mix/debug/watch.ts:170 (register)                         |    24 |     2 | medium   |
| D142 | A hold's playback rate is missing from the ticker's grid deadline                                                      | src/engine/mix/debug/hold.ts:133 (hold)                              |    25 |     1 | medium   |
| D143 | Changing between positive hold rates leaves a sleeping host on the old schedule                                        | src/engine/mix/debug/hold.ts:162 (hold)                              |    25 |     1 | medium   |
| D144 | Resubscribing after a failed sync reopens the frame already delivered                                                  | src/engine/mix/debug/tap.ts:146 (deliveryOf)                         |    25 |     1 | medium   |
| D145 | A held step can skip waking a sibling when the first mix drops itself                                                  | src/engine/mix/debug/hold.ts:125 (stepBy)                            |    27 |     1 | medium   |
