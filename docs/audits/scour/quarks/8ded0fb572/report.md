# quarks: saturation

Repeated blind reviews of the area `quarks` (6 files, 585 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (12.2%). The next defect should cost about $0.15. `skulkr scour report quarks` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.27 |    $0.02 |     2.1 |
|   2 | codex  |        9 |   2 |       14 |   7 |   7 |       15.8 |    1.8 |    11.1% | $0.21 |    $0.03 |     1.8 |
|   3 | codex  |       10 |   3 |       17 |   7 |   6 |       19.7 |    2.7 |    12.2% | $0.14 |    $0.04 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       17 |       19.7 |    2.7 |    12.2% |       – |
| all sources | Chao2     |         3 |       17 |        3.0 |    2.7 |    12.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                     | where                                                                                  | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | One subject's speed multiplier can change another system's unchanneled size                                | packages/quarks/src/drive.ts:167 (emit), packages/quarks/src/drive.ts:288 (write)      |     1 |     2 | medium   |
| D2  | A burst on a subject attached to two drivers goes to whichever writes first                                | packages/quarks/src/drive.ts:262 (write)                                               |     1 |     2 | medium   |
| D3  | An empty driver leaves its burst tag registered for the lifetime of the mix                                | packages/quarks/src/drive.ts:104 (drainers), packages/quarks/src/drive.ts:219 (detach) |     1 |     3 | low      |
| D4  | A null burst payload aborts the frame and discards valid bursts in the same drain                          | packages/quarks/src/drive.ts:258 (write)                                               |     1 |     2 | medium   |
| D5  | Dropping an emitter inside its position callback can still spawn particles and leave its generators scaled | packages/quarks/src/drive.ts:143 (emit), packages/quarks/src/drive.ts:288 (write)      |     1 |     3 | medium   |
| D6  | A failed probe can emit a queued burst using an incomplete pose                                            | packages/quarks/src/drive.ts:247 (write), packages/quarks/src/drive.ts:274 (write)     |     1 |     1 | medium   |
| D7  | A behavior that throws after particles are born leaves the emitted map short                               | packages/quarks/src/drive.ts:279 (write)                                               |     1 |     2 | medium   |
| D8  | Exact carry receives already-rounded capped frame time                                                     | packages/quarks/src/drive.ts:237 (write)                                               |     1 |     1 | low      |
| D9  | A sufficiently large finite rate makes exact carry loop forever                                            | packages/quarks/src/carry.ts:46 (Carry.take)                                           |     1 |     3 | low      |
| D10 | A finite product can permanently poison exact carry                                                        | packages/quarks/src/carry.ts:13 (twoProduct)                                           |     1 |     3 | low      |
| D11 | Dropping a source after removing its mix from a transport leaves emitters attached                         | packages/quarks/src/source.ts:76 (drop)                                                |     1 |     2 | medium   |
| D12 | A burst queued during emission can run in the current write                                                | packages/quarks/src/drive.ts:274 (write)                                               |     1 |     1 | medium   |
| D13 | The write API promises an empty first rate write even though elapsed time can already be owed.             | packages/quarks/src/drive.ts:66 (Driver.write)                                         |     2 |     1 | low      |
| D14 | Live capture stops checking the world-space prerequisite after attachment.                                 | packages/quarks/src/authored.ts:35 (capture)                                           |     2 |     2 | low      |
| D15 | A subject's position callback can observe a generator still scaled for the preceding subject.              | packages/quarks/src/drive.ts:142 (emit)                                                |     3 |     1 | medium   |
| D16 | Speed scaling can also change the particle's start rotation.                                               | packages/quarks/src/authored.ts:39 (Authored.capture)                                  |     3 |     1 | medium   |
| D17 | Drivers reject custom-only kits even when emission uses host rates or explicit bursts.                     | packages/quarks/src/drive.ts:112 (drive)                                               |     3 |     1 | medium   |
