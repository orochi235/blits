# core.voice.records.chain: saturation

Repeated blind reviews of the area `core.voice.records.chain` (4 files, 772 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.19. `skulkr scour report core.voice.records.chain` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.25 |    $0.13 |     1.7 |
|   2 | codex  |        2 |   0 |        2 |   0 |   2 |        2.0 |    0.0 |     0.0% | $0.19 |    $0.22 |     1.4 |
|   3 | codex  |        3 |   1 |        3 |   1 |   0 |        3.0 |    0.0 |     0.0% | $0.27 |    $0.24 |     1.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       10 |       13.5 |    3.5 |    17.5% |       – |
| all sources | Chao2     |         8 |       10 |        3.0 |    3.5 |    17.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                      | where                                               | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | A same-timestamp touch gives a sharing patch the time since cue instead of the frame gap    | src/engine/voice/records/everyone.ts:144 (open)     |     – |     0 | medium   |
| D2  | Reach checks can reverse a cached target decision and call the predicate again              | src/engine/voice/records/chain.ts:158 (aimsAt)      |     – |     0 | medium   |
| D3  | A forward projection loses the per-subject clock of a sharing patch                         | src/engine/voice/records/chain.ts:127 (linkable)    |     – |     0 | medium   |
| D4  | Dropped shared subjects keep a fade-at-rest voice from retiring                             | src/engine/voice/records/everyone.ts:218 (unsight)  |     – |     0 | medium   |
| D5  | A failed first link strands the subject's lane number                                       | src/engine/voice/records/chain.ts:32 (relink)       |     – |     0 | medium   |
| D6  | Projecting the current time loses a sharing function patch's read for the subject           | src/engine/voice/records/everyone.ts:138 (open)     |     – |     0 | medium   |
| D7  | A subject touch can miss a cached delta during the switch away from sharing                 | src/engine/voice/records/everyone.ts:264 (inherit)  |     – |     0 | medium   |
| D8  | A sharing lane can discard state saved on a subject's first call.                           | src/engine/voice/records/everyone.ts:250 (unshare)  |     – |     0 | medium   |
| D9  | Removing a voice from a chain leaves its handle retaining later voices                      | src/engine/voice/records/relink.ts:68 (Steps.patch) |     – |     0 | medium   |
| D10 | A cue during relinking can be lost when the steps log rolls over                            | src/engine/voice/records/relink.ts:54 (Steps.patch) |     – |     0 | medium   |
| D11 | Cueing a named voice during a target callback loses the subject invalidation                | src/engine/voice/records/relink.ts:77 (Steps.patch) |     – |     0 | medium   |
| D12 | The step log keeps retired voices and their subject state alive indefinitely.               | src/engine/voice/records/relink.ts:35 (Steps.push)  |     – |     0 | medium   |
| D13 | A failed incremental relink can drop unchanged voices from the subject                      | src/engine/voice/records/relink.ts:77 (Steps.patch) |     – |     0 | medium   |
| D14 | A nested rest check can overwrite another subject's frame gap                               | src/engine/voice/records/everyone.ts:139 (open)     |     – |     0 | medium   |
| D15 | A nested first probe can give the same subject two lane numbers                             | src/engine/voice/records/chain.ts:33 (relink)       |     – |     0 | medium   |
| D16 | Failed relinks retain records and voices after teardown                                     | src/engine/voice/records/chain.ts:66 (relink)       |     1 |     3 | medium   |
| D17 | A nested probe can discard the outer subject's newly kept state                             | src/engine/voice/records/everyone.ts:277 (unshare)  |     1 |     3 | medium   |
| D18 | A target callback that probes its own subject can cause relink to count that subject twice. | src/engine/voice/records/chain.ts:37 (relink)       |     3 |     1 | medium   |
