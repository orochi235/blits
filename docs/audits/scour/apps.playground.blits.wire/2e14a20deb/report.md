# apps.playground.blits.wire: saturation

Repeated blind reviews of the area `apps.playground.blits.wire` (7 files, 754 lines) at the frozen commit
`2e14a20deb`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (8.5%). The next defect should cost about $0.27. `skulkr scour report apps.playground.blits.wire` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.37 |    $0.03 |     4.9 |
|   2 | codex  |        9 |   1 |       15 |   6 |   9 |       16.0 |    1.0 |     6.3% | $0.29 |    $0.04 |     2.2 |
|   3 | codex  |       11 |   1 |       16 |   5 |   3 |       18.8 |    2.8 |     8.9% | $0.25 |    $0.06 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       19 |       22.6 |    3.6 |     8.5% |       – |
| all sources | Chao2     |         8 |       19 |        3.0 |    3.6 |     8.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                             | where                                                                                                        | first | codex | severity |
|-----|------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Dragging an announced mark to a grouped item creates a wait that cannot resolve    | apps/playground/src/blits/wire.ts:76 (placed)                                                                |     – |     0 | medium   |
| D2  | Timing drags can create anchor cycles that make a voice fail to cue                | apps/playground/src/blits/wire.ts:109 (wired)                                                                |     – |     0 | medium   |
| D3  | Wiring one blend member to another installs a self-reference                       | apps/playground/src/blits/wire.ts:78 (placed)                                                                |     – |     0 | medium   |
| D4  | A timing wire can bind to a different voice with the same name.                    | apps/playground/src/blits/wire.ts:77 (placed)                                                                |     1 |     3 | medium   |
| D5  | A fit step and an item can overwrite each other's runtime faults                   | apps/playground/src/blits/cueGroups.ts:188 (cueAll)                                                          |     1 |     3 | low      |
| D6  | A nested span's parent-facing priority overwrites its own budget priority          | apps/playground/src/blits/cueGroups.ts:170 (cueAll)                                                          |     1 |     2 | medium   |
| D7  | Enabling a blend can turn a valid anchor into a self-wait and silence the blend    | apps/playground/src/blits/blend.ts:92 (setBlend)                                                             |     1 |     1 | medium   |
| D8  | Wiring a specific announcement can bind to a different announcement                | apps/playground/src/blits/wire.ts:115 (wired)                                                                |     1 |     3 | medium   |
| D9  | A voice cannot be wired to a host announcement with its own name                   | apps/playground/src/blits/wire.ts:76 (placed)                                                                |     1 |     3 | medium   |
| D10 | Wiring rejects a valid dependency with an independent any branch                   | apps/playground/src/blits/wire.ts:87 (placed)                                                                |     1 |     3 | medium   |
| D11 | Group and blend signal outputs bypass the ordinary voice weight check              | apps/playground/src/blits/cueGroups.ts:53 (groupSpecOf), apps/playground/src/blits/cueGroups.ts:217 (cueAll) |     1 |     1 | medium   |
| D12 | A wire cannot use an explicitly named score to reach another group                 | apps/playground/src/blits/wire.ts:80 (placed)                                                                |     1 |     1 | low      |
| D13 | A large loaded fit pipeline can abort the entire composition compile               | apps/playground/src/blits/fit.ts:23 (fitOf)                                                                  |     1 |     2 | low      |
| D14 | Live timing lets an any join answer while an unknown branch can still win          | apps/playground/src/blits/timingLive.ts:102 (lit)                                                            |     1 |     3 | medium   |
| D15 | Live timing keeps a latest query open when one candidate never reaches its mark    | apps/playground/src/blits/timingLive.ts:117 (lit)                                                            |     1 |     3 | medium   |
| D16 | Live timing's next resolver reuses marks that are already behind the running asker | apps/playground/src/blits/timingLive.ts:125 (lit)                                                            |     1 |     3 | medium   |
| D17 | Live timing applies owner-clock anchor offsets on the host clock                   | apps/playground/src/blits/timingLive.ts:98 (lit)                                                             |     1 |     2 | medium   |
| D18 | A user role can accidentally fold together with an unrelated blend.                | apps/playground/src/blits/cueGroups.ts:221 (cueAll / cueMembers)                                             |     2 |     1 | low      |
| D19 | A blend-wide cue error leaves other uncued members looking valid.                  | apps/playground/src/blits/cueGroups.ts:219 (cueMembers)                                                      |     3 |     1 | medium   |
