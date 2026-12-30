# core.gpu.mirror: saturation

Repeated blind reviews of the area `core.gpu.mirror` (5 files, 607 lines) at the frozen commit
`07d12498c9`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.31. `skulkr ledger report core.gpu.mirror` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.21 |    $0.04 |     1.7 |
|   2 | codex  |        5 |   1 |        6 |   2 |   4 |        6.3 |    0.3 |     4.0% | $0.30 |    $0.08 |     2.0 |
|   3 | codex  |        6 |   3 |        9 |   5 |   1 |       12.3 |    3.3 |    26.0% | $0.25 |    $0.08 |     1.9 |
|   4 | codex  |        3 |   3 |       12 |   8 |   1 |       22.5 |   10.5 |    38.9% | $0.50 |    $0.10 |     2.7 |
|   5 | codex  |        5 |   3 |       15 |   9 |   3 |       25.8 |   10.8 |    32.1% | $0.57 |    $0.12 |     3.1 |
|   6 | codex  |        3 |   1 |       16 |   9 |   3 |       27.3 |   11.3 |    29.4% | $0.47 |    $0.14 |     2.5 |
|   7 | codex  |        5 |   2 |       18 |  11 |   1 |       41.6 |   23.6 |    33.4% | $0.48 |    $0.15 |     2.3 |
|   8 | codex  |        4 |   0 |       18 |  10 |   2 |       39.9 |   21.9 |    26.3% | $0.55 |    $0.18 |     3.2 |
|   9 | codex  |        2 |   2 |       20 |  12 |   2 |       52.0 |   32.0 |    30.3% | $0.37 |    $0.18 |     2.1 |
|  10 | codex  |        2 |   0 |       20 |  10 |   4 |       31.3 |   11.3 |    23.0% | $0.48 |    $0.21 |     3.2 |
|  11 | codex  |        2 |   1 |       21 |  11 |   3 |       39.3 |   18.3 |    24.8% | $0.51 |    $0.22 |     3.8 |
|  12 | codex  |        5 |   3 |       24 |  14 |   2 |       68.9 |   44.9 |    29.0% | $0.59 |    $0.22 |     3.5 |
|  13 | codex  |        2 |   1 |       25 |  15 |   2 |       76.9 |   51.9 |    29.9% | $0.49 |    $0.23 |     3.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        13 |       25 |       13.0 |   51.9 |    29.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                                                      | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------|------:|------:|----------|
| D1  | Dropping a registered subject with no motion number leaves its old first stretch in the mirror                     | src/gpu/numbering.ts:70 (unmetAt)                                          |     1 |     3 | medium   |
| D2  | Repeated GPU subjects keep stale motion rows after a retarget                                                      | src/gpu/numbering.ts:31 (constructor)                                      |     1 |     3 | medium   |
| D3  | A failed mirror construction leaves its watch attached                                                             | src/gpu/mirror.ts:58 (constructor)                                         |     1 |     3 | medium   |
| D4  | The mirror calls motion initializers for subjects the voice cannot reach                                           | src/gpu/numbering.ts:34 (constructor)                                      |     1 |     1 | medium   |
| D5  | Long stagger delays defeat the precision of the mirror's release times                                             | src/gpu/mirror.ts:163 (prepare)                                            |     1 |     2 | low      |
| D6  | Closed GPU sides retain the last frame's value-region owners and backing array.                                    | src/gpu/region.ts:25 (Regions)                                             |     2 |     1 | low      |
| D7  | A failed row advance drops pending work for the other rows.                                                        | src/gpu/mirror.ts:173 (prepare)                                            |     3 |     1 | medium   |
| D8  | A retarget during mirror setup can leave an already visited subject permanently unmet.                             | src/gpu/mirror.ts:78 (number)                                              |     3 |     1 | low      |
| D9  | Rebasing a long stagger against the undelayed clock loses motion time.                                             | src/gpu/run-row.ts:38 (putRun)                                             |     3 |     1 | low      |
| D10 | Retargets queued from another subject's release callback during the GPU fold are not picked up by the current fold | src/gpu/mirror.ts:203 (Mirror.prepare)                                     |     4 |     5 | medium   |
| D11 | Dropping a still-pending subject from another subject's release callback can crash the GPU fold                    | src/gpu/mirror.ts:188 (Mirror.prepare)                                     |     4 |     1 | medium   |
| D12 | The first GPU mirror keeps an initial stretch that a later motion initializer drops during numbering construction  | src/gpu/numbering.ts:39 (Numbering.constructor)                            |     4 |     4 | low      |
| D13 | Dropping a subject from another subject's release callback leaves its old GPU row mapped indefinitely              | src/gpu/mirror.ts:203 (Mirror.prepare)                                     |     5 |     4 | medium   |
| D14 | An uninitialized motion voice that reaches no registered subjects can overflow the fold stack                      | src/gpu/mirror.ts:81 (Mirror.number)                                       |     5 |     2 | high     |
| D15 | The dirty-row diagnostic leaves out rows that the next prepare will rewrite                                        | src/gpu/mirror.ts:135 (Mirror.dirtyRows)                                   |     5 |     1 | low      |
| D16 | A retarget issued by a replacement motion initializer is not picked up by the fold that runs that initializer      | src/gpu/mirror.ts:215 (Mirror.prepare)                                     |     6 |     1 | medium   |
| D17 | Calling dirtyRows has a side effect that can leave a re-numbered subject stuck on its initial stretch              | src/gpu/mirror.ts:141 (dirtyRows)                                          |     7 |     1 | low      |
| D18 | A sleeping motion's preview within the same frame gives a different value on the GPU than on the CPU               | src/gpu/mirror.ts:247 (write)                                              |     7 |     1 | medium   |
| D19 | A failed fold can leave a detached mirror watching a shared patch                                                  | src/gpu/mirror.ts:185 (Mirror.prepare)                                     |     9 |     5 | medium   |
| D20 | A length-settled spring can snap to its goal on the release frame                                                  | src/gpu/run-row.ts:78 (putRun)                                             |     9 |     3 | low      |
| D21 | Rounding a hard-edge crossing can snap the other axis a frame early                                                | src/gpu/run-row.ts:61 (putRun)                                             |    11 |     1 | low      |
| D22 | Unregistering the last GPU subjects leaves the last fold's voice owners retained                                   | src/gpu/region.ts:25 (Regions)                                             |    12 |     1 | medium   |
| D23 | A staggered GPU motion takes a subject's starting position while the subject is still hidden                       | src/gpu/numbering.ts:38 (Numbering.constructor)                            |    12 |     1 | medium   |
| D24 | A GPU-only motion can keep obsolete versions of its current stretch indefinitely                                   | src/gpu/mirror.ts:236 (Mirror.prepare)                                     |    12 |     1 | low      |
| D25 | Rounding the clock and release separately delays a step in a tween                                                 | src/gpu/mirror.ts:253 (Mirror.prepare)                                     |    13 |     1 | medium   |
| D26 | A motion mirror can remain subscribed after GPU folding stops                                                      | src/gpu/mirrors.ts:42 (Mirrors)                                            |     – |     0 | medium   |
| D27 | A mirror that throws during construction leaves an orphaned motion watch.                                          | src/gpu/mirrors.ts:81 (Mirrors.of)                                         |     – |     0 | medium   |
| D28 | Clearing mirrors retains their previous subject list and size.                                                     | src/gpu/mirrors.ts:121 (Mirrors.clear)                                     |     – |     0 | medium   |
| D29 | A failed incremental mirror upload drops the rows that a retry needs to re-upload                                  | src/gpu/mirrors.ts:117 (Mirrors.upload)                                    |     – |     0 | low      |
| D30 | The motion registry grows for the life of the GPU side while the subject list stays stable                         | src/gpu/mirrors.ts:88 (Mirrors.of)                                         |     – |     0 | medium   |
| D31 | Closing after a failed shared motion fold can leave a motion watch attached                                        | src/gpu/mirrors.ts:94 (Mirrors.of), src/gpu/mirrors.ts:151 (Mirrors.clear) |     – |     0 | medium   |
| D32 | A mirror constructor that fails can leave an unregistered subject cached on the patch                              | src/gpu/mirrors.ts:85 (Mirrors.of)                                         |     – |     0 | medium   |
| D33 | Removing a subject from one GPU mix evicts another mix's shared first stretch                                      | src/gpu/mirrors.ts:143 (Mirrors.relist)                                    |     – |     0 | medium   |
| D34 | A motion initializer can attach a watch after the GPU side closes                                                  | src/gpu/mirrors.ts:85 (Mirrors.of)                                         |     – |     0 | medium   |
| D35 | Re-registering subjects makes an old fold count as a meeting for new or dropped subjects                           | src/gpu/met.ts:60 (Met.clear)                                              |     – |     0 | medium   |
| D36 | A fully faded-out subject still has a motion clock from its old GPU fold                                           | src/gpu/met.ts:32 (Met constructor)                                        |     – |     0 | medium   |
| D37 | A subject's positive weight can keep a motion change pending on the GPU.                                           | src/gpu/unread.ts:38 (unreadOf)                                            |     – |     0 | low      |
| D38 | Seeking backward can retain GPU-only subject meetings and drops from the future.                                   | src/gpu/met.ts:33 (Met constructor unheld hook)                            |     – |     0 | medium   |
| D39 | Motion changes can commit at a weight that the GPU rounds to zero                                                  | src/gpu/unread.ts:38 (unreadOf)                                            |     – |     0 | low      |
| D40 | A seek landing between two folds erases the earlier GPU meeting                                                    | src/gpu/met.ts:64 (Met constructor seek listener)                          |     – |     0 | medium   |
| D41 | A seek landing between two drops brings back a subject the earlier drop released                                   | src/gpu/met.ts:61 (Met constructor seek listener)                          |     – |     0 | medium   |
| D42 | Paged histories retain a meeting in memory for every fold.                                                         | src/gpu/met.ts:119 (Met.mark)                                              |     – |     0 | medium   |
| D43 | An existing CPU record misses later GPU samples when a channel falls back.                                         | src/gpu/met.ts:73 (Met.sample hook)                                        |     – |     0 | medium   |
| D44 | Closing the GPU side leaves meeting histories attached to live voices.                                             | src/gpu/met.ts:141 (Met.close)                                             |     – |     0 | low      |
| D45 | A paged GPU mix keeps every drop and refold of a registered subject in memory                                      | src/gpu/met.ts:90 (Met drop hook)                                          |     – |     0 | medium   |
| D46 | A same-frame refold can erase earlier paged GPU meetings                                                           | src/gpu/met.ts:20 (keep)                                                   |     – |     0 | medium   |
| D47 | Closed GPU sides retain the last frame's value-region owners and backing array.                                    | src/gpu/region.ts:25 (Regions)                                             |     – |     0 | low      |
| D48 | Rebasing a long stagger against the undelayed clock loses motion time.                                             | src/gpu/run-row.ts:38 (putRun)                                             |     – |     0 | low      |
| D49 | A length-settled spring can snap to its goal on the release frame                                                  | src/gpu/run-row.ts:78 (putRun)                                             |     – |     0 | low      |
| D50 | Rounding a hard-edge crossing can snap the other axis a frame early                                                | src/gpu/run-row.ts:61 (putRun)                                             |     – |     0 | low      |
| D51 | Unregistering the last GPU subjects leaves the last fold's voice owners retained                                   | src/gpu/region.ts:25 (Regions)                                             |     – |     0 | medium   |
