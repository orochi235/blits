# core.mix.refuse: saturation

Repeated blind reviews of the area `core.mix.refuse` (5 files, 778 lines) at the frozen commit
`05efc1fb97`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D17 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.25. `skulkr scour report core.mix.refuse` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.47 |    $0.12 |     2.1 |
|   2 | codex  |        5 |   3 |        7 |   5 |   2 |       10.1 |    3.1 |    30.9% | $0.53 |    $0.14 |     2.7 |
|   3 | codex  |        5 |   1 |        8 |   4 |   2 |       10.7 |    2.7 |    19.0% | $0.47 |    $0.18 |     2.1 |
|   4 | codex  |        3 |   0 |        8 |   4 |   1 |       10.3 |    2.3 |    20.2% | $0.55 |    $0.25 |     2.2 |
|   5 | codex  |        6 |   2 |       10 |   5 |   2 |       15.0 |    5.0 |    18.1% | $0.63 |    $0.27 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       18 |       49.5 |   31.5 |    34.7% |       – |
| all sources | Chao2     |         8 |       18 |        5.0 |   31.5 |    34.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                  | where                                             | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | An owner seek starts a pending child at the exact edge while running backward                                                           | src/engine/mix/hosts.ts:260 (handleHost)          |     – |     0 | medium   |
| D2  | Lanes miss history enabled through a shared transport                                                                                   | src/engine/mix/hosts.ts:119 (laneHost)            |     – |     0 | medium   |
| D3  | A nested probe can give a sharing patch's newly kept state to the wrong subject                                                         | src/engine/mix/hosts.ts:206 (stateful)            |     – |     0 | medium   |
| D4  | A handle seek can report an exact rebuild under an input-weighted owner                                                                 | src/engine/mix/hosts.ts:191 (seekDoubt)           |     – |     0 | medium   |
| D5  | An owner's weightOf reads a new subject and returns the current weight instead of the last probed weight                                | src/engine/mix/hosts.ts:272 (handleHost.weightOf) |     – |     0 | medium   |
| D6  | A patch can cancel its mix's booker during a read                                                                                       | src/engine/mix/hosts.ts:76 (book)                 |     – |     0 | medium   |
| D7  | Canceling the last booker can leave retired voices on the mix permanently                                                               | src/engine/mix/hosts.ts:71 (book, unhook)         |     – |     0 | low      |
| D8  | A nested probe can make a stateless lane signal look stateful                                                                           | src/engine/mix/hosts.ts:142 (laneHost.signal)     |     – |     0 | low      |
| D9  | A lane signal that throws after keeping state can stay on its lane                                                                      | src/engine/mix/hosts.ts:142 (laneHost.signal)     |     – |     0 | medium   |
| D10 | Seeking an owner leaves its weight signal's kept state in place yet seekDoubt reports the rebuild as exact                              | src/engine/mix/hosts.ts:216 (seekDoubt)           |     – |     0 | medium   |
| D11 | A lane weight signal can start keeping state without its first history snapshot being saved                                             | src/engine/mix/hosts.ts:142 (laneHost.signal)     |     – |     0 | medium   |
| D12 | The booker schedules child hits past a parent's known fade end                                                                          | src/engine/mix/hosts.ts:69 (book)                 |     – |     0 | medium   |
| D13 | A blend ignores a ball moved between probes, even for subjects inside both bounds                                                       | src/engine/mix/hosts.ts:124 (laneHost.signal)     |     – |     0 | medium   |
| D14 | Booking on a dropped mix creates a booker that can never run                                                                            | src/engine/mix/hosts.ts:43 (book)                 |     – |     0 | low      |
| D15 | Registering a booker can leave a ticker asleep past its first booking                                                                   | src/engine/mix/hosts.ts:74 (book)                 |     – |     0 | medium   |
| D16 | A role probe can return a rest value outside the channel's bounds                                                                       | src/engine/mix/probe.ts:81 (roleOf)               |     1 |     4 | medium   |
| D17 | Holding a custom class-valued channel aliases the pose returned to the host, so later holds mutate it                                   | src/engine/mix/held-poses.ts:65 (HeldPoses.hold)  |     1 |     5 | medium   |
| D18 | A role probe has side effects: it publishes weights and advances live voice records                                                     | src/engine/mix/probe.ts:83 (roleOf)               |     1 |     5 | medium   |
| D19 | Seeking within a grid cell can make the booker replay a hit that falls before the seek destination                                      | src/engine/mix/hosts.ts:68 (book)                 |     1 |     1 | medium   |
| D20 | A role-only probe evaluates voices outside the requested role and can throw because of them                                             | src/engine/mix/probe.ts:83 (roleOf)               |     2 |     1 | medium   |
| D21 | Lowering gain changes a mean's value before gain reaches zero, though a weighted average should be unaffected by a uniform weight scale | src/engine/mix/gain.ts:15 (setGain)               |     2 |     2 | medium   |
| D22 | The rest pose returned for a missing role depends on voices in an unrelated role                                                        | src/engine/mix/probe.ts:81 (roleOf)               |     2 |     1 | low      |
| D23 | Writing gain to a mix that has been dropped from its transport still changes that mix                                                   | src/engine/mix/gain.ts:12 (setGain)               |     3 |     2 | medium   |
| D24 | A role-only probe moves the tape's before-read boundary, so a read-only query changes later history behavior                            | src/engine/mix/probe.ts:12 (probe)                |     5 |     1 | medium   |
| D25 | Projected poses leave out the gain applied to the same live frame, so project(t) disagrees with the live pose                           | src/engine/mix/gain.ts:14 (setGain)               |     5 |     1 | medium   |
