# core.mix.hosts: saturation

Repeated blind reviews of the area `core.mix.hosts` (2 files, 396 lines) at the frozen commit
`7b765c6369`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.28. `skulkr scour report core.mix.hosts` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.55 |    $0.28 |     3.3 |
|   2 | codex  |        4 |   3 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.64 |    $0.24 |     3.8 |
|   3 | codex  |        4 |   3 |        8 |   7 |   0 |       22.0 |   14.0 |    60.0% | $0.56 |    $0.22 |     3.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       13 |       24.3 |   11.3 |    44.1% |       – |
| all sources | Chao2     |         6 |       13 |        3.0 |   11.3 |    44.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                     | where                                             | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | An owner seek starts a pending child at the exact edge while running backward                              | src/engine/mix/hosts.ts:260 (handleHost)          |     – |     0 | medium   |
| D2  | Lanes miss history enabled through a shared transport                                                      | src/engine/mix/hosts.ts:119 (laneHost)            |     – |     0 | medium   |
| D3  | A nested probe can give a sharing patch's newly kept state to the wrong subject                            | src/engine/mix/hosts.ts:206 (stateful)            |     – |     0 | medium   |
| D4  | A handle seek can report an exact rebuild under an input-weighted owner                                    | src/engine/mix/hosts.ts:191 (seekDoubt)           |     2 |     1 | medium   |
| D5  | An owner's weightOf reads a new subject and returns the current weight instead of the last probed weight   | src/engine/mix/hosts.ts:272 (handleHost.weightOf) |     – |     0 | medium   |
| D6  | A patch can cancel its mix's booker during a read                                                          | src/engine/mix/hosts.ts:76 (book)                 |     1 |     3 | medium   |
| D7  | Canceling the last booker can leave retired voices on the mix permanently                                  | src/engine/mix/hosts.ts:71 (book, unhook)         |     1 |     1 | low      |
| D8  | A nested probe can make a stateless lane signal look stateful                                              | src/engine/mix/hosts.ts:142 (laneHost.signal)     |     2 |     1 | low      |
| D9  | A lane signal that throws after keeping state can stay on its lane                                         | src/engine/mix/hosts.ts:142 (laneHost.signal)     |     2 |     1 | medium   |
| D10 | Seeking an owner leaves its weight signal's kept state in place yet seekDoubt reports the rebuild as exact | src/engine/mix/hosts.ts:216 (seekDoubt)           |     3 |     1 | medium   |
| D11 | A lane weight signal can start keeping state without its first history snapshot being saved                | src/engine/mix/hosts.ts:142 (laneHost.signal)     |     3 |     1 | medium   |
| D12 | The booker schedules child hits past a parent's known fade end                                             | src/engine/mix/hosts.ts:69 (book)                 |     3 |     1 | medium   |
| D13 | A blend ignores a ball moved between probes, even for subjects inside both bounds                          | src/engine/mix/hosts.ts:124 (laneHost.signal)     |     – |     0 | medium   |
| D14 | Booking on a dropped mix creates a booker that can never run                                               | src/engine/mix/hosts.ts:43 (book)                 |     – |     0 | low      |
| D15 | Registering a booker can leave a ticker asleep past its first booking                                      | src/engine/mix/hosts.ts:74 (book)                 |     – |     0 | medium   |
