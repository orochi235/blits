# core.voice.fade: saturation

Repeated blind reviews of the area `core.voice.fade` (3 files, 631 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (15.7%). The next defect should cost about $0.23. `skulkr scour report core.voice.fade` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   6 |        6 |   6 |   0 |          – |      – |        – | $0.25 |    $0.04 |     1.8 |
|   2 | codex  |        9 |   6 |       12 |   9 |   3 |       18.8 |    6.8 |    36.0% | $0.34 |    $0.05 |     2.3 |
|   3 | codex  |        8 |   1 |       13 |   6 |   4 |       16.0 |    3.0 |    15.7% | $0.34 |    $0.07 |     2.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       13 |       16.0 |    3.0 |    15.7% |       – |
| all sources | Chao2     |         3 |       13 |        3.0 |    3.0 |    15.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                            | where                                           | first | codex | severity |
|-----|-----------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | Dropping an unread subject loses its in-progress fade from history                | src/engine/voice/fade.ts:124 (leaveVoice)       |     1 |     2 | medium   |
| D2  | Completing a scheduled fade and reversing it leaves automatic out marks disabled  | src/engine/voice/fade.ts:327 (beginRise)        |     1 |     3 | medium   |
| D3  | Reversing a fade during an unfinished rise jumps the weight                       | src/engine/voice/fade.ts:320 (beginRise)        |     1 |     3 | medium   |
| D4  | A subject fade changes a voice that is already fading                             | src/engine/voice/fade.ts:30 (fadeVoice)         |     1 |     2 | medium   |
| D5  | A replacing cue can remove its predecessor before the replacement's future start  | src/engine/voice/replaces.ts:25 (checkReplaces) |     1 |     3 | medium   |
| D6  | A subject fade queued before the first sync can stay pending forever              | src/engine/voice/fade.ts:47 (fadeSubject)       |     1 |     1 | medium   |
| D7  | A future fade scheduled before a pending voice starts begins late.                | src/engine/voice/fade.ts:367 (fadeAt)           |     2 |     2 | medium   |
| D8  | A NaN fade time silently disables the fade and blocks its anchor.                 | src/engine/voice/fade.ts:367 (fadeAt)           |     2 |     2 | medium   |
| D9  | Replaying a replacement in a projection writes into the live motion patch.        | src/engine/voice/replaces.ts:59 (replace)       |     2 |     1 | medium   |
| D10 | Dropping a replaced subject leaves its borrowed velocity on the motion patch.     | src/engine/voice/drop.ts:105 (releaseIn)        |     2 |     1 | medium   |
| D11 | Cancelling a fade at rest leaves stale rested flags for the next fade.            | src/engine/voice/fade.ts:326 (beginRise)        |     2 |     1 | medium   |
| D12 | A later projected drop can hide a pose from an earlier projection stage.          | src/engine/voice/drop.ts:26 (drop)              |     2 |     1 | low      |
| D13 | Reading back a probed frame can show a subject fade that happened after the probe | src/engine/voice/fade.ts:139 (fadesAt)          |     3 |     1 | medium   |
| D14 | A bound cue accepts a target predicate in its type and then always rejects it     | src/engine/voice/bind.ts:10 (Binding.cue)       |     – |     0 | medium   |
| D15 | A stagger callback can drop a binding and leave its in-flight cue playing         | src/engine/voice/bind.ts:30 (bind)              |     – |     0 | medium   |
