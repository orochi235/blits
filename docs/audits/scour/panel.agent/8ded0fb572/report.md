# panel.agent: saturation

Repeated blind reviews of the area `panel.agent` (6 files, 637 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (14.5%). The next defect should cost about $0.09. `skulkr scour report panel.agent` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.22 |    $0.02 |     1.7 |
|   2 | codex  |       15 |   6 |       18 |   9 |   9 |       20.3 |    2.3 |    11.1% | $0.15 |    $0.02 |     1.7 |
|   3 | codex  |       13 |   3 |       21 |   9 |   5 |       26.4 |    5.4 |    14.5% | $0.23 |    $0.03 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       21 |       26.4 |    5.4 |    14.5% |       – |
| all sources | Chao2     |         3 |       21 |        3.0 |    5.4 |    14.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                 | where                                                      | first | codex | severity |
|-----|----------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | A throwing arming subscriber leaves the agent partially disposed                       | packages/panel/src/agent.ts:346 (dispose)                  |     1 |     3 | medium   |
| D2  | An initial subscription error leaves the callback subscribed                           | packages/panel/src/agent.ts:367 (subscribe)                |     1 |     3 | medium   |
| D3  | Circle overlays misrepresent bounds under unequal axis scaling                         | packages/panel/src/circles.ts:49 (Circles.draw)            |     1 |     3 | medium   |
| D4  | Page picking can use an obsolete mix owner                                             | packages/panel/src/agent.ts:268 (page owner hook)          |     1 |     3 | medium   |
| D5  | An around voice can stay unbounded in the panel after the first plot                   | packages/panel/src/agent.ts:100 (voices)                   |     1 |     3 | medium   |
| D6  | The agent cannot select an undefined subject from its own list                         | packages/panel/src/agent.ts:254 (pickSubject)              |     1 |     3 | medium   |
| D7  | Pull-only samples are reported as panel reads                                          | packages/panel/src/agent.ts:185 (sampleOf)                 |     1 |     2 | medium   |
| D8  | Moving over the panel leaves the last page subject outlined                            | packages/panel/src/picking.ts:55 (onMove)                  |     1 |     3 | low      |
| D9  | Failed custom picking swallows the click and leaves picking armed                      | packages/panel/src/picking.ts:60 (onClick)                 |     1 |     2 | medium   |
| D10 | Function subjects are held strongly and can change ids after a temporary disappearance | packages/panel/src/ids.ts:9 (Ids.of)                       |     1 |     1 | low      |
| D11 | An external hold still appears active after it is released                             | packages/panel/src/agent.ts:90 (holdInfo)                  |     1 |     2 | medium   |
| D12 | A stale subject command can select a subject from another mix                          | packages/panel/src/agent.ts:254 (pickSubject)              |     1 |     1 | medium   |
| D13 | A negative-size DOMRect produces an incorrect outline.                                 | packages/panel/src/outline.ts:25 (Outline.show)            |     2 |     2 | low      |
| D14 | Picking misses a registered element inside an open shadow root.                        | packages/panel/src/picking.ts:40 (at)                      |     2 |     1 | medium   |
| D15 | Sampling ignores app probes for a NaN subject.                                         | packages/panel/src/agent.ts:185 (sampleOf)                 |     2 |     1 | low      |
| D16 | A failed automatic mix selection stays installed after startup.                        | packages/panel/src/agent.ts:342 (registry change callback) |     2 |     1 | medium   |
| D17 | Invalid rate commands propagate engine exceptions out of the agent.                    | packages/panel/src/agent.ts:306 (send)                     |     2 |     1 | low      |
| D18 | Backfill can hang on a finite clock value.                                             | packages/panel/src/agent.ts:207 (backfill)                 |     2 |     2 | low      |
| D19 | A selected NaN subject loses its ID when its list entry expires.                       | packages/panel/src/agent.ts:174 (sendSubjects)             |     3 |     1 | low      |
| D20 | Disposed agents retain subjects from their last owner scan.                            | packages/panel/src/agent.ts:354 (dispose)                  |     3 |     1 | low      |
| D21 | Subscribers can mutate the tags reported by subsequent voice events.                   | packages/panel/src/agent.ts:124 (voices)                   |     3 |     1 | low      |
