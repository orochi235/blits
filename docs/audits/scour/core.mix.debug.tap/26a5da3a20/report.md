# core.mix.debug.tap: saturation

Repeated blind reviews of the area `core.mix.debug.tap` (2 files, 656 lines) at the frozen commit
`26a5da3a20`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.94). The next defect should cost about $0.41. `skulkr ledger report core.mix.debug.tap` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.35 |    $0.18 |     2.2 |
|   2 | codex  |        6 |   5 |        7 |   6 |   1 |       10.8 |    3.8 |    56.3% | $0.45 |    $0.11 |     2.9 |
|   3 | codex  |        1 |   0 |        7 |   5 |   2 |       11.2 |    4.2 |    39.7% | $0.41 |    $0.17 |     2.3 |
|   4 | codex  |        3 |   2 |        9 |   7 |   1 |       16.9 |    7.9 |    53.3% | $0.38 |    $0.18 |     2.1 |
|   5 | codex  |        2 |   0 |        9 |   7 |   1 |       17.4 |    8.4 |    50.3% | $0.37 |    $0.22 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        35 |       93 |      167.5 |   74.5 |    31.9% |       – |
| all sources | Chao2     |        35 |       93 |        5.0 |   74.5 |    31.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id   | defect                                                                                                                 | where                                                                | first | codex | severity |
|------|------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|------:|------:|----------|
| D1   | Watching a pull can throw after its output has already been written                                                    | src/engine/mix/debug/tap.ts:113 (tap)                                |     – |     0 | medium   |
| D2   | Watched pulls can report a different buffer from the one the engine wrote                                              | src/engine/mix/debug/tap.ts:109 (tap)                                |     – |     0 | medium   |
| D3   | A reentrant probe can be overwritten while the tap delivers the preceding frame                                        | src/engine/mix/debug/tap.ts:212 (readyFrame)                         |     – |     0 | medium   |
| D4   | A second watch with the same callback replaces the first subscription                                                  | src/engine/mix/debug/tap.ts:141 (tap)                                |     – |     0 | medium   |
| D5   | A held frame seek accepts paged-out frames that have never been prepared                                               | src/engine/mix/debug/hold.ts:70 (pin)                                |     – |     0 | medium   |
| D6   | A step can overshoot when it replays a rate increase                                                                   | src/engine/mix/debug/hold.ts:171 (hold.step)                         |     – |     0 | medium   |
| D7   | A held sync reports virtual time as the host timestamp                                                                 | src/engine/mix/debug/hold.ts:122 (hold)                              |     – |     0 | medium   |
| D8   | Stepping or seeking does not deliver a pending watched frame                                                           | src/engine/mix/debug/hold.ts:157 (hold.seek and hold.step)           |     – |     0 | medium   |
| D9   | Watching can make a probe throw on an unrelated property of its output object                                          | src/engine/mix/debug/tap.ts:247 (copy)                               |     – |     0 | low      |
| D10  | A step after a pending rebase advances two frame numbers                                                               | src/engine/mix/debug/hold.ts:55 (at)                                 |     – |     0 | medium   |
| D11  | Watching a pull can report subjects in the wrong order.                                                                | src/engine/mix/debug/tap.ts:113 (tap)                                |     – |     0 | medium   |
| D12  | Driving out of a reverse seek postpones the clock handoff until the hold is freed.                                     | src/engine/mix/debug/hold.ts:94 (hold)                               |     – |     0 | medium   |
| D13  | A paused hold accumulates an unbounded history of frames at the same timestamp.                                        | src/engine/mix/debug/hold.ts:120 (hold.sync)                         |     – |     0 | high     |
| D14  | Dropping a watched mix strands its last frame.                                                                         | src/engine/mix/debug/tap.ts:42 (fit)                                 |     – |     0 | medium   |
| D15  | Taking a hold throws with a valid frozen tape.                                                                         | src/engine/mix/debug/hold.ts:83 (hold)                               |     – |     0 | low      |
| D16  | Repeated reads within one frame discard the preceding frame's subjects.                                                | src/engine/mix/debug/tap.ts:212 (readyFrame)                         |     – |     0 | medium   |
| D17  | Taking a hold skips wake listeners on the held mixes.                                                                  | src/engine/mix/debug/hold.ts:207 (hold)                              |     – |     0 | medium   |
| D18  | A held transport accepts invalid negative rates that fail asynchronously on release.                                   | src/engine/mix/debug/hold.ts:94 (hold)                               |     – |     0 | medium   |
| D19  | Editing a drained event changes the pending watched frame.                                                             | src/engine/mix/debug/tap.ts:121 (tap)                                |     – |     0 | medium   |
| D20  | A host ramp issued from an onSeek listener bypasses a hold.                                                            | src/engine/mix/debug/hold.ts:47 (later)                              |     – |     0 | medium   |
| D21  | An invalid sync delivers a watched frame before rejecting its timestamp.                                               | src/engine/mix/debug/tap.ts:42 (fit)                                 |     – |     0 | medium   |
| D22  | A watcher can execute a seek or step after freeing the hold.                                                           | src/engine/mix/debug/hold.ts:171 (hold, handle.seek and handle.step) |     – |     0 | medium   |
| D23  | A queued frame seek can lose its prepared paged frame target.                                                          | src/engine/mix/debug/hold.ts:77 (hold, pin)                          |     – |     0 | medium   |
| D24  | Watching mixes from two copies can disable frame delivery on a shared transport.                                       | src/engine/mix/debug/tap.ts:37 (fit)                                 |     – |     0 | medium   |
| D25  | Two copies can take simultaneous holds on the same transport.                                                          | src/engine/mix/debug/hold.ts:23 (hold)                               |     – |     0 | medium   |
| D26  | A dropped mix retains strong references to watched subjects after their frames expire.                                 | src/engine/mix/debug/tap.ts:69 (ageEach)                             |     – |     0 | medium   |
| D27  | Finite debugger rates and timestamps can corrupt a hold's clock.                                                       | src/engine/mix/debug/hold.ts:137 (hold, held.sync)                   |     – |     0 | low      |
| D28  | A running hold can write jump entries to the tape.                                                                     | src/engine/mix/debug/hold.ts:89 (hold)                               |     – |     0 | medium   |
| D29  | A rejected debugger seek delivers the current watched frame prematurely.                                               | src/engine/mix/debug/hold.ts:174 (hold, handle.seek)                 |     – |     0 | low      |
| D30  | A watched pull can report different subjects from those it sampled because it rereads the input array slots.           | src/engine/mix/debug/tap.ts:151 (tap)                                |     – |     0 | low      |
| D31  | A backward seek retains reads from the discarded frame.                                                                | src/engine/mix/debug/tap.ts:208 (recent)                             |     – |     0 | medium   |
| D32  | A clock change pending before the hold can execute after later clock changes.                                          | src/engine/mix/debug/hold.ts:56 (later)                              |     – |     0 | medium   |
| D33  | A host seek starts a new frame without delivering the previous watched frame.                                          | src/engine/mix/debug/tap.ts:37 (fit)                                 |     – |     0 | medium   |
| D34  | A probe snapshot can capture a pose written by the previous frame's watcher.                                           | src/engine/mix/debug/tap.ts:134 (tap)                                |     – |     0 | low      |
| D35  | Suppressing a tape entry still overwrites the next recorded call's stamp                                               | src/engine/mix/debug/hold.ts:92 (hold)                               |     – |     0 | medium   |
| D36  | Watched pull can throw after writing a valid output column                                                             | src/engine/mix/debug/tap.ts:132 (tap)                                |     – |     0 | medium   |
| D37  | Watched pull reads an accessor-backed output column twice                                                              | src/engine/mix/debug/tap.ts:133 (tap)                                |     – |     0 | medium   |
| D38  | Watched pull can report subjects that were never sampled                                                               | src/engine/mix/debug/tap.ts:139 (tap)                                |     – |     0 | medium   |
| D39  | A held step can overshoot when the tape replays a rate change                                                          | src/engine/mix/debug/hold.ts:132 (stepBy)                            |     – |     0 | medium   |
| D40  | A hold can silently discard a rate change requested before it was taken                                                | src/engine/mix/debug/hold.ts:54 (later)                              |     – |     0 | medium   |
| D41  | Invalid negative rates are deferred until free                                                                         | src/engine/mix/debug/hold.ts:103 (hold)                              |     – |     0 | medium   |
| D42  | A frame seek beyond memory can be queued before its data is prepared                                                   | src/engine/mix/debug/hold.ts:79 (pin)                                |     – |     0 | medium   |
| D43  | A watcher can free a hold and the old step still moves the clock                                                       | src/engine/mix/debug/hold.ts:193 (step)                              |     – |     0 | medium   |
| D44  | A paused hold can lose its synthetic clock with finite timestamps                                                      | src/engine/mix/debug/hold.ts:145 (hold)                              |     – |     0 | low      |
| D45  | A dropped mix's watched frame is stranded at the next transport sync                                                   | src/engine/mix/debug/tap.ts:59 (flushEach)                           |     – |     0 | medium   |
| D46  | A paused hold grows frame history without bound while the host keeps syncing                                           | src/engine/mix/debug/hold.ts:147 (hold)                              |     – |     0 | medium   |
| D47  | Dropping one held mix in its wake callback skips the next mix's wake                                                   | src/engine/mix/debug/hold.ts:176 (hold)                              |     – |     0 | medium   |
| D48  | A reentrant watcher read can cause the same frame to be delivered on two successive syncs                              | src/engine/mix/debug/tap.ts:263 (flush)                              |     – |     0 | medium   |
| D49  | A live Mix.call callback can change the clock during a hold                                                            | src/engine/mix/debug/hold.ts:57 (later)                              |     – |     0 | medium   |
| D50  | A probe can be attributed to a frame that began after the probe sampled                                                | src/engine/mix/debug/tap.ts:121 (tap)                                |     – |     0 | medium   |
| D51  | A hold cannot step a mix whose host has paused it at rate zero                                                         | src/engine/mix/debug/hold.ts:133 (stepBy)                            |     – |     0 | medium   |
| D52  | Watched frames report the hold's synthetic timestamp as the host timestamp                                             | src/engine/mix/debug/tap.ts:250 (readyFrame)                         |     – |     0 | medium   |
| D53  | A held transport with no members rejects valid backward clock seeks                                                    | src/engine/mix/debug/hold.ts:100 (pin)                               |     – |     0 | low      |
| D54  | A sync made by a deferred seek listener uses up the rebase meant for release, leaving the clock on the hold's time     | src/engine/mix/debug/hold.ts:253 (free)                              |     – |     0 | medium   |
| D55  | A step that crosses the host boundary of a taped jump can overshoot the requested mix time                             | src/engine/mix/debug/hold.ts:171 (stepBy)                            |     – |     0 | medium   |
| D56  | A prepared page can be seeked to below the reach the hold advertises                                                   | src/engine/mix/debug/hold.ts:16 (reachOf)                            |     – |     0 | low      |
| D57  | A step that cannot be taken still delivers the watched frame before any new frame begins                               | src/engine/mix/debug/hold.ts:243 (step)                              |     – |     0 | low      |
| D58  | An exception thrown while a pending rebase settles can leave a newly acquired hold stranded                            | src/engine/mix/debug/hold.ts:282 (hold)                              |     – |     0 | medium   |
| D59  | A booker clock that throws leaves the watched frame labeled with the previous host time                                | src/engine/mix/debug/tap.ts:54 (fit)                                 |     – |     0 | low      |
| D60  | Holding a mix postpones mutations made inside a read callback that the engine must refuse                              | src/engine/mix/debug/hold.ts:135 (hold)                              |     – |     0 | medium   |
| D61  | Watching a mix drops the probe's role options                                                                          | src/engine/mix/debug/tap.ts:151 (tap)                                |     – |     0 | high     |
| D62  | Reads of a dropped mix are numbered with the advancing transport's frames                                              | src/engine/mix/debug/tap.ts:278 (recordFrame)                        |     – |     0 | medium   |
| D63  | A sync refused inside a read can publish a watched frame and move the hold's clock inputs                              | src/engine/mix/debug/tap.ts:47 (fit)                                 |     – |     0 | medium   |
| D64  | Wake listeners can make immediate host clock changes during a held grid edit                                           | src/engine/mix/debug/hold.ts:264 (hold)                              |     – |     0 | medium   |
| D65  | A watch reports nested patch reads as host reads                                                                       | src/engine/mix/debug/tap.ts:151 (tap)                                |     – |     0 | low      |
| D66  | Tag edits after drain change the event the watcher receives                                                            | src/engine/mix/debug/tap.ts:175 (tap)                                |     – |     0 | medium   |
| D67  | Closing a held mix from a wake listener can wake other members twice                                                   | src/engine/mix/debug/hold.ts:333 (hold)                              |     – |     0 | low      |
| D68  | A refused release still destroys the hold and its queued calls                                                         | src/engine/mix/debug/hold.ts:284 (free)                              |     – |     0 | medium   |
| D69  | Ordinary forward seeks retain subjects older than the watched frame window                                             | src/engine/mix/debug/tap.ts:85 (ageEach)                             |     – |     0 | low      |
| D70  | A debugger grid change made through a hold can be written into the host tape                                           | src/engine/mix/debug/hold.ts:264 (hold.setGrid)                      |     – |     0 | medium   |
| D71  | A paused hold on a mix with history retains watched subjects across arbitrarily many host frames                       | src/engine/mix/debug/tap.ts:281 (recordFrame)                        |     – |     0 | medium   |
| D72  | Held seeks bypass the guard against seeking inside Mix.call                                                            | src/engine/mix/debug/hold.ts:245 (hold, handle.seek)                 |     – |     0 | medium   |
| D73  | Hold.seek can change a mix while its patch is sampling                                                                 | src/engine/mix/debug/hold.ts:245 (Hold.seek)                         |     – |     0 | medium   |
| D74  | Host rate writes from onWake during a held seek escape the hold's queue and take effect immediately                    | src/engine/mix/debug/hold.ts:63 (seekHeld)                           |     – |     0 | medium   |
| D75  | A freed hold keeps former transport members alive                                                                      | src/engine/mix/debug/hold.ts:301 (Hold.free)                         |     – |     0 | low      |
| D76  | A queued numbered seek can fail on release even though its frame is still in memory                                    | src/engine/mix/debug/hold.ts:120 (pin)                               |     – |     0 | medium   |
| D77  | A held step ages reads made by its wake listeners as if they came from the preceding frame                             | src/engine/mix/debug/hold.ts:301 (hold)                              |     – |     0 | medium   |
| D78  | The first watched read after a drop can report the held clock as the host timestamp                                    | src/engine/mix/debug/tap.ts:305 (recordFrame)                        |     – |     0 | low      |
| D79  | A second hold counts time from the first hold's synthetic clock instead of the host's                                  | src/engine/mix/debug/hold.ts:54 (hold)                               |     – |     0 | medium   |
| D80  | Subjects read by a booker's take callback expire from the watched frame window one frame early                         | src/engine/mix/debug/tap.ts:62 (fit)                                 |     – |     0 | medium   |
| D81  | A booking canceled by a held seek can change the host rate immediately instead of having the change queued by the hold | src/engine/mix/debug/hold.ts:75 (defer)                              |     – |     0 | medium   |
| D82  | Watching drops reads made after a watcher callback seeks back to the frame being delivered                             | src/engine/mix/debug/tap.ts:288 (recordFrame)                        |     – |     0 | medium   |
| D83  | A first sync that fails still latches the paused hold's clock origin                                                   | src/engine/mix/debug/hold.ts:222 (held.sync)                         |     – |     0 | medium   |
| D84  | Dropping an unwatched mix throws halfway through detachment                                                            | src/engine/mix/debug/tap.ts:252 (retireTap)                          |     5 |     1 | high     |
| D85  | A watcher can reopen a frame another mix already delivered                                                             | src/engine/mix/debug/tap.ts:82 (flushEach)                           |     – |     0 | medium   |
| D86  | Stopping the last watcher during delivery can seed stale timestamps for a later watch                                  | src/engine/mix/debug/tap.ts:49 (fit)                                 |     – |     0 | medium   |
| D87  | A pending frame watcher can change an in-flight held seek's selector                                                   | src/engine/mix/debug/hold.ts:263 (hold)                              |     – |     0 | low      |
| D88  | A transport sync callback bound before a hold keeps advancing the paused clock                                         | src/engine/mix/debug/tap.ts:44 (fit)                                 |     – |     0 | medium   |
| D89  | Starting a watch bypasses an existing transport sync wrapper                                                           | src/engine/mix/debug/tap.ts:53 (fit)                                 |     – |     0 | medium   |
| D90  | Seeking a hold to the frame it is already on publishes that frame's reads and then expires them                        | src/engine/mix/debug/hold.ts:263 (Hold.seek)                         |     – |     0 | low      |
| D91  | Probing a dropped mix can leave a watched frame pending forever                                                        | src/engine/mix/debug/tap.ts:280 (recordFrame)                        |     – |     0 | medium   |
| D92  | A shorter retry of a failed hold step overshoots                                                                       | src/engine/mix/debug/hold.ts:205 (stepBy)                            |     – |     0 | medium   |
| D93  | A sync leaves behind, undelivered, the watched frame begun by a reentrant watcher during its flush                     | src/engine/mix/debug/tap.ts:47 (fit)                                 |     – |     0 | medium   |
| D94  | A watched frame begun by a held step is labeled with the timestamp of an earlier host sync                             | src/engine/mix/debug/tap.ts:305 (recordFrame)                        |     – |     0 | medium   |
| D95  | A held sync suppresses tape entries for host actions made by bookers                                                   | src/engine/mix/debug/hold.ts:144 (hold)                              |     – |     0 | medium   |
| D96  | A hold seek can lose its validated frame while handing watchers the previous one                                       | src/engine/mix/debug/hold.ts:263 (seek)                              |     – |     0 | medium   |
| D97  | Watching a mix bypasses, and can discard, host wrappers installed on its read methods                                  | src/engine/mix/debug/tap.ts:166 (tap)                                |     – |     0 | medium   |
| D98  | A sync that fails loses later reads of the frame it left in place                                                      | src/engine/mix/debug/tap.ts:41 (Ctl.frame)                           |     – |     0 | medium   |
| D99  | A failed hold acquisition silently drops clock writes a watcher made during it                                         | src/engine/mix/debug/hold.ts:233 (hold)                              |     – |     0 | medium   |
| D100 | Watched poses drop symbol-keyed data that the copy contract promises to keep                                           | src/engine/mix/debug/tap.ts:186 (tap)                                |     – |     0 | low      |
| D101 | Replacing the last watcher can hide a frame that began in its callback                                                 | src/engine/mix/debug/tap.ts:335 (recordFrame)                        |     – |     0 | medium   |
| D102 | A hold's playback rate is missing from the ticker's grid deadline                                                      | src/engine/mix/debug/hold.ts:133 (hold)                              |     – |     0 | medium   |
| D103 | Changing between positive hold rates leaves a sleeping host on the old schedule                                        | src/engine/mix/debug/hold.ts:162 (hold)                              |     – |     0 | medium   |
| D104 | Resubscribing after a failed sync reopens the frame already delivered                                                  | src/engine/mix/debug/tap.ts:146 (deliveryOf)                         |     – |     0 | medium   |
| D105 | A held step can skip waking a sibling when the first mix drops itself                                                  | src/engine/mix/debug/hold.ts:125 (stepBy)                            |     – |     0 | medium   |
| D106 | Freeing a paused hold can leave a shared transport's wake listeners asleep                                             | src/engine/mix/debug/hold.ts:262 (free)                              |     1 |     1 | medium   |
| D107 | Release callbacks compute frame deadlines on the retired hold                                                          | src/engine/mix/debug/hold.ts:251 (free)                              |     1 |     4 | medium   |
| D108 | A shared transport can hand over a watcher-created frame before the outer sync moves                                   | src/engine/mix/debug/tap.ts:99 (flushEach)                           |     2 |     1 | medium   |
| D109 | A watch callback's reads on another mix lose their watcher origin                                                      | src/engine/mix/debug/tap.ts:316 (recordFrame)                        |     2 |     1 | low      |
| D110 | Releasing a running hold leaves a mix ticker waiting on the old grid deadline                                          | src/engine/mix/debug/hold.ts:263 (hold.free)                         |     2 |     2 | medium   |
| D111 | Stepping a forward-running drive seeks without playing the interval                                                    | src/engine/mix/debug/hold.ts:110 (stepBy)                            |     2 |     1 | medium   |
| D112 | Stepping across a recorded grouped rebase switches to seek before the replay gap is spent                              | src/engine/mix/debug/hold.ts:120 (stepBy)                            |     2 |     1 | low      |
| D113 | A held step blocks otherwise valid history-free projections                                                            | src/engine/mix/debug/hold.ts:139 (stepBy)                            |     4 |     1 | medium   |
| D114 | Syncs of sibling mixes on a shared transport reopen watched frames for a dropped mix                                   | src/engine/mix/debug/tap.ts:312 (recordFrame)                        |     4 |     1 | low      |
