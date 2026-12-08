# core.time.clock: saturation

Repeated blind reviews of the area `core.time.clock` (3 files, 770 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.12. `skulkr scour report core.time.clock` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.25 |    $0.02 |     2.4 |
|   2 | codex  |        7 |   2 |       13 |   8 |   5 |       16.2 |    3.2 |    19.8% | $0.26 |    $0.04 |     2.4 |
|   3 | codex  |        8 |   2 |       15 |   8 |   3 |       22.1 |    7.1 |    22.4% | $0.26 |    $0.05 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       15 |       22.1 |    7.1 |    22.4% |       – |
| all sources | Chao2     |         3 |       15 |        3.0 |    7.1 |    22.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                             | where                                      | first | codex | severity |
|-----|------------------------------------------------------------------------------------|--------------------------------------------|------:|------:|----------|
| D1  | Inverting a shallow ramp ignores its acceleration                                  | src/engine/time/clock.ts:290 (timeWith)    |     1 |     3 | medium   |
| D2  | A ramp turning forward reports lower elapsed targets at its anchor                 | src/engine/time/clock.ts:282 (timeWith)    |     1 |     1 | medium   |
| D3  | Rebasing before a ramp's anchor starts the ramp early                              | src/engine/time/clock.ts:354 (rebaseWith)  |     1 |     1 | low      |
| D4  | Frozen state can step past a voice's end after a pause and keep-state seek         | src/engine/time/origin.ts:78 (keptEnd)     |     1 |     1 | medium   |
| D5  | An owner cued backward dates later child origins to its own start                  | src/engine/time/origin.ts:139 (originOf)   |     1 |     1 | medium   |
| D6  | A reversed owner maps an unreachable child time to negative infinity               | src/engine/time/owner.ts:65 (mixTime)      |     1 |     2 | medium   |
| D7  | A long-lived owner keeps every increasing child completion time                    | src/engine/time/owner.ts:45 (Holding.left) |     1 |     3 | medium   |
| D8  | Rising from a backdated fade can jump the fade-in weight                           | src/engine/time/clock.ts:101 (stalled)     |     1 |     2 | medium   |
| D9  | A backward loop can sample the end at an exact negative pass boundary              | src/engine/time/clock.ts:336 (phaseBefore) |     1 |     3 | low      |
| D10 | Reverse crossing history drops the backward leg of a ramp that turns forward       | src/engine/time/origin.ts:55 (pastRunBack) |     1 |     2 | medium   |
| D11 | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek     | src/engine/time/origin.ts:30 (leave)       |     1 |     3 | medium   |
| D12 | The inverse can miss the reachable endpoint of a ramp that comes to a stop.        | src/engine/time/clock.ts:284 (timeWith)    |     2 |     1 | medium   |
| D13 | Nested clocks can map an unreachable start to a finite mark.                       | src/engine/time/owner.ts:66 (mixTime)      |     2 |     1 | medium   |
| D14 | Resuming an owner can advance the fade of a child cued while the owner was paused. | src/engine/time/origin.ts:172 (startedAt)  |     3 |     1 | medium   |
| D15 | A seek can leave a stale backward crossing visible to a frozen subject.            | src/engine/time/origin.ts:31 (leave)       |     3 |     1 | low      |
