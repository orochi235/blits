# panel.agent: saturation

Repeated blind reviews of the area `panel.agent` (5 files, 637 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D42 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.12. `skulkr scour report panel.agent` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       12 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.22 |    $0.02 |     1.7 |
|   2 | codex  |       15 |   6 |       18 |   9 |   9 |       20.3 |    2.3 |    11.1% | $0.15 |    $0.02 |     1.7 |
|   3 | codex  |       13 |   3 |       21 |   9 |   5 |       26.4 |    5.4 |    14.5% | $0.23 |    $0.03 |     1.8 |
|   4 | codex  |        8 |   7 |       28 |  16 |   5 |       47.2 |   19.2 |    28.2% | $0.37 |    $0.03 |     1.9 |
|   5 | codex  |        7 |   3 |       31 |  15 |   9 |       41.0 |   10.0 |    21.4% | $0.33 |    $0.04 |     1.9 |
|   6 | codex  |       10 |   2 |       33 |  12 |  11 |       38.5 |    5.5 |    13.7% | $0.38 |    $0.05 |     2.0 |
|   7 | codex  |        9 |   9 |       42 |  21 |  11 |       59.2 |   17.2 |    24.5% | $0.24 |    $0.05 |     1.6 |
|   8 | codex  |        9 |   5 |       47 |  22 |  15 |       61.1 |   14.1 |    22.5% | $0.25 |    $0.05 |     1.5 |
|   9 | codex  |        9 |   3 |       50 |  22 |  15 |       64.3 |   14.3 |    20.7% | $0.20 |    $0.05 |     1.0 |
|  10 | codex  |        7 |   1 |       51 |  21 |  15 |       64.2 |   13.2 |    18.5% | $0.21 |    $0.05 |     1.2 |
|  11 | codex  |        6 |   1 |       52 |  21 |  15 |       65.4 |   13.4 |    17.7% | $0.21 |    $0.05 |     1.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       19 |       27.1 |    8.1 |    18.4% |       – |
| all sources | Chao2     |        11 |       52 |       11.0 |   13.4 |    17.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                             | where                                                      | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------|------:|------:|----------|
| D1  | A throwing arming subscriber leaves the agent partially disposed                                                   | packages/panel/src/agent.ts:346 (dispose)                  |     1 |     3 | medium   |
| D2  | An initial subscription error leaves the callback subscribed                                                       | packages/panel/src/agent.ts:367 (subscribe)                |     1 |     3 | medium   |
| D3  | Circle overlays misrepresent bounds under unequal axis scaling                                                     | packages/panel/src/circles.ts:49 (Circles.draw)            |     1 |     3 | medium   |
| D4  | Page picking can use an obsolete mix owner                                                                         | packages/panel/src/agent.ts:268 (page owner hook)          |     1 |     3 | medium   |
| D5  | An around voice can stay unbounded in the panel after the first plot                                               | packages/panel/src/agent.ts:100 (voices)                   |     1 |     3 | medium   |
| D6  | The agent cannot select an undefined subject from its own list                                                     | packages/panel/src/agent.ts:254 (pickSubject)              |     1 |     3 | medium   |
| D7  | Pull-only samples are reported as panel reads                                                                      | packages/panel/src/agent.ts:185 (sampleOf)                 |     1 |     2 | medium   |
| D8  | Moving over the panel leaves the last page subject outlined                                                        | packages/panel/src/picking.ts:55 (onMove)                  |     1 |     3 | low      |
| D9  | Failed custom picking swallows the click and leaves picking armed                                                  | packages/panel/src/picking.ts:60 (onClick)                 |     1 |     2 | medium   |
| D10 | Function subjects are held strongly and can change ids after a temporary disappearance                             | packages/panel/src/ids.ts:9 (Ids.of)                       |     1 |     1 | low      |
| D11 | An external hold still appears active after it is released                                                         | packages/panel/src/agent.ts:90 (holdInfo)                  |     1 |     2 | medium   |
| D12 | A stale subject command can select a subject from another mix                                                      | packages/panel/src/agent.ts:254 (pickSubject)              |     1 |     1 | medium   |
| D13 | A negative-size DOMRect produces an incorrect outline.                                                             | packages/panel/src/outline.ts:25 (Outline.show)            |     2 |     2 | low      |
| D14 | Picking misses a registered element inside an open shadow root.                                                    | packages/panel/src/picking.ts:40 (at)                      |     2 |     1 | medium   |
| D15 | Sampling ignores app probes for a NaN subject.                                                                     | packages/panel/src/agent.ts:185 (sampleOf)                 |     2 |     1 | low      |
| D16 | A failed automatic mix selection stays installed after startup.                                                    | packages/panel/src/agent.ts:342 (registry change callback) |     2 |     1 | medium   |
| D17 | Invalid rate commands propagate engine exceptions out of the agent.                                                | packages/panel/src/agent.ts:306 (send)                     |     2 |     1 | low      |
| D18 | Backfill can hang on a finite clock value.                                                                         | packages/panel/src/agent.ts:207 (backfill)                 |     2 |     2 | low      |
| D19 | A selected NaN subject loses its ID when its list entry expires.                                                   | packages/panel/src/agent.ts:174 (sendSubjects)             |     3 |     1 | low      |
| D20 | Disposed agents retain subjects from their last owner scan.                                                        | packages/panel/src/agent.ts:354 (dispose)                  |     3 |     1 | low      |
| D21 | Subscribers can mutate the tags reported by subsequent voice events.                                               | packages/panel/src/agent.ts:124 (voices)                   |     3 |     1 | low      |
| D22 | Paths containing dots or brackets overwrite other pose values                                                      | packages/panel/src/pose.ts:15 (flatten)                    |     – |     0 | medium   |
| D23 | Pose fields deeper than three segments vanish from plots                                                           | packages/panel/src/pose.ts:14 (flatten)                    |     – |     0 | low      |
| D24 | A pose field named __proto__ is dropped                                                                            | packages/panel/src/pose.ts:46 (readPose)                   |     – |     0 | low      |
| D25 | Flatten drops an own numeric pose field named __proto__.                                                           | packages/panel/src/pose.ts:8 (flatten)                     |     – |     0 | low      |
| D26 | Pulling a one-component vector that has no kind changes its plot key                                               | packages/panel/src/pose.ts:114 (pulledPose)                |     – |     0 | low      |
| D27 | Pulling only some channels leaves the plots of the other channels empty                                            | packages/panel/src/pose.ts:119 (pulledPose)                |     – |     0 | medium   |
| D28 | Pulling a pose turns an absent color into a transparent color sample instead of leaving it absent                  | packages/panel/src/pose.ts:113 (pulledPose)                |     – |     0 | low      |
| D29 | When picking, a container inside a shadow root wins over the registered slotted element directly under the pointer | packages/panel/src/picking.ts:45 (at)                      |     4 |     3 | medium   |
| D30 | A transformed body offsets outlines and circles from their client coordinates                                      | packages/panel/src/outline.ts:22 (Outline.show)            |     4 |     2 | medium   |
| D31 | A newly connected panel receives the selected subject without its historical samples                               | packages/panel/src/agent.ts:373 (subscribe)                |     4 |     3 | medium   |
| D32 | A synchronous wake can leave a disposed agent holding the app clock                                                | packages/panel/src/agent.ts:286 (send)                     |     4 |     3 | medium   |
| D33 | A seek is acknowledged with the clock reading from before the seek                                                 | packages/panel/src/agent.ts:303 (send)                     |     4 |     2 | medium   |
| D34 | One subscriber can change the mixes or subjects delivered to another subscriber                                    | packages/panel/src/agent.ts:81 (emit)                      |     4 |     1 | low      |
| D35 | Bounds are drawn as two-dimensional circles whatever the plot's axis count                                         | packages/panel/src/agent.ts:35 (ringOf)                    |     4 |     2 | medium   |
| D36 | A rotated screen projection makes the circle overlays show the wrong bounds                                        | packages/panel/src/circles.ts:53 (Circles.draw)            |     5 |     2 | medium   |
| D37 | Disposing the agent from inside a registry notification can install a new registry watcher after disposal          | packages/panel/src/agent.ts:327 (registry listener)        |     5 |     2 | medium   |
| D38 | Custom page picking cannot select a subject whose value is undefined                                               | packages/panel/src/picking.ts:39 (at)                      |     5 |     2 | low      |
| D39 | The page hover outline stays visible when the pointer leaves the document                                          | packages/panel/src/picking.ts:87 (arm)                     |     6 |     1 | low      |
| D40 | Scrolling leaves a visible outline at the subject's old screen coordinates                                         | packages/panel/src/picking.ts:21 (outline)                 |     6 |     1 | medium   |
| D41 | While page picking with a stationary pointer, the outline stays behind when the subject under it animates away     | packages/panel/src/picking.ts:35 (follow)                  |     7 |     4 | medium   |
| D42 | Circle overlays draw the wrong boundary when the screen mapping is nonlinear                                       | packages/panel/src/circles.ts:48 (Circles.draw)            |     7 |     5 | low      |
| D43 | A rebuilt mix can take the panel back after the user has explicitly selected another mix                           | packages/panel/src/agent.ts:283 (pickMix)                  |     7 |     4 | medium   |
| D44 | Releasing a hold that is pending across a rebuild does not cancel it, so the hold still returns                    | packages/panel/src/agent.ts:349 (send)                     |     7 |     4 | medium   |
| D45 | Releasing a hold during a mix switch can reinstall a watcher after the agent is disposed                           | packages/panel/src/agent.ts:283 (pickMix)                  |     7 |     3 | medium   |
| D46 | A throwing subscriber stops other panels from receiving state changes                                              | packages/panel/src/agent.ts:96 (emit)                      |     7 |     3 | medium   |
| D47 | A new subscriber can change the seek acknowledgment sent to other viewers                                          | packages/panel/src/agent.ts:512 (subscribe)                |     7 |     1 | low      |
| D48 | A throwing subject label can leave a hold on the previous clock after its selected mix closes                      | packages/panel/src/agent.ts:448 (registry change listener) |     7 |     2 | medium   |
| D49 | Clicking an unrelated overlay can pick a DOM subject obscured beneath it                                           | packages/panel/src/picking.ts:78 (at)                      |     7 |     1 | medium   |
| D50 | An unmount during page picking can install a watcher after the agent is disposed                                   | packages/panel/src/agent.ts:332 (page picking hooks)       |     8 |     1 | medium   |
| D51 | Reentrant subscribers can leave another subscriber with an inverted circles state                                  | packages/panel/src/agent.ts:96 (emit)                      |     8 |     1 | medium   |
| D52 | Keyboard activation while picking can pick an unrelated scene subject at the viewport origin                       | packages/panel/src/picking.ts:114 (onClick)                |     8 |     1 | medium   |
| D53 | Circle overlays drift when the viewport moves without a mix frame                                                  | packages/panel/src/agent.ts:208 (drawCircles)              |     8 |     2 | medium   |
| D54 | A synchronous subscribe callback keeps receiving snapshots after the agent is disposed                             | packages/panel/src/agent.ts:512 (subscribe)                |     8 |     2 | low      |
| D55 | A resume sent from the wake that acquiring a hold triggers is lost, so the hold stays                              | packages/panel/src/agent.ts:272 (takeHold)                 |     9 |     1 | low      |
| D56 | A subject that has vanished remains selected after the subject list refreshes                                      | packages/panel/src/agent.ts:237 (sendSubjects)             |     9 |     1 | medium   |
| D57 | An outline callback that disposes the agent can leave an overlay behind after disposal                             | packages/panel/src/picking.ts:24 (redraw)                  |     9 |     2 | low      |
| D58 | A delayed outline command can highlight a subject from the previous mix                                            | packages/panel/src/agent.ts:396 (send)                     |    10 |     1 | low      |
| D59 | Disposing the agent from a subscriber on the picked event can repopulate the subject owner cache after disposal    | packages/panel/src/agent.ts:296 (pickMix)                  |    11 |     1 | low      |
