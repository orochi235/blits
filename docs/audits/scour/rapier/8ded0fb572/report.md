# rapier: saturation

Repeated blind reviews of the area `rapier` (7 files, 979 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.8%). The next defect should cost about $0.12. `skulkr scour report rapier` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       17 |  17 |       17 |  17 |   0 |          – |      – |        – | $0.42 |    $0.02 |     3.5 |
|   2 | codex  |       11 |   4 |       21 |  13 |   8 |       26.3 |    5.3 |    20.1% | $0.29 |    $0.03 |     3.0 |
|   3 | codex  |       16 |   5 |       26 |  13 |   7 |       34.0 |    8.0 |    18.8% | $0.41 |    $0.04 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       26 |       34.0 |    8.0 |    18.8% |       – |
| all sources | Chao2     |         3 |       26 |        3.0 |    8.0 |    18.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                                      | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | A fixed step can use controls sampled by an earlier frame that took no step           | packages/rapier/src/physics.ts:204 (world patch step)      |     1 |     3 | medium   |
| D2  | A body call between the midpoint and end of a step takes effect one step late         | packages/rapier/src/physics.ts:203 (world patch step)      |     1 |     3 | medium   |
| D3  | Replaying frames without taped calls replaces their recorded control samples          | packages/rapier/src/physics.ts:387 (step)                  |     1 |     2 | medium   |
| D4  | A paused frame overwrites the sample used by the last completed step                  | packages/rapier/src/physics.ts:418 (step)                  |     1 |     2 | medium   |
| D5  | Seeking at the history tip drops the pending authored pose                            | packages/rapier/src/physics.ts:345 (physics seek listener) |     1 |     1 | medium   |
| D6  | Older stored seeks lose authored hold tracking after a voice finishes                 | packages/rapier/src/physics.ts:295 (holdsAt)               |     1 |     3 | medium   |
| D7  | A rejected mix leaves a paging subscriber registered                                  | packages/rapier/src/physics.ts:153 (physics)               |     1 |     3 | medium   |
| D8  | A store load can restore frames into a world closed during the load                   | packages/rapier/src/store.ts:40 (physicsStore.load)        |     1 |     2 | medium   |
| D9  | Loading several hours of frame records can exceed the argument limit                  | packages/rapier/src/physics.ts:150 (restore)               |     1 |     3 | low      |
| D10 | Non-unit 3D facing keys produce incorrect intermediate rotation                       | packages/rapier/src/channels.ts:60 (kinematic3.facing)     |     1 |     2 | low      |
| D11 | A seek before the world voice was cued exposes the future world                       | packages/rapier/src/physics.ts:353 (read)                  |     1 |     1 | medium   |
| D12 | An impulse applied during world initialization can be applied again on the first step | packages/rapier/src/physics.ts:203 (world patch step)      |     1 |     1 | medium   |
| D13 | Switching tape branches can reuse controls recorded on a different branch             | packages/rapier/src/physics.ts:387 (step)                  |     1 |     1 | medium   |
| D14 | Recorded calls can refill the lifecycle log after close                               | packages/rapier/src/physics.ts:366 (call)                  |     1 |     3 | medium   |
| D15 | Syncing at rate zero erases the pending velocity of an authored hold                  | packages/rapier/src/physics.ts:320 (holdsAt)               |     1 |     1 | medium   |
| D16 | Reduced motion sends an infinite timestep to Rapier and skips body calls              | packages/rapier/src/physics.ts:202 (world patch step)      |     1 |     2 | high     |
| D17 | A tag assigned the physics role only holds the displayed body                         | packages/rapier/src/physics.ts:468 (Body.cue)              |     1 |     1 | medium   |
| D18 | A host branch discards frame samples needed when switching tape branches.             | packages/rapier/src/physics.ts:381 (step)                  |     2 |     2 | medium   |
| D19 | A closed world continues to process later seeks.                                      | packages/rapier/src/physics.ts:507 (close)                 |     2 |     1 | medium   |
| D20 | Controls cued through the public mix are ignored.                                     | packages/rapier/src/physics.ts:390 (step)                  |     2 |     1 | medium   |
| D21 | The standalone driver loses frame records by wrapping an already wrapped store.       | packages/rapier/src/physics.ts:129 (physics)               |     2 |     2 | medium   |
| D22 | Close retains body registries and the last held poses.                                | packages/rapier/src/physics.ts:508 (close)                 |     3 |     1 | medium   |
| D23 | A failed collider attachment leaves a partially added body in the world.              | packages/rapier/src/world.ts:140 (applyLog)                |     3 |     1 | low      |
| D24 | A transport seek listener can read the previous world.                                | packages/rapier/src/physics.ts:334 (physics seek listener) |     3 |     1 | medium   |
| D25 | Inspecting the world subject through projections retains temporary Rapier worlds.     | packages/rapier/src/physics.ts:201 (world step)            |     3 |     1 | medium   |
| D26 | Replaying a long tape scans and allocates the entire remaining future every frame.    | packages/rapier/src/tape.ts:11 (standOf)                   |     3 |     1 | medium   |
