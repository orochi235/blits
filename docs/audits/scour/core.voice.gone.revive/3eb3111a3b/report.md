# core.voice.gone.revive: saturation

Repeated blind reviews of the area `core.voice.gone.revive` (1 file, 484 lines) at the frozen commit
`3eb3111a3b`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Stopped: fewer than 1 defect per thousand lines estimated unseen (0.86). The next defect should cost about $1.29. `skulkr scour report core.voice.gone.revive` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   2 |        3 |   3 |   0 |          – |      – |        – | $0.42 |    $0.14 |     2.7 |
|   2 | codex  |        2 |   0 |        4 |   3 |   1 |        4.8 |    0.8 |    36.0% | $0.35 |    $0.19 |     4.4 |
|   3 | codex  |        4 |   1 |        6 |   3 |   3 |        7.0 |    1.0 |    16.7% | $0.38 |    $0.19 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |        8 |        8.4 |    0.4 |     6.9% |       – |
| all sources | Chao2     |         6 |        8 |        3.0 |    0.4 |     6.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                               | where                                                                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Paging a voice loses released motion runs still needed for rewind                                    | src/engine/voice/gone/revive.ts:132 (packVoice)                                                    |     – |     0 | high     |
| D2  | Paging loses changes queued for subjects that have never been probed                                 | src/engine/voice/gone/revive.ts:137 (packVoice)                                                    |     – |     0 | medium   |
| D3  | Paged voices lose the frame time at which a backdated departure was decided                          | src/engine/voice/gone/revive.ts:121 (pageVoice)                                                    |     – |     0 | medium   |
| D4  | Repeated paging accumulates finalizer registrations on a retained handle                             | src/engine/voice/gone/revive.ts:82 (Outs.add)                                                      |     – |     0 | medium   |
| D5  | Paging a retired voice loses step-send counts still held in memory                                   | src/engine/voice/gone/revive.ts:139 (packVoice)                                                    |     – |     0 | medium   |
| D6  | A revived voice uses retirement-time band state for earlier frames                                   | src/engine/voice/gone/revive.ts:139 (packVoice)                                                    |     – |     0 | medium   |
| D7  | Paging a retired voice can remove release history from a patch that still plays                      | src/engine/voice/gone/revive.ts:129 (pageVoice)                                                    |     – |     0 | medium   |
| D8  | The missing paged voice check skips an earlier paused frame at the retirement timestamp              | src/engine/voice/gone/revive.ts:106 (Outs.missing)                                                 |     – |     0 | medium   |
| D9  | A revived pending voice loses live updates to its start anchor                                       | src/engine/voice/gone/revive.ts:248 (reviveVoice)                                                  |     – |     0 | medium   |
| D10 | A revived voice asks for stagger answers it already gave                                             | src/engine/voice/gone/revive.ts:162 (packVoice)                                                    |     1 |     2 | medium   |
| D11 | Paging an earlier voice can save a later voice's motion run in its place.                            | src/engine/voice/gone/revive.ts:179 (packVoice)                                                    |     2 |     1 | medium   |
| D12 | Paging a revived motion voice again can omit the release history of a subject dropped after revival. | src/engine/voice/gone/revive.ts:137 (pageVoice), src/engine/voice/gone/revive.ts:253 (reviveVoice) |     – |     0 | medium   |
| D13 | Revived voices lose their explicit spatial bounds.                                                   | src/engine/voice/gone/revive.ts:266 (reviveVoice)                                                  |     – |     0 | medium   |
| D14 | Revived motion patches lose their channel's geometry.                                                | src/engine/voice/gone/revive.ts:265 (reviveVoice)                                                  |     – |     0 | medium   |
| D15 | Whole-voice paging drops the remaining send log of a departed subject.                               | src/engine/voice/gone/revive.ts:163 (pageSends)                                                    |     – |     0 | medium   |
| D16 | Revival can split a motion patch that two voices originally shared.                                  | src/engine/voice/gone/revive.ts:264 (reviveVoice)                                                  |     – |     0 | medium   |
| D17 | A revived voice that stays done can no longer archive new subject releases.                          | src/engine/voice/gone/revive.ts:315 (reviveVoice)                                                  |     – |     0 | medium   |
| D18 | Seeking into a revived voice throws when its archived control log is immutable.                      | src/engine/voice/gone/revive.ts:299 (reviveVoice)                                                  |     – |     0 | medium   |
| D19 | Reviving a voice can overwrite a live voice's motion run.                                            | src/engine/voice/gone/revive.ts:359 (reviveVoice)                                                  |     3 |     1 | medium   |
| D20 | A revived replacement loses the velocity loan for an unread subject.                                 | src/engine/voice/gone/revive.ts:217 (packVoice)                                                    |     – |     0 | medium   |
| D21 | Two staged revivals using the same idle motion patch overwrite each other's runs.                    | src/engine/voice/gone/revive.ts:353 (reviveVoice), src/engine/voice/gone/revive.ts:461 (install)   |     1 |     2 | medium   |
| D22 | Paging forgets a target predicate's cached rejection.                                                | src/engine/voice/gone/revive.ts:245 (packVoice)                                                    |     1 |     2 | medium   |
| D23 | Paging a revived motion can save runs that a subject drop already removed.                           | src/engine/voice/gone/revive.ts:466 (reviveVoice)                                                  |     3 |     1 | medium   |
