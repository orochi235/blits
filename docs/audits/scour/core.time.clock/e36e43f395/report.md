# core.time.clock: saturation

Repeated blind reviews of the area `core.time.clock` (4 files, 770 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.29. `skulkr ledger report core.time.clock` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.25 |    $0.02 |     2.4 |
|   2 | codex  |        7 |   2 |       13 |   8 |   5 |       16.2 |    3.2 |    19.8% | $0.26 |    $0.04 |     2.4 |
|   3 | codex  |        8 |   2 |       15 |   8 |   3 |       22.1 |    7.1 |    22.4% | $0.26 |    $0.05 |     2.5 |
|   4 | codex  |        6 |   4 |       19 |  11 |   4 |       30.3 |   11.3 |    28.6% | $0.57 |    $0.07 |     5.6 |
|   5 | codex  |        7 |   4 |       23 |  12 |   7 |       31.2 |    8.2 |    24.4% | $0.50 |    $0.08 |     6.2 |
|   6 | codex  |        4 |   2 |       25 |  14 |   5 |       41.3 |   16.3 |    29.2% | $0.43 |    $0.09 |     4.3 |
|   7 | codex  |        5 |   1 |       26 |  14 |   5 |       42.8 |   16.8 |    26.6% | $0.49 |    $0.11 |     3.3 |
|   8 | codex  |        6 |   0 |       26 |  12 |   6 |       36.5 |   10.5 |    19.8% | $0.49 |    $0.13 |     3.3 |
|   9 | codex  |        3 |   3 |       29 |  15 |   6 |       45.7 |   16.7 |    24.4% | $0.36 |    $0.12 |     2.6 |
|  10 | codex  |        4 |   3 |       32 |  17 |   7 |       50.6 |   18.6 |    26.0% | $0.31 |    $0.12 |     2.2 |
|  11 | codex  |        4 |   2 |       33 |  17 |   7 |       51.8 |   18.8 |    24.9% | $0.42 |    $0.13 |     3.1 |
|  12 | codex  |        2 |   0 |       33 |  17 |   6 |       55.1 |   22.1 |    24.6% | $0.52 |    $0.15 |     3.4 |
|  13 | codex  |        3 |   1 |       34 |  17 |   7 |       53.1 |   19.1 |    23.4% | $0.45 |    $0.16 |     3.0 |
|  14 | codex  |        4 |   2 |       36 |  18 |   8 |       54.8 |   18.8 |    23.4% | $0.42 |    $0.16 |     3.1 |
|  15 | codex  |        3 |   2 |       38 |  20 |   8 |       61.3 |   23.3 |    25.6% | $0.59 |    $0.17 |     4.2 |
|  16 | codex  |        2 |   0 |       38 |  19 |   9 |       56.8 |   18.8 |    23.8% | $0.47 |    $0.18 |     3.1 |
|  17 | codex  |        3 |   1 |       39 |  19 |   9 |       57.9 |   18.9 |    23.0% | $0.45 |    $0.19 |     2.9 |
|  18 | codex  |        3 |   2 |       41 |  21 |   8 |       67.0 |   26.0 |    24.8% | $0.57 |    $0.19 |     3.8 |
|  19 | codex  |        3 |   1 |       42 |  21 |   9 |       65.2 |   23.2 |    23.9% | $0.54 |    $0.20 |     3.5 |
|  20 | codex  |        4 |   3 |       45 |  24 |   9 |       75.4 |   30.4 |    26.2% | $0.58 |    $0.20 |     3.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        7 |       10.3 |    3.3 |    41.7% |       – |
| all sources | Chao2     |        20 |       45 |       20.0 |   30.4 |    26.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                   | where                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | Inverting a shallow ramp ignores its acceleration                                        | src/engine/time/clock.ts:290 (timeWith)            |     1 |     3 | medium   |
| D2  | A ramp turning forward reports lower elapsed targets at its anchor                       | src/engine/time/clock.ts:282 (timeWith)            |     1 |     1 | medium   |
| D3  | Rebasing before a ramp's anchor starts the ramp early                                    | src/engine/time/clock.ts:354 (rebaseWith)          |     1 |     1 | low      |
| D4  | Frozen state can step past a voice's end after a pause and keep-state seek               | src/engine/time/origin.ts:78 (keptEnd)             |     1 |     1 | medium   |
| D5  | An owner cued backward dates later child origins to its own start                        | src/engine/time/origin.ts:139 (originOf)           |     1 |     1 | medium   |
| D6  | A reversed owner maps an unreachable child time to negative infinity                     | src/engine/time/owner.ts:65 (mixTime)              |     1 |     2 | medium   |
| D7  | A long-lived owner keeps every increasing child completion time                          | src/engine/time/owner.ts:45 (Holding.left)         |     1 |     3 | medium   |
| D8  | Rising from a backdated fade can jump the fade-in weight                                 | src/engine/time/clock.ts:101 (stalled)             |     1 |     2 | medium   |
| D9  | A backward loop can sample the end at an exact negative pass boundary                    | src/engine/time/clock.ts:336 (phaseBefore)         |     1 |     3 | low      |
| D10 | Reverse crossing history drops the backward leg of a ramp that turns forward             | src/engine/time/origin.ts:55 (pastRunBack)         |     1 |     2 | medium   |
| D11 | Dropping an intermediate clock loses the freeze cutoff after a keep-state seek           | src/engine/time/origin.ts:30 (leave)               |     1 |     3 | medium   |
| D12 | The inverse can miss the reachable endpoint of a ramp that comes to a stop.              | src/engine/time/clock.ts:284 (timeWith)            |     2 |     1 | medium   |
| D13 | Nested clocks can map an unreachable start to a finite mark.                             | src/engine/time/owner.ts:66 (mixTime)              |     2 |     1 | medium   |
| D14 | Resuming an owner can advance the fade of a child cued while the owner was paused.       | src/engine/time/origin.ts:172 (startedAt)          |     3 |     4 | medium   |
| D15 | A seek can leave a stale backward crossing visible to a frozen subject.                  | src/engine/time/origin.ts:31 (leave)               |     3 |     2 | medium   |
| D16 | Pausing an owner can erase its child's last backward crossing                            | src/engine/time/origin.ts:214 (ownedRunBack)       |     4 |     5 | medium   |
| D17 | An endless patch receives a NaN phase when cued backward                                 | src/engine/time/clock.ts:386 (phaseBefore)         |     4 |     1 | medium   |
| D18 | A child fades late when its owner reverses into a remap plateau                          | src/engine/time/owner.ts:77 (mixTime)              |     4 |     5 | medium   |
| D19 | A pending child cannot start on a stationary remap plateau during reverse playback       | src/engine/time/owner.ts:233 (heading)             |     4 |     3 | medium   |
| D20 | A child running forward through two negative rates loses its freeze cutoff               | src/engine/time/origin.ts:176 (origin)             |     5 |     1 | medium   |
| D21 | An owner's keep-state seek across a child's end invents an earlier freeze cutoff         | src/engine/time/origin.ts:176 (origin)             |     5 |     1 | medium   |
| D22 | A same-frame owner seek can make a newly cued child's fade start too early               | src/engine/time/origin.ts:195 (ownerReadingAt)     |     5 |     1 | medium   |
| D23 | A keep-state seek exactly to the freeze edge loses the earlier crossing                  | src/engine/time/origin.ts:87 (keptEnd)             |     5 |     2 | medium   |
| D24 | An owned, frozen, stateful voice loses the crossing time recorded by a keep-state seek   | src/engine/time/origin.ts:156 (origin)             |     6 |     1 | medium   |
| D25 | Trimming clock history changes the stagger origin of a subject that is first probed late | src/engine/time/origin.ts:47 (leave)               |     6 |     2 | medium   |
| D26 | A keep-state seek steps a voice that was already frozen at its cue                       | src/engine/time/origin.ts:95 (keptEnd)             |     7 |     1 | medium   |
| D27 | The motion history horizon misses older child clocks an owner revisits between syncs     | src/engine/time/history-range.ts:10 (elapsedRange) |     9 |     5 | medium   |
| D28 | Old-store control restore throws before the first retained stint                         | src/engine/time/old-clocks.ts:57 (stintsGiven)     |     9 |     1 | medium   |
| D29 | A later backdated fade can read a fade-in stall that was already discarded               | src/engine/time/clock.ts:122 (stalled)             |     9 |     2 | medium   |
| D30 | Restored legacy rate changes are treated as seek barriers                                | src/engine/time/old-clocks.ts:121 (stintsLeft)     |    10 |     1 | medium   |
| D31 | A turning ramp can miss a mark exactly at its reachable peak                             | src/engine/time/clock.ts:351 (timeWith)            |    10 |     4 | medium   |
| D32 | Legacy clock migration loses the elapsed cutoff of a trimmed keep-state seek             | src/engine/time/old-clocks.ts:115 (stintsLeft)     |    10 |     2 | low      |
| D33 | A second fade-out can raise the voice's weight                                           | src/engine/time/clock.ts:167 (envelope)            |    11 |     1 | medium   |
| D34 | Legacy clock conversion overwrites the saved time of a rebuild                           | src/engine/time/old-clocks.ts:80 (stintsGiven)     |    11 |     3 | medium   |
| D35 | The motion history range can put its lower bound past an arc child's held position       | src/engine/time/history-range.ts:22 (elapsedRange) |    13 |     1 | medium   |
| D36 | A ramp can report no forward crossing at the very time its clock reaches the target      | src/engine/time/clock.ts:397 (crossingWith)        |    14 |     1 | low      |
| D37 | Legacy owned clock conversion makes later rate writes visible to earlier history reads   | src/engine/time/old-clocks.ts:74 (stintsGiven)     |    14 |     1 | low      |
| D38 | Restored 2.0.0 owned voices lose their state-preserving seeks                            | src/engine/time/old-clocks.ts:91 (stintsGiven)     |    15 |     5 | medium   |
| D39 | A history length change leaves a motion's cached history range stale                     | src/engine/time/history-range.ts:34 (leastRead)    |    15 |     3 | low      |
| D40 | Rebasing a ramp to rest can make its exact endpoint unreachable                          | src/engine/time/clock.ts:434 (rebaseWith)          |    17 |     1 | medium   |
| D41 | A fade backdated before a recovery starts still inherits that recovery's attenuation     | src/engine/time/clock.ts:155 (envelope)            |    18 |     2 | medium   |
| D42 | A fade-in and a recovery discard the easing curve's endpoint                             | src/engine/time/clock.ts:97 (fadeInAt)             |    18 |     1 | low      |
| D43 | A completed step fade keeps a frozen mix from going inert                                | src/engine/time/clock.ts:114 (envelopeClimbs)      |    19 |     1 | low      |
| D44 | Legacy owned clocks can inherit the date of a superseded write                           | src/engine/time/old-clocks.ts:100 (keyOf)          |    20 |     1 | medium   |
| D45 | Contiguous fade stalls grow the stall list indefinitely                                  | src/engine/time/stalls.ts:21 (stalled)             |    20 |     1 | low      |
| D46 | Opening a held arc enter can discard motion history still visible in the hold            | src/engine/time/history-range.ts:29 (leastRead)    |    20 |     1 | medium   |
