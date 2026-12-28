# core.voice.due: saturation

Repeated blind reviews of the area `core.voice.due` (2 files, 815 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: the next defect would cost about $0.45, over the limit of $0.41 (4× the $0.10 going rate). The next defect should cost about $0.45. `skulkr ledger report core.voice.due` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.29 |    $0.07 |     2.0 |
|   2 | codex  |        3 |   0 |        4 |   1 |   3 |        4.1 |    0.1 |     2.0% | $0.25 |    $0.14 |     1.4 |
|   3 | codex  |        4 |   2 |        6 |   3 |   1 |        7.0 |    1.0 |    20.5% | $0.40 |    $0.16 |     2.4 |
|   4 | codex  |        3 |   3 |        9 |   6 |   1 |       14.6 |    5.6 |    38.6% | $0.46 |    $0.16 |     2.7 |
|   5 | codex  |        2 |   1 |       10 |   6 |   2 |       17.2 |    7.2 |    32.1% | $0.32 |    $0.17 |     1.6 |
|   6 | codex  |        2 |   1 |       11 |   6 |   3 |       16.0 |    5.0 |    27.8% | $0.43 |    $0.19 |     2.2 |
|   7 | codex  |        4 |   2 |       13 |   6 |   5 |       16.1 |    3.1 |    21.3% | $0.49 |    $0.20 |     2.4 |
|   8 | codex  |        2 |   0 |       13 |   5 |   5 |       15.2 |    2.2 |    16.2% | $0.37 |    $0.23 |     2.3 |
|   9 | codex  |        3 |   2 |       15 |   7 |   5 |       19.4 |    4.4 |    22.0% | $0.39 |    $0.23 |     2.4 |
|  10 | codex  |        4 |   1 |       16 |   8 |   3 |       25.6 |    9.6 |    23.8% | $0.46 |    $0.24 |     2.4 |
|  11 | codex  |        2 |   2 |       18 |  10 |   3 |       33.2 |   15.2 |    28.6% | $0.31 |    $0.23 |     1.9 |
|  12 | codex  |        1 |   1 |       19 |  11 |   3 |       37.5 |   18.5 |    30.8% | $0.38 |    $0.24 |     2.6 |
|  13 | codex  |        2 |   1 |       20 |  11 |   4 |       34.0 |   14.0 |    28.8% | $0.29 |    $0.24 |     2.0 |
|  14 | codex  |        3 |   1 |       21 |  10 |   6 |       28.7 |    7.7 |    23.5% | $0.42 |    $0.25 |     3.2 |
|  15 | codex  |        2 |   1 |       22 |  11 |   5 |       33.3 |   11.3 |    25.2% | $0.54 |    $0.26 |     3.7 |
|  16 | codex  |        3 |   1 |       23 |  11 |   6 |       32.5 |    9.5 |    23.3% | $0.37 |    $0.27 |     2.5 |
|  17 | codex  |        1 |   0 |       23 |  10 |   7 |       29.7 |    6.7 |    20.4% | $0.39 |    $0.28 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         7 |        7 |        7.4 |    0.4 |     8.6% |       – |
| all sources | Chao2     |        24 |       44 |       17.0 |   32.4 |    34.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                            | where                                                                    | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------|------:|------:|----------|
| D1  | The due heap retains replaced voices until their original fade would have ended                                                                   | src/engine/voice/due.ts:172 (DueQueue.prune)                             |     – |     0 | medium   |
| D2  | An explicit infinite start can become the next sync's time                                                                                        | src/engine/voice/cue.ts:91 (cue)                                         |     – |     0 | low      |
| D3  | A replacement can remove the previous voice before its own scheduled start                                                                        | src/engine/voice/cue.ts:59 (cue)                                         |     – |     0 | medium   |
| D4  | A patch can pass kit validation on an inherited property and then crash constructing the voice                                                    | src/engine/voice/cue.ts:129 (fitsKit)                                    |     – |     0 | low      |
| D5  | An unsuccessful cue can reconfigure a spring already playing in another mix                                                                       | src/engine/voice/cue.ts:227 (playable)                                   |     – |     0 | medium   |
| D6  | An owned cue enters live at the exact start of a backward-running owner clock                                                                     | src/engine/voice/cue.ts:66 (cue)                                         |     – |     0 | medium   |
| D7  | The due queue retains an entire retired batch after a mix settles.                                                                                | src/engine/voice/due.ts:81 (DueQueue.takeEvery)                          |     – |     0 | medium   |
| D8  | A completed rate ramp keeps a frozen voice due on every frame.                                                                                    | src/engine/voice/due.ts:221 (dueOf)                                      |     – |     0 | medium   |
| D9  | Reusing a cue spec changes which new subjects an existing voice reaches.                                                                          | src/engine/voice/cue.ts:31 (cue)                                         |     – |     0 | medium   |
| D10 | A blend can leave its first member running when a later member's anchor is refused.                                                               | src/engine/voice/cue.ts:187 (checkPatch)                                 |     – |     0 | medium   |
| D11 | Replaying a blend cue leaves its members out of state sharing                                                                                     | src/engine/voice/cue.ts:306 (recue)                                      |     – |     0 | medium   |
| D12 | Replaying a backward-running owner's cue can strand its child that starts at zero                                                                 | src/engine/voice/cue.ts:287 (startsAtCue)                                |     – |     0 | low      |
| D13 | A replayed sleeping cue can stay pending forever                                                                                                  | src/engine/voice/cue.ts:306 (recue)                                      |     – |     0 | medium   |
| D14 | Canceled future cues keep their voice graphs in the due heap until their old start time                                                           | src/engine/voice/due.ts:251 (popDue)                                     |     – |     0 | medium   |
| D15 | A motion ignores angle wrapping on a vector that has a component with no rest value                                                               | src/engine/voice/cue.ts:282 (motionChannel)                              |     – |     0 | low      |
| D16 | A blend replayed after its members have retired loses its membership list                                                                         | src/engine/voice/cue.ts:306 (recue)                                      |     – |     0 | medium   |
| D17 | A failed span fit leaves a child that was already cued without a handle                                                                           | src/engine/voice/cue.ts:122 (cue)                                        |     – |     0 | medium   |
| D18 | A patch cannot declare fields that are read from a callable host                                                                                  | src/engine/voice/cue.ts:256 (playable)                                   |     – |     0 | low      |
| D19 | The VoiceSpec type lets a subject list and a target predicate be combined                                                                         | src/engine/voice/cue.ts:140 (checkCue)                                   |     – |     0 | low      |
| D20 | A reduce callback that throws in popDue leaves every other voice due in that frame unprocessed                                                    | src/engine/voice/due.ts:267 (popDue)                                     |     – |     0 | medium   |
| D21 | Cueing a tween shared between mixes on an angle mix rewrites the stretch of the same tween already running in a linear mix                        | src/engine/voice/cue.ts:293 (motionChannel)                              |     – |     0 | medium   |
| D22 | A refused cue can change the interpolation of an already cued motion                                                                              | src/engine/voice/cue.ts:102 (cue)                                        |     1 |     2 | medium   |
| D23 | A paused voice placed past its completion edge never completes on the live queue                                                                  | src/engine/voice/due.ts:262 (dueOf)                                      |     1 |     3 | medium   |
| D24 | A replacement can remove its predecessor before the replacement is allowed to start                                                               | src/engine/voice/cue.ts:66 (cue)                                         |     1 |     3 | medium   |
| D25 | An out-only anchor bypasses the documented replacement restriction                                                                                | src/engine/voice/cue.ts:66 (cue)                                         |     1 |     1 | low      |
| D26 | A replayed cue shares its spatial bound with the live voice during projection.                                                                    | src/engine/voice/cue.ts:346 (aheadOf)                                    |     3 |     1 | medium   |
| D27 | A failed cue can leave a GPU timing buffer attached to an unreachable voice.                                                                      | src/engine/voice/cue.ts:91 (cue)                                         |     3 |     1 | medium   |
| D28 | Ramping from rest after seeking past a finite voice's end can leave it live indefinitely                                                          | src/engine/voice/due.ts:264 (dueOf)                                      |     4 |     3 | medium   |
| D29 | The every-frame due list keeps retired owners reachable after the mix goes idle                                                                   | src/engine/voice/due.ts:20 (DueQueue)                                    |     4 |     5 | medium   |
| D30 | A stagger error can leave a partial blend or arc playing without handles                                                                          | src/engine/voice/cue.ts:76 (cue)                                         |     4 |     2 | medium   |
| D31 | Cueing a shared tween on an angle channel changes an earlier linear cue of the same tween before its first probe                                  | src/engine/voice/cue.ts:317 (motionChannel)                              |     5 |     3 | medium   |
| D32 | A motion cued on a numeric channel with no rest value keeps the angle arithmetic of the kit it was previously cued on                             | src/engine/voice/cue.ts:308 (motionChannel)                              |     6 |     1 | medium   |
| D33 | An anchored cue can remain in the mix after a span fit rejects it                                                                                 | src/engine/voice/cue.ts:454 (enter)                                      |     7 |     2 | medium   |
| D34 | A patch declaring a string host's length cannot be cued                                                                                           | src/engine/voice/cue.ts:255 (hostLacks)                                  |     7 |     1 | low      |
| D35 | A replacement is refused at a backward-running owner's zero-time cue even when the child starts there                                             | src/engine/voice/cue.ts:70 (cue)                                         |     9 |     1 | medium   |
| D36 | A span fit that throws on the second blend member leaves the first member playing                                                                 | src/engine/voice/cue.ts:111 (cue)                                        |     9 |     1 | medium   |
| D37 | Projecting across a parked cue asks again for an already recorded stagger                                                                         | src/engine/voice/cue.ts:351 (aheadOf)                                    |    10 |     1 | medium   |
| D38 | The due heap keeps peak-sized buffers after the mix returns to a small workload                                                                   | src/engine/voice/due.ts:133 (DueQueue.clear)                             |    11 |     2 | low      |
| D39 | A large every-frame batch raises the stale-entry budget for an unrelated timed voice, so stale heap entries are kept longer than they should be   | src/engine/voice/due.ts:33 (DueQueue.push, DueQueue.pruneEvery)          |    11 |     2 | low      |
| D40 | A finite voice can finish a frame late when a sync lands exactly on its elapsed-time edge                                                         | src/engine/voice/due.ts:279 (dueOf)                                      |    12 |     2 | medium   |
| D41 | Pausing a voice frozen at its end puts it back on the every-frame queue indefinitely                                                              | src/engine/voice/due.ts:270 (dueOf)                                      |    13 |     4 | low      |
| D42 | Timed fades can remain active when a sync lands at their recorded deadline                                                                        | src/engine/voice/due.ts:257 (dueOf), src/engine/voice/due.ts:247 (dueOf) |    14 |     1 | low      |
| D43 | A frozen voice misses a rewind when the transport hands sampling back to the mix grid                                                             | src/engine/voice/due.ts:261 (dueOf)                                      |    15 |     2 | medium   |
| D44 | Draining the due heap through pop does not reset its stale-entry limit, so a later small workload keeps stale entries up to the old, larger limit | src/engine/voice/due.ts:101 (DueQueue.pop)                               |    16 |     1 | low      |
