# core.time.clock: saturation

Repeated blind reviews of the area `core.time.clock` (3 files, 770 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Stopped: D16 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.26. `skulkr scour report core.time.clock` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.25 |    $0.02 |     2.4 |
|   2 | codex  |        7 |   2 |       13 |   8 |   5 |       16.2 |    3.2 |    19.8% | $0.26 |    $0.04 |     2.4 |
|   3 | codex  |        8 |   2 |       15 |   8 |   3 |       22.1 |    7.1 |    22.4% | $0.26 |    $0.05 |     2.5 |
|   4 | codex  |        6 |   4 |       19 |  11 |   3 |       34.1 |   15.1 |    29.1% | $0.57 |    $0.07 |     5.6 |
|   5 | codex  |        7 |   4 |       23 |  12 |   6 |       32.6 |    9.6 |    24.6% | $0.50 |    $0.08 |     6.2 |
|   6 | codex  |        4 |   2 |       25 |  14 |   4 |       45.4 |   20.4 |    29.2% | $0.43 |    $0.09 |     4.3 |
|   7 | codex  |        5 |   1 |       26 |  14 |   4 |       47.0 |   21.0 |    26.6% | $0.49 |    $0.11 |     3.3 |
|   8 | codex  |        6 |   0 |       26 |  12 |   5 |       38.6 |   12.6 |    19.9% | $0.49 |    $0.13 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       14 |       26.8 |   12.8 |    25.4% |       – |
| all sources | Chao2     |         8 |       26 |        8.0 |   12.6 |    19.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                          | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|------------------------------------------------|------:|------:|----------|
| D1  | Inverting a shallow ramp ignores its acceleration                                        | src/engine/time/clock.ts:290 (timeWith)        |     1 |     3 | medium   |
| D2  | A ramp turning forward reports lower elapsed targets at its anchor                       | src/engine/time/clock.ts:282 (timeWith)        |     1 |     1 | medium   |
| D3  | Rebasing before a ramp's anchor starts the ramp early                                    | src/engine/time/clock.ts:354 (rebaseWith)      |     1 |     1 | low      |
| D4  | Frozen state can step past a voice's end after a pause and keep-state seek               | src/engine/time/origin.ts:78 (keptEnd)         |     1 |     1 | medium   |
| D5  | An owner cued backward dates later child origins to its own start                        | src/engine/time/origin.ts:139 (originOf)       |     1 |     1 | medium   |
| D6  | A reversed owner maps an unreachable child time to negative infinity                     | src/engine/time/owner.ts:65 (mixTime)          |     1 |     2 | medium   |
| D7  | A long-lived owner keeps every increasing child completion time                          | src/engine/time/owner.ts:45 (Holding.left)     |     1 |     3 | medium   |
| D8  | Rising from a backdated fade can jump the fade-in weight                                 | src/engine/time/clock.ts:101 (stalled)         |     1 |     3 | medium   |
| D9  | A backward loop can sample the end at an exact negative pass boundary                    | src/engine/time/clock.ts:336 (phaseBefore)     |     1 |     3 | low      |
| D10 | Reverse crossing history drops the backward leg of a ramp that turns forward             | src/engine/time/origin.ts:55 (pastRunBack)     |     1 |     2 | medium   |
| D11 | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek           | src/engine/time/origin.ts:30 (leave)           |     1 |     3 | medium   |
| D12 | The inverse can miss the reachable endpoint of a ramp that comes to a stop.              | src/engine/time/clock.ts:284 (timeWith)        |     2 |     1 | medium   |
| D13 | Nested clocks can map an unreachable start to a finite mark.                             | src/engine/time/owner.ts:66 (mixTime)          |     2 |     1 | medium   |
| D14 | Resuming an owner can advance the fade of a child cued while the owner was paused.       | src/engine/time/origin.ts:172 (startedAt)      |     3 |     4 | medium   |
| D15 | A seek can leave a stale backward crossing visible to a frozen subject.                  | src/engine/time/origin.ts:31 (leave)           |     3 |     2 | medium   |
| D16 | Pausing an owner can erase its child's last backward crossing                            | src/engine/time/origin.ts:214 (ownedRunBack)   |     4 |     5 | medium   |
| D17 | An endless patch receives a NaN phase when cued backward                                 | src/engine/time/clock.ts:386 (phaseBefore)     |     4 |     1 | medium   |
| D18 | A child fades late when its owner reverses into a remap plateau                          | src/engine/time/owner.ts:77 (mixTime)          |     4 |     5 | medium   |
| D19 | A pending child cannot start on a stationary remap plateau during reverse playback       | src/engine/time/owner.ts:233 (heading)         |     4 |     3 | medium   |
| D20 | A child running forward through two negative rates loses its freeze cutoff               | src/engine/time/origin.ts:176 (origin)         |     5 |     1 | medium   |
| D21 | An owner's keep-state seek across a child's end invents an earlier freeze cutoff         | src/engine/time/origin.ts:176 (origin)         |     5 |     1 | medium   |
| D22 | A same-frame owner seek can make a newly cued child's fade start too early               | src/engine/time/origin.ts:195 (ownerReadingAt) |     5 |     1 | medium   |
| D23 | A keep-state seek exactly to the freeze edge loses the earlier crossing                  | src/engine/time/origin.ts:87 (keptEnd)         |     5 |     2 | medium   |
| D24 | An owned, frozen, stateful voice loses the crossing time recorded by a keep-state seek   | src/engine/time/origin.ts:156 (origin)         |     6 |     1 | medium   |
| D25 | Trimming clock history changes the stagger origin of a subject that is first probed late | src/engine/time/origin.ts:47 (leave)           |     6 |     2 | medium   |
| D26 | A keep-state seek steps a voice that was already frozen at its cue                       | src/engine/time/origin.ts:95 (keptEnd)         |     7 |     1 | medium   |
