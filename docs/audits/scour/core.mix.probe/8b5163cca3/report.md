# core.mix.probe: saturation

Repeated blind reviews of the area `core.mix.probe` (7 files, 937 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next defect would cost about $0.54, over the limit of $0.41 (4× the $0.10 going rate). The next defect should cost about $0.54. `skulkr ledger report core.mix.probe` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.40 |    $0.20 |     2.6 |
|   2 | codex  |        3 |   1 |        3 |   1 |   2 |        3.1 |    0.1 |     4.0% | $0.29 |    $0.23 |     1.8 |
|   3 | codex  |        3 |   1 |        4 |   2 |   0 |        4.7 |    0.7 |    12.5% | $0.43 |    $0.28 |     2.9 |
|   4 | codex  |        4 |   4 |        8 |   6 |   0 |       19.3 |   11.3 |    44.1% | $0.79 |    $0.24 |     4.3 |
|   5 | codex  |        4 |   2 |       10 |   6 |   2 |       17.2 |    7.2 |    32.1% | $0.73 |    $0.26 |     4.1 |
|   6 | codex  |        3 |   2 |       12 |   7 |   3 |       18.8 |    6.8 |    31.5% | $0.95 |    $0.30 |     5.6 |
|   7 | codex  |        3 |   0 |       12 |   6 |   2 |       19.7 |    7.7 |    24.5% | $0.66 |    $0.35 |     4.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        8 |       11.0 |    3.0 |    21.4% |       – |
| all sources | Chao2     |        12 |       22 |        7.0 |   13.9 |    22.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                  | where                                                                         | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------|------:|------:|----------|
| D1  | An owner seek starts a pending child at the exact edge while running backward                                                           | src/engine/mix/hosts.ts:260 (handleHost)                                      |     – |     0 | medium   |
| D2  | Lanes miss history enabled through a shared transport                                                                                   | src/engine/mix/hosts.ts:119 (laneHost)                                        |     – |     0 | medium   |
| D3  | A nested probe can give a sharing patch's newly kept state to the wrong subject                                                         | src/engine/mix/hosts.ts:206 (stateful)                                        |     – |     0 | medium   |
| D4  | A handle seek can report an exact rebuild under an input-weighted owner                                                                 | src/engine/mix/hosts.ts:191 (seekDoubt)                                       |     – |     0 | medium   |
| D5  | An owner's weightOf reads a new subject and returns the current weight instead of the last probed weight                                | src/engine/mix/hosts.ts:272 (handleHost.weightOf)                             |     – |     0 | medium   |
| D6  | A patch can cancel its mix's booker during a read                                                                                       | src/engine/mix/hosts.ts:76 (book)                                             |     – |     0 | medium   |
| D7  | Canceling the last booker can leave retired voices on the mix permanently                                                               | src/engine/mix/hosts.ts:71 (book, unhook)                                     |     – |     0 | low      |
| D8  | A nested probe can make a stateless lane signal look stateful                                                                           | src/engine/mix/hosts.ts:142 (laneHost.signal)                                 |     – |     0 | low      |
| D9  | A lane signal that throws after keeping state can stay on its lane                                                                      | src/engine/mix/hosts.ts:142 (laneHost.signal)                                 |     – |     0 | medium   |
| D10 | Seeking an owner leaves its weight signal's kept state in place yet seekDoubt reports the rebuild as exact                              | src/engine/mix/hosts.ts:216 (seekDoubt)                                       |     – |     0 | medium   |
| D11 | A lane weight signal can start keeping state without its first history snapshot being saved                                             | src/engine/mix/hosts.ts:142 (laneHost.signal)                                 |     – |     0 | medium   |
| D12 | The booker schedules child hits past a parent's known fade end                                                                          | src/engine/mix/hosts.ts:69 (book)                                             |     – |     0 | medium   |
| D13 | A blend ignores a ball moved between probes, even for subjects inside both bounds                                                       | src/engine/mix/hosts.ts:124 (laneHost.signal)                                 |     – |     0 | medium   |
| D14 | Booking on a dropped mix creates a booker that can never run                                                                            | src/engine/mix/hosts.ts:43 (book)                                             |     – |     0 | low      |
| D15 | Registering a booker can leave a ticker asleep past its first booking                                                                   | src/engine/mix/hosts.ts:74 (book)                                             |     – |     0 | medium   |
| D16 | A role probe can return a rest value outside the channel's bounds                                                                       | src/engine/mix/probe.ts:81 (roleOf)                                           |     – |     0 | medium   |
| D17 | Holding a custom class-valued channel aliases the pose returned to the host, so later holds mutate it                                   | src/engine/mix/held-poses.ts:65 (HeldPoses.hold)                              |     – |     0 | medium   |
| D18 | A role probe has side effects: it publishes weights and advances live voice records                                                     | src/engine/mix/probe.ts:83 (roleOf)                                           |     – |     0 | medium   |
| D19 | Seeking within a grid cell can make the booker replay a hit that falls before the seek destination                                      | src/engine/mix/hosts.ts:68 (book)                                             |     – |     0 | medium   |
| D20 | A role-only probe evaluates voices outside the requested role and can throw because of them                                             | src/engine/mix/probe.ts:83 (roleOf)                                           |     – |     0 | medium   |
| D21 | Lowering gain changes a mean's value before gain reaches zero, though a weighted average should be unaffected by a uniform weight scale | src/engine/mix/gain.ts:15 (setGain)                                           |     – |     0 | medium   |
| D22 | The rest pose returned for a missing role depends on voices in an unrelated role                                                        | src/engine/mix/probe.ts:81 (roleOf)                                           |     – |     0 | low      |
| D23 | Writing gain to a mix that has been dropped from its transport still changes that mix                                                   | src/engine/mix/gain.ts:12 (setGain)                                           |     – |     0 | medium   |
| D24 | A role-only probe moves the tape's before-read boundary, so a read-only query changes later history behavior                            | src/engine/mix/probe.ts:12 (probe)                                            |     – |     0 | medium   |
| D25 | Projected poses leave out the gain applied to the same live frame, so project(t) disagrees with the live pose                           | src/engine/mix/gain.ts:14 (setGain)                                           |     – |     0 | medium   |
| D26 | Touch cannot invalidate only the undefined subject                                                                                      | src/engine/mix/touch.ts:12 (touch), src/engine/mix/mixer.ts:814 (Mixer.touch) |     – |     0 | low      |
| D27 | Touch misses cached deltas when a voice has just stopped sharing records                                                                | src/engine/mix/touch.ts:20 (touch)                                            |     – |     0 | medium   |
| D28 | Touch leaves the old tape branch active after a seek back                                                                               | src/engine/mix/touch.ts:28 (touch)                                            |     – |     0 | medium   |
| D29 | Touch can refresh a declared host field without preserving the new reading                                                              | src/engine/mix/touch.ts:11 (touch)                                            |     – |     0 | medium   |
| D30 | Touching one subject discards other subjects' blend readings                                                                            | src/engine/mix/touch.ts:11 (touch)                                            |     – |     0 | medium   |
| D31 | A subject touch can fix a new voice's target before that voice's first probe                                                            | src/engine/mix/touch.ts:25 (touch)                                            |     – |     0 | medium   |
| D32 | A subject touch can rewrite the recorded host input of a subject that was not touched                                                   | src/engine/mix/touch.ts:13 (touch)                                            |     – |     0 | medium   |
| D33 | Rest-only role probes let channel callbacks mutate the mix                                                                              | src/engine/mix/probe.ts:24 (probe)                                            |     1 |     3 | medium   |
| D34 | An aside can make atRest reuse a pose from a probe that failed                                                                          | src/engine/mix/probe.ts:72 (probe)                                            |     1 |     3 | medium   |
| D35 | Dropping a sibling mix can rewind a live role probe                                                                                     | src/engine/mix/probe.ts:26 (probe)                                            |     2 |     1 | medium   |
| D36 | Pre-sync probes permanently register transient primitive subjects for debugging                                                         | src/engine/mix/probe.ts:70 (probe)                                            |     3 |     1 | low      |
| D37 | Changing gain makes an otherwise readable past time require history                                                                     | src/engine/mix/gain.ts:24 (setGain)                                           |     4 |     3 | medium   |
| D38 | A role probe can publish a nested probe on the live mix                                                                                 | src/engine/mix/probe.ts:24 (probe)                                            |     4 |     3 | medium   |
| D39 | A nested probe can make a tween discard a stretch needed for history                                                                    | src/engine/mix/probe.ts:35 (probe)                                            |     4 |     2 | medium   |
| D40 | A cue made while enumerating a pull is recorded as coming after the read                                                                | src/engine/mix/probe.ts:137 (pull)                                            |     4 |     2 | medium   |
| D41 | Adding a booker closes the earlier projection window without history                                                                    | src/engine/mix/hosts.ts:97 (book)                                             |     5 |     1 | medium   |
| D42 | A cached pose drops channels whose merge explicitly produced undefined                                                                  | src/engine/mix/held-poses.ts:65 (HeldPoses.hold)                              |     5 |     1 | low      |
| D43 | A held probe can keep the weight a signal read before its patch stepped                                                                 | src/engine/mix/held-poses.ts:106 (keepable)                                   |     6 |     1 | medium   |
| D44 | A retired motion handle hides history that its patch still has for the subject                                                          | src/engine/mix/hosts.ts:437 (handleHost.read)                                 |     6 |     1 | medium   |
