# core.mix.mixer: saturation

Repeated blind reviews of the area `core.mix.mixer` (1 file, 1000 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D34 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.28. `skulkr ledger report core.mix.mixer` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        9 |   9 |        9 |   9 |   0 |          – |      – |        – | $0.32 |    $0.04 |     2.3 |
|   2 | codex  |       11 |   5 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.43 |    $0.05 |     2.9 |
|   3 | codex  |        9 |   2 |       16 |   9 |   1 |       28.0 |   12.0 |    27.9% | $0.36 |    $0.07 |     2.7 |
|   4 | codex  |       10 |   9 |       25 |  18 |   1 |       82.4 |   57.4 |    45.7% | $0.64 |    $0.07 |     5.8 |
|   5 | codex  |        4 |   0 |       25 |  15 |   4 |       47.5 |   22.5 |    32.3% | $0.55 |    $0.09 |     5.6 |
|   6 | codex  |        6 |   1 |       26 |  14 |   4 |       46.4 |   20.4 |    27.3% | $0.48 |    $0.11 |     3.9 |
|   7 | codex  |        6 |   1 |       27 |  14 |   3 |       55.0 |   28.0 |    25.1% | $0.55 |    $0.12 |     2.8 |
|   8 | codex  |        6 |   1 |       28 |  15 |   2 |       77.2 |   49.2 |    25.4% | $0.59 |    $0.14 |     3.5 |
|   9 | codex  |        3 |   3 |       31 |  18 |   2 |      103.0 |   72.0 |    29.2% | $0.46 |    $0.14 |     3.3 |
|  10 | codex  |        4 |   3 |       34 |  20 |   3 |       94.0 |   60.0 |    30.2% | $0.37 |    $0.14 |     2.2 |
|  11 | codex  |        4 |   0 |       34 |  16 |   7 |       50.6 |   16.6 |    21.6% | $0.48 |    $0.15 |     3.3 |
|  12 | codex  |        4 |   3 |       37 |  19 |   6 |       64.6 |   27.6 |    25.0% | $0.44 |    $0.15 |     3.5 |
|  13 | codex  |        4 |   0 |       37 |  17 |   7 |       56.1 |   19.1 |    20.9% | $0.44 |    $0.17 |     2.8 |
|  14 | codex  |        4 |   1 |       38 |  17 |   7 |       57.2 |   19.2 |    20.0% | $0.34 |    $0.17 |     2.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       10 |       10.3 |    0.3 |     4.3% |       – |
| all sources | Chao2     |        14 |       38 |       14.0 |   19.2 |    20.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                       | where                                                                              | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A blend rejected for a placement cycle leaves earlier members cued                           | src/engine/mix/mixer.ts:606 (Mixer.blend)                                          |     1 |     3 | medium   |
| D2  | Cueing an owner from a span's wake listener turns that owner into a span                     | src/engine/mix/mixer.ts:643 (Mixer.span)                                           |     1 |     3 | medium   |
| D3  | Mute wakes observers before the mix has finished muting                                      | src/engine/mix/mixer.ts:807 (Mixer.mute)                                           |     1 |     3 | medium   |
| D4  | A mix and its transport disagree about the time at the last sync after a rebase              | src/engine/mix/mixer.ts:708 (Mixer.time)                                           |     1 |     3 | low      |
| D5  | A user role can accidentally absorb a blend                                                  | src/engine/mix/mixer.ts:588 (Mixer.blend)                                          |     1 |     3 | low      |
| D6  | Touch cannot invalidate only the undefined subject                                           | src/engine/mix/touch.ts:12 (touch), src/engine/mix/mixer.ts:814 (Mixer.touch)      |     1 |     3 | low      |
| D7  | Collected inert mixes leave weak references in the input waiting set                         | src/engine/mix/mixer.ts:777 (Mixer.inert)                                          |     1 |     1 | low      |
| D8  | Input changes can invoke wake listeners during sync                                          | src/engine/mix/mixer.ts:266 (Mixer.nudge)                                          |     1 |     1 | medium   |
| D9  | Touch misses cached deltas when a voice has just stopped sharing records                     | src/engine/mix/touch.ts:20 (touch)                                                 |     1 |     1 | medium   |
| D10 | A dropped mix still accepts new bookers that never run                                       | src/engine/mix/mixer.ts:661 (book)                                                 |     2 |     1 | low      |
| D11 | A stagger callback can attach blend weights to an unrelated voice                            | src/engine/mix/mixer.ts:618 (blend)                                                |     2 |     1 | low      |
| D12 | A nested probe can send an event under the wrong subject                                     | src/engine/mix/mixer.ts:665 (probe)                                                |     2 |     2 | medium   |
| D13 | Touch leaves the old tape branch active after a seek back                                    | src/engine/mix/touch.ts:28 (touch)                                                 |     2 |     1 | medium   |
| D14 | Touch can refresh a declared host field without preserving the new reading                   | src/engine/mix/touch.ts:11 (touch)                                                 |     2 |     1 | medium   |
| D15 | A dropped mix's clock forecast keeps running                                                 | src/engine/mix/mixer.ts:708 (Mixer.time), src/engine/mix/mixer.ts:713 (Mixer.when) |     3 |     1 | medium   |
| D16 | Touching one subject discards other subjects' blend readings                                 | src/engine/mix/touch.ts:11 (touch)                                                 |     3 |     1 | medium   |
| D17 | A touch can be recorded after the sync or seek that its own wake listener starts             | src/engine/mix/mixer.ts:825 (touch)                                                |     4 |     5 | medium   |
| D18 | Closing the debug listing can leave a sleeping ticker stranded                               | src/engine/mix/mixer.ts:805 (close)                                                |     4 |     1 | medium   |
| D19 | Reading inert on a dropped mix subscribes it to inputs again                                 | src/engine/mix/mixer.ts:778 (inert)                                                |     4 |     5 | medium   |
| D20 | A dropped mix keeps taking its sync timestamps from its transport                            | src/engine/mix/mixer.ts:569 (timestamp)                                            |     4 |     4 | medium   |
| D21 | Projecting a dropped mix at its stop time can throw even though its history is kept          | src/engine/mix/mixer.ts:703 (project)                                              |     4 |     1 | medium   |
| D22 | Reusing a fade options object changes a mute already recorded on the tape                    | src/engine/mix/mixer.ts:810 (mute)                                                 |     4 |     2 | medium   |
| D23 | A subject touch can fix a new voice's target before that voice's first probe                 | src/engine/mix/touch.ts:25 (touch)                                                 |     4 |     3 | medium   |
| D24 | A subject touch can rewrite the recorded host input of a subject that was not touched        | src/engine/mix/touch.ts:13 (touch)                                                 |     4 |     3 | medium   |
| D25 | Blend accepts a paging descriptor that cannot page any of its members                        | src/engine/mix/mixer.ts:599 (blend)                                                |     4 |     1 | medium   |
| D26 | A blend member that carries an ordinary role tag is refused, so it can't join the blend      | src/engine/mix/mixer.ts:614 (Mixer.blend)                                          |     6 |     1 | medium   |
| D27 | A blend leaves its first voice playing when a later member fails axis validation             | src/engine/mix/mixer.ts:626 (Mixer.blend)                                          |     7 |     1 | medium   |
| D28 | A dropped mix's when() can no longer map back to a time it played before reversing direction | src/engine/mix/mixer.ts:717 (Mixer.when)                                           |     8 |     1 | medium   |
| D29 | A seek on the transport can change a detached mix's sampling grid                            | src/engine/mix/mixer.ts:702 (detach)                                               |     9 |     1 | medium   |
| D30 | A throwing named stagger loses the blend member index                                        | src/engine/mix/mixer.ts:910 (blend)                                                |     9 |     3 | low      |
| D31 | An arc's wake listeners see its stale reduced-motion setting                                 | src/engine/mix/mixer.ts:948 (arc)                                                  |     9 |     2 | medium   |
| D32 | A mix detached by replacing its join branch cannot project its stopped time                  | src/engine/mix/mixer.ts:982 (project)                                              |    10 |     2 | medium   |
| D33 | A read callback can add a mix to its own transport                                           | src/engine/mix/mixer.ts:660 (constructor)                                          |    10 |     3 | medium   |
| D34 | A step can drain its own events before a throw rolls them back                               | src/engine/mix/mixer.ts:1140 (drain)                                               |    10 |     5 | medium   |
| D35 | Mute can fade some voices and leave the change off the tape when reduce throws               | src/engine/mix/mixer.ts:1114 (muteAs)                                              |    12 |     2 | medium   |
| D36 | An exact-time projection of a dropped mix can show a pose different from its stopped pose    | src/engine/mix/mixer.ts:982 (project)                                              |    12 |     2 | medium   |
| D37 | A standalone mix can put its frame loop to sleep while reverse playback is running           | src/engine/mix/mixer.ts:1074 (inert)                                               |    12 |     2 | medium   |
| D38 | A sibling's drop can make a live mix project an outdated pose at its own time                | src/engine/mix/mixer.ts:987 (project)                                              |    14 |     1 | medium   |
