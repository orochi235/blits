# core.voice.records: saturation

Repeated blind reviews of the area `core.voice.records` (6 files, 1026 lines) at the frozen commit
`44b8f7d83e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.38. `skulkr scour report core.voice.records` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.30 |    $0.08 |     2.4 |
|   2 | codex  |        5 |   1 |        5 |   1 |   4 |        5.1 |    0.1 |     1.2% | $0.50 |    $0.16 |     2.4 |
|   3 | codex  |        6 |   2 |        7 |   3 |   0 |        9.0 |    2.0 |    13.3% | $0.31 |    $0.16 |     2.5 |
|   4 | codex  |        5 |   4 |       11 |   7 |   0 |       26.8 |   15.8 |    31.5% | $0.67 |    $0.16 |     2.9 |
|   5 | codex  |        8 |   4 |       15 |   8 |   3 |       23.5 |    8.5 |    24.1% | $0.68 |    $0.16 |     3.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         8 |       20 |        5.0 |    5.9 |    16.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                               | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | A same-timestamp touch gives a sharing patch the time since cue instead of the frame gap   | src/engine/voice/records/everyone.ts:144 (open)     |     1 |     3 | medium   |
| D2  | Dropping a subject before its stagger starts leaves its patch state retained               | src/engine/voice/records/held.ts:287 (waits)        |     1 |     3 | medium   |
| D3  | Reach checks can reverse a cached target decision and call the predicate again             | src/engine/voice/records/chain.ts:158 (aimsAt)      |     – |     0 | medium   |
| D4  | A forward projection loses the per-subject clock of a sharing patch                        | src/engine/voice/records/chain.ts:127 (linkable)    |     – |     0 | medium   |
| D5  | Dropped shared subjects keep a fade-at-rest voice from retiring                            | src/engine/voice/records/everyone.ts:218 (unsight)  |     1 |     3 | medium   |
| D6  | Rebuilding a still-waiting record adds duplicate early entries                             | src/engine/voice/records/held.ts:292 (waits)        |     3 |     1 | medium   |
| D7  | A failed first link strands the subject's lane number                                      | src/engine/voice/records/chain.ts:32 (relink)       |     – |     0 | medium   |
| D8  | Projecting the current time loses a sharing function patch's read for the subject          | src/engine/voice/records/everyone.ts:138 (open)     |     – |     0 | medium   |
| D9  | A seek can change a target rejection already made by the sought frame                      | src/engine/voice/records/held.ts:103 (held)         |     1 |     5 | medium   |
| D10 | A subject touch can miss a cached delta during the switch away from sharing                | src/engine/voice/records/everyone.ts:264 (inherit)  |     – |     0 | medium   |
| D11 | A sharing lane can discard state saved on a subject's first call.                          | src/engine/voice/records/everyone.ts:250 (unshare)  |     3 |     1 | medium   |
| D12 | Removing a voice from a chain leaves its handle retaining later voices                     | src/engine/voice/records/relink.ts:68 (Steps.patch) |     – |     0 | medium   |
| D13 | A cue during relinking can be lost when the steps log rolls over                           | src/engine/voice/records/relink.ts:54 (Steps.patch) |     – |     0 | medium   |
| D14 | Cueing a named voice during a target callback loses the subject invalidation               | src/engine/voice/records/relink.ts:77 (Steps.patch) |     2 |     1 | medium   |
| D15 | The step log keeps retired voices and their subject state alive indefinitely.              | src/engine/voice/records/relink.ts:35 (Steps.push)  |     – |     0 | medium   |
| D16 | A failed incremental relink can drop unchanged voices from the subject                     | src/engine/voice/records/relink.ts:77 (Steps.patch) |     4 |     2 | medium   |
| D17 | A nested rest check can overwrite another subject's frame gap                              | src/engine/voice/records/everyone.ts:139 (open)     |     4 |     2 | medium   |
| D18 | A history-store failure discards motion meeting entries before they are saved              | src/engine/voice/records/held.ts:187 (metLeft)      |     4 |     2 | medium   |
| D19 | Expired motion meeting logs keep dropped subjects alive on long-running voices             | src/engine/voice/records/held.ts:166 (metLeft)      |     4 |     1 | medium   |
| D20 | A nested first probe can give the same subject two lane numbers                            | src/engine/voice/records/chain.ts:33 (relink)       |     5 |     1 | medium   |
| D21 | A first sighting that fails leaves history keys behind after the subject is dropped        | src/engine/voice/records/held.ts:115 (held)         |     5 |     1 | low      |
| D22 | A long-lived voice keeps history keys for object subjects that have been garbage-collected | src/engine/voice/records/held.ts:115 (held)         |     5 |     1 | medium   |
| D23 | Unsharing drops samples a lane made before the subject's chain met the voice               | src/engine/voice/records/held.ts:131 (held)         |     5 |     1 | medium   |
