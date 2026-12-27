# rapier.physics: saturation

Repeated blind reviews of the area `rapier.physics` (4 files, 977 lines) at the frozen commit
`44b8f7d83e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: D63 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.17. `skulkr ledger report rapier.physics` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.42 |    $0.04 |     2.8 |
|   2 | codex  |       14 |   6 |       17 |   9 |   8 |       19.5 |    2.5 |    13.0% | $0.49 |    $0.05 |     4.1 |
|   3 | codex  |        8 |   2 |       19 |  10 |   4 |       27.3 |    8.3 |    21.6% | $0.26 |    $0.06 |     2.2 |
|   4 | codex  |       11 |  10 |       29 |  20 |   4 |       66.5 |   37.5 |    41.0% | $0.61 |    $0.06 |     3.8 |
|   5 | codex  |        9 |   3 |       32 |  18 |   9 |       46.4 |   14.4 |    28.2% | $0.57 |    $0.07 |     3.6 |
|   6 | codex  |       11 |   2 |       34 |  17 |   7 |       51.2 |   17.2 |    23.9% | $0.65 |    $0.09 |     3.4 |
|   7 | codex  |        9 |   9 |       43 |  26 |   7 |       84.4 |   41.4 |    34.1% | $0.58 |    $0.08 |     3.8 |
|   8 | codex  |        8 |   4 |       47 |  25 |  12 |       69.8 |   22.8 |    27.8% | $0.53 |    $0.09 |     3.8 |
|   9 | codex  |        7 |   2 |       49 |  26 |   9 |       82.4 |   33.4 |    27.8% | $0.44 |    $0.09 |     2.9 |
|  10 | codex  |       11 |   4 |       53 |  27 |  12 |       80.3 |   27.3 |    25.3% | $0.45 |    $0.09 |     2.9 |
|  11 | codex  |        6 |   2 |       55 |  29 |  11 |       89.8 |   34.8 |    26.2% | $0.40 |    $0.10 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       21 |       35.4 |   14.4 |    24.5% |       – |
| all sources | Chao2     |        14 |       81 |       11.0 |   45.5 |    26.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                    | where                                                                                         | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A call just before a step misses that step                                                                | packages/rapier/src/world.ts:146 (applyLog)                                                   |     1 |     2 | medium   |
| D2  | A failed collider creation can apply an earlier impulse twice                                             | packages/rapier/src/world.ts:185 (step)                                                       |     1 |     3 | medium   |
| D3  | A hold discards an impulse on the hand-back step                                                          | packages/rapier/src/world.ts:185 (step)                                                       |     1 |     2 | medium   |
| D4  | Reduced motion bypasses the catch-up limit                                                                | packages/rapier/src/physics.ts:174 (world patch step)                                         |     1 |     3 | medium   |
| D5  | A zero step interval hangs reduced-motion sync                                                            | packages/rapier/src/physics.ts:174 (world patch step)                                         |     1 |     3 | high     |
| D6  | A nearby earlier frame can supply the controls for a later step                                           | packages/rapier/src/physics.ts:322 (step)                                                     |     1 |     1 | medium   |
| D7  | Switching branches with the same first timestamp leaves the wrong control history selected                | packages/rapier/src/tape.ts:44 (madeSince)                                                    |     1 |     1 | medium   |
| D8  | A forward seek after switching branches can step with the previous branch's controls                      | packages/rapier/src/physics.ts:226 (seek listener)                                            |     1 |     3 | medium   |
| D9  | Wrapping an already wrapped physics store drops the outer worlds' frame records on load                   | packages/rapier/src/store.ts:26 (physicsStore)                                                |     1 |     3 | medium   |
| D10 | Turning reduced motion off repeats physics steps already taken                                            | packages/rapier/src/physics.ts:170 (world patch step)                                         |     1 |     2 | medium   |
| D11 | A body probe in a transport seek listener can show the pose from before the seek                          | packages/rapier/src/physics.ts:190 (simulated patch)                                          |     1 |     2 | medium   |
| D12 | A capped world can lose valid steps when read after a seek.                                               | packages/rapier/src/physics.ts:163 (world patch step)                                         |     2 |     1 | medium   |
| D13 | A pose voice cued through the mix cannot hand the body back from its shown position.                      | packages/rapier/src/physics.ts:368 (body cue)                                                 |     2 |     1 | medium   |
| D14 | Reusing a body description can change the pose of an earlier body on replay.                              | packages/rapier/src/physics.ts:261 (adding)                                                   |     2 |     1 | medium   |
| D15 | A paged seek can recover a tape branch whose physics frames have already been discarded.                  | packages/rapier/src/physics.ts:328 (step)                                                     |     2 |     1 | medium   |
| D16 | Seeking to a paused frame can restore an authored hold from a later frame.                                | packages/rapier/src/physics.ts:236 (mix seek listener)                                        |     2 |     1 | medium   |
| D17 | Reading a fresh world record after close can allocate a Rapier world that is never freed.                 | packages/rapier/src/physics.ts:161 (world patch state initializer)                            |     2 |     1 | medium   |
| D18 | Reduced motion can advance physics before a full fixed step interval has elapsed.                         | packages/rapier/src/physics.ts:174 (physics world patch step)                                 |     3 |     1 | low      |
| D19 | Seeking to a frame before the world was cued can leave the later world visible.                           | packages/rapier/src/physics.ts:253 (read)                                                     |     3 |     1 | medium   |
| D20 | A fixed step can use controls sampled by an earlier frame that took no step                               | packages/rapier/src/physics.ts:204 (world patch step)                                         |     – |     0 | medium   |
| D21 | A body call between the midpoint and end of a step takes effect one step late                             | packages/rapier/src/physics.ts:203 (world patch step)                                         |     – |     0 | medium   |
| D22 | Replaying frames without taped calls replaces their recorded control samples                              | packages/rapier/src/physics.ts:387 (step)                                                     |     – |     0 | medium   |
| D23 | A paused frame overwrites the sample used by the last completed step                                      | packages/rapier/src/physics.ts:418 (step)                                                     |     – |     0 | medium   |
| D24 | Seeking at the history tip drops the pending authored pose                                                | packages/rapier/src/physics.ts:345 (physics seek listener)                                    |     – |     0 | medium   |
| D25 | Older stored seeks lose authored hold tracking after a voice finishes                                     | packages/rapier/src/physics.ts:295 (holdsAt)                                                  |     – |     0 | medium   |
| D26 | A rejected mix leaves a paging subscriber registered                                                      | packages/rapier/src/physics.ts:153 (physics)                                                  |     – |     0 | medium   |
| D27 | A store load can restore frames into a world closed during the load                                       | packages/rapier/src/store.ts:40 (physicsStore.load)                                           |     – |     0 | medium   |
| D28 | Loading several hours of frame records can exceed the argument limit                                      | packages/rapier/src/physics.ts:150 (restore)                                                  |     – |     0 | low      |
| D29 | Non-unit 3D facing keys produce incorrect intermediate rotation                                           | packages/rapier/src/channels.ts:60 (kinematic3.facing)                                        |     – |     0 | low      |
| D30 | A seek before the world voice was cued exposes the future world                                           | packages/rapier/src/physics.ts:353 (read)                                                     |     – |     0 | medium   |
| D31 | An impulse applied during world initialization can be applied again on the first step                     | packages/rapier/src/physics.ts:203 (world patch step)                                         |     – |     0 | medium   |
| D32 | Switching tape branches can reuse controls recorded on a different branch                                 | packages/rapier/src/physics.ts:387 (step)                                                     |     – |     0 | medium   |
| D33 | Recorded calls can refill the lifecycle log after close                                                   | packages/rapier/src/physics.ts:366 (call)                                                     |     – |     0 | medium   |
| D34 | Syncing at rate zero erases the pending velocity of an authored hold                                      | packages/rapier/src/physics.ts:320 (holdsAt)                                                  |     – |     0 | medium   |
| D35 | Reduced motion sends an infinite timestep to Rapier and skips body calls                                  | packages/rapier/src/physics.ts:202 (world patch step)                                         |     – |     0 | high     |
| D36 | A tag assigned the physics role only holds the displayed body                                             | packages/rapier/src/physics.ts:468 (Body.cue)                                                 |     – |     0 | medium   |
| D37 | A host branch discards frame samples needed when switching tape branches.                                 | packages/rapier/src/physics.ts:381 (step)                                                     |     – |     0 | medium   |
| D38 | A closed world continues to process later seeks.                                                          | packages/rapier/src/physics.ts:507 (close)                                                    |     – |     0 | medium   |
| D39 | Controls cued through the public mix are ignored.                                                         | packages/rapier/src/physics.ts:390 (step)                                                     |     – |     0 | medium   |
| D40 | The standalone driver loses frame records by wrapping an already wrapped store.                           | packages/rapier/src/physics.ts:129 (physics)                                                  |     – |     0 | medium   |
| D41 | Close retains body registries and the last held poses.                                                    | packages/rapier/src/physics.ts:508 (close)                                                    |     – |     0 | medium   |
| D42 | A failed collider attachment leaves a partially added body in the world.                                  | packages/rapier/src/world.ts:140 (applyLog)                                                   |     – |     0 | low      |
| D43 | A transport seek listener can read the previous world.                                                    | packages/rapier/src/physics.ts:334 (physics seek listener)                                    |     – |     0 | medium   |
| D44 | Inspecting the world subject through projections retains temporary Rapier worlds.                         | packages/rapier/src/physics.ts:201 (world step)                                               |     – |     0 | medium   |
| D45 | Replaying a long tape scans and allocates the entire remaining future every frame.                        | packages/rapier/src/tape.ts:11 (standOf)                                                      |     – |     0 | medium   |
| D46 | A refused close tears down physics while the mix stays registered                                         | packages/rapier/src/physics.ts:445 (close)                                                    |     4 |     3 | medium   |
| D47 | Physics left out of the debugger's list still picks up the debugger's default history when it has a store | packages/rapier/src/physics.ts:114 (physics)                                                  |     4 |     3 | medium   |
| D48 | Mismatched pose channels silently treat 2D torque as a 3D force                                           | packages/rapier/src/physics.ts:98 (physics)                                                   |     4 |     3 | medium   |
| D49 | A wrapped 3D World is accepted as a Rapier module and run as 2D                                           | packages/rapier/src/rapier.ts:163 (dimsOf)                                                    |     4 |     1 | medium   |
| D50 | Handing back a rotating body whose center of mass is offset gives it the wrong linear velocity            | packages/rapier/src/rapier.ts:98 (two.place), packages/rapier/src/rapier.ts:126 (three.place) |     4 |     2 | medium   |
| D51 | A store load still in flight can restore the future that a seek cut off                                   | packages/rapier/src/store.ts:45 (physicsStore.load)                                           |     4 |     3 | medium   |
| D52 | On a tape that implements only the public interface, branch changes can lose their recorded pushes        | packages/rapier/src/tape.ts:50 (madeSince)                                                    |     4 |     1 | medium   |
| D53 | A seek that lands between frames gives the previous authored pose the seek time                           | packages/rapier/src/physics.ts:283 (physics onSeek listener)                                  |     4 |     1 | medium   |
| D54 | Syncing paused physics grows its per-frame hold history without bound                                     | packages/rapier/src/physics.ts:385 (step)                                                     |     4 |     3 | medium   |
| D55 | The physics store drops scoped host input records that have nothing to do with physics                    | packages/rapier/src/store.ts:47 (physicsStore.load)                                           |     4 |     1 | low      |
| D56 | Reading the world from a control callback after a seek can step with stale controls                       | packages/rapier/src/physics.ts:304 (fresh)                                                    |     5 |     2 | medium   |
| D57 | Forking before the first world cue can leave a late-joined simulation without a driver                    | packages/rapier/src/physics.ts:320 (physics.step)                                             |     5 |     1 | medium   |
| D58 | A body created inside a recorded host call gets a different key on replay                                 | packages/rapier/src/physics.ts:392 (physics.body)                                             |     5 |     2 | medium   |
| D59 | A control push erases forces and torques added through Rapier                                             | packages/rapier/src/world.ts:230 (step)                                                       |     6 |     1 | medium   |
| D60 | A host call after a redo in the same frame fails to preserve the abandoned branch                         | packages/rapier/src/physics.ts:262 (tape observer)                                            |     6 |     1 | medium   |
| D61 | Replaying a host spawn disconnects the original body's controls                                           | packages/rapier/src/physics.ts:472 (physics.body)                                             |     7 |     5 | medium   |
| D62 | A closed physics mix retains every new authored pose voice                                                | packages/rapier/src/physics.ts:448 (physics.body)                                             |     7 |     2 | low      |
| D63 | Seeking with reduced motion drops fixed steps that played before the target                               | packages/rapier/src/physics.ts:204 (physics world patch step)                                 |     7 |     5 | medium   |
| D64 | A gridded mix loses its world on frames between grid marks                                                | packages/rapier/src/physics.ts:178 (physics world patch)                                      |     7 |     5 | medium   |
| D65 | Grid rounding assigns a step to a frame that never took it                                                | packages/rapier/src/physics.ts:397 (physics.step)                                             |     7 |     3 | medium   |
| D66 | Dropping a body after close forks the shared tape                                                         | packages/rapier/src/physics.ts:460 (physics.body)                                             |     7 |     2 | medium   |
| D67 | Switching back across the first world cue starts a replacement world                                      | packages/rapier/src/physics.ts:358 (physics.step)                                             |     7 |     1 | medium   |
| D68 | Mix mute destroys the native bodies of a running simulation                                               | packages/rapier/src/physics.ts:358 (physics.step)                                             |     7 |     4 | medium   |
| D69 | Setting the mix gain to zero makes the native world disappear                                             | packages/rapier/src/physics.ts:330 (physics.read)                                             |     7 |     2 | medium   |
| D70 | Deferred world creation reads later edits to the gravity option                                           | packages/rapier/src/physics.ts:120 (physics)                                                  |     8 |     1 | low      |
| D71 | Rapier body metadata copied from a Map loses its entries and its methods throw                            | packages/rapier/src/snapshot.ts:7 (snapshot)                                                  |     8 |     2 | medium   |
| D72 | Direct world edits can survive a seek through a later snapshot                                            | packages/rapier/src/world.ts:90 (copy)                                                        |     8 |     1 | low      |
| D73 | A throwing cue can leave an invisible body in the simulation                                              | packages/rapier/src/physics.ts:432 (physics.body)                                             |     8 |     1 | medium   |
| D74 | A negative mix rate leaves the world at the latest forward step instead of running it backward            | packages/rapier/src/physics.ts:198 (physics world patch step)                                 |     9 |     1 | medium   |
| D75 | Seeking to an earlier paused frame can show a world cued in a later frame                                 | packages/rapier/src/physics.ts:330 (physics read)                                             |     9 |     1 | medium   |
| D76 | A forward seek beyond the recorded run keeps applying a finished drive                                    | packages/rapier/src/physics.ts:196 (physics world patch step)                                 |    10 |     1 | medium   |
| D77 | A failed force or torque application leaves earlier pushes in the world                                   | packages/rapier/src/world.ts:218 (step)                                                       |    10 |     1 | low      |
| D78 | An unsuccessful store write drops frames needed for later seeks                                           | packages/rapier/src/physics.ts:401 (step)                                                     |    10 |     1 | medium   |
| D79 | A 3D half-turn can hand the body back spinning opposite to the authored turn                              | packages/rapier/src/rapier.ts:195 (spin)                                                      |    10 |     1 | low      |
| D80 | Replaying a host spawn after closing physics raises an asynchronous error                                 | packages/rapier/src/physics.ts:429 (physics.body)                                             |    11 |     1 | medium   |
| D81 | Stepping before the first sync can discard the first frame's force                                        | packages/rapier/src/physics.ts:362 (physics.step)                                             |    11 |     1 | low      |
