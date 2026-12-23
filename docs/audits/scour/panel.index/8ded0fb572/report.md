# panel.index: saturation

Repeated blind reviews of the area `panel.index` (10 files, 476 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: D35 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.40. `skulkr scour report panel.index` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.20 |    $0.02 |     2.0 |
|   2 | codex  |        8 |   2 |       13 |   7 |   6 |       15.0 |    2.0 |    13.6% | $0.17 |    $0.03 |     1.6 |
|   3 | codex  |       14 |   5 |       18 |   9 |   3 |       27.0 |    9.0 |    20.5% | $0.28 |    $0.04 |     2.2 |
|   4 | codex  |        5 |   4 |       22 |  13 |   3 |       43.1 |   21.1 |    30.5% | $0.34 |    $0.05 |     2.2 |
|   5 | codex  |        7 |   3 |       25 |  13 |   6 |       36.3 |   11.3 |    24.6% | $0.43 |    $0.06 |     2.4 |
|   6 | codex  |        7 |   1 |       26 |  12 |   6 |       36.0 |   10.0 |    20.8% | $0.51 |    $0.07 |     2.7 |
|   7 | codex  |        6 |   6 |       32 |  18 |   6 |       55.1 |   23.1 |    30.0% | $0.27 |    $0.07 |     1.6 |
|   8 | codex  |        7 |   3 |       35 |  18 |   9 |       50.8 |   15.8 |    25.8% | $0.37 |    $0.07 |     2.4 |
|   9 | codex  |        5 |   3 |       38 |  20 |   9 |       57.8 |   19.8 |    27.2% | $0.26 |    $0.07 |     1.6 |
|  10 | codex  |        5 |   2 |       40 |  19 |  12 |       53.5 |   13.5 |    23.5% | $0.32 |    $0.08 |     1.9 |
|  11 | codex  |        4 |   0 |       40 |  19 |   8 |       60.5 |   20.5 |    23.4% | $0.24 |    $0.09 |     1.4 |
|  12 | codex  |        7 |   1 |       41 |  19 |   8 |       61.7 |   20.7 |    21.5% | $0.36 |    $0.09 |     2.3 |
|  13 | codex  |        4 |   0 |       41 |  18 |   9 |       57.6 |   16.6 |    19.3% | $0.28 |    $0.10 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         7 |       16 |       23.0 |    7.0 |    16.1% |       – |
| all sources | Chao2     |        13 |       41 |       13.0 |   16.6 |    19.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                           | where                                                                             | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A failed mount leaves the default history installed and can leave a panel host in the DOM                        | packages/panel/src/mount.tsx:59 (mount)                                           |     1 |     3 | medium   |
| D2  | The wire codec changes ordinary records that look like its number marker                                         | packages/panel/src/wire.ts:22 (decode)                                            |     1 |     3 | low      |
| D3  | A second wire subscriber misses the current state                                                                | packages/panel/src/wire.ts:42 (wireSource)                                        |     1 |     3 | medium   |
| D4  | A synchronous refresh can leave a second page subscription active after teardown                                 | packages/panel/src/wire.ts:68 (serve)                                             |     1 |     2 | medium   |
| D5  | A slow ramp to a pause hides marks that are within the plot's mix-time range                                     | packages/panel/src/marks.ts:18 (marksOf)                                          |     1 |     3 | medium   |
| D6  | Paths containing dots or brackets overwrite other pose values                                                    | packages/panel/src/pose.ts:15 (flatten)                                           |     1 |     3 | medium   |
| D7  | Pose fields deeper than three segments vanish from plots                                                         | packages/panel/src/pose.ts:14 (flatten)                                           |     1 |     3 | low      |
| D8  | A pose field named __proto__ is dropped                                                                          | packages/panel/src/pose.ts:46 (readPose)                                          |     1 |     1 | low      |
| D9  | Reverse playback returns marks in descending plot time                                                           | packages/panel/src/marks.ts:34 (marksOf)                                          |     1 |     2 | low      |
| D10 | Refresh can leave plot samples from the previous page                                                            | packages/panel/src/wire.ts:53 (wireSource.refresh)                                |     1 |     2 | medium   |
| D11 | A non-object JSON message throws in both wire receivers                                                          | packages/panel/src/wire.ts:39 (wireSource), packages/panel/src/wire.ts:72 (serve) |     1 |     1 | low      |
| D12 | Reversing a mix can place a past mark ahead of the playhead.                                                     | packages/panel/src/marks.ts:22 (marksOf)                                          |     2 |     1 | medium   |
| D13 | Disconnecting the wire during the initial snapshot can leak a listener.                                          | packages/panel/src/wire.ts:75 (serve)                                             |     2 |     1 | medium   |
| D14 | Unmounting the first default panel disables history for the second panel.                                        | packages/panel/src/mount.tsx:32 (mount)                                           |     3 |     1 | low      |
| D15 | Marks in retained history disappear when the mix clock starts running backward.                                  | packages/panel/src/marks.ts:17 (marksOf)                                          |     3 |     1 | medium   |
| D16 | After close, new wire subscriptions can send requests that cannot receive replies.                               | packages/panel/src/wire.ts:56 (wireSource.close)                                  |     3 |     1 | low      |
| D17 | A nonnumeric frame cap disables both limits on retained samples.                                                 | packages/panel/src/store.ts:41 (Samples.push)                                     |     3 |     1 | low      |
| D18 | Flatten drops an own numeric pose field named __proto__.                                                         | packages/panel/src/pose.ts:8 (flatten)                                            |     3 |     1 | low      |
| D19 | Calling a stale unsubscribe removes a newer subscription made with the same callback                             | packages/panel/src/wire.ts:87 (wireSource)                                        |     4 |     2 | low      |
| D20 | Replaying the cached state to a new subscriber can overwrite a newer event that arrived while it was subscribing | packages/panel/src/wire.ts:82 (wireSource)                                        |     4 |     2 | medium   |
| D21 | Pulling a one-component vector that has no kind changes its plot key                                             | packages/panel/src/pose.ts:114 (pulledPose)                                       |     4 |     4 | low      |
| D22 | A synchronous reply can reach later wire subscribers before the event that triggered it                          | packages/panel/src/wire.ts:69 (wireSource)                                        |     4 |     3 | medium   |
| D23 | Pulling only some channels leaves the plots of the other channels empty                                          | packages/panel/src/pose.ts:119 (pulledPose)                                       |     5 |     1 | medium   |
| D24 | Panels loaded from separate bundles release or restore each other's history incorrectly                          | packages/panel/src/mount.tsx:20 (takeHistory)                                     |     5 |     2 | low      |
| D25 | An armed panel intercepts clicks meant for another mounted panel                                                 | packages/panel/src/mount.tsx:92 (mount)                                           |     5 |     1 | low      |
| D26 | Pulling a pose turns an absent color into a transparent color sample instead of leaving it absent                | packages/panel/src/pose.ts:113 (pulledPose)                                       |     6 |     1 | low      |
| D27 | Function subjects are held strongly and can change ids after a temporary disappearance                           | packages/panel/src/ids.ts:9 (Ids.of)                                              |     – |     0 | low      |
| D28 | Paths containing dots or brackets overwrite other pose values                                                    | packages/panel/src/pose.ts:15 (flatten)                                           |     – |     0 | medium   |
| D29 | Pose fields deeper than three segments vanish from plots                                                         | packages/panel/src/pose.ts:14 (flatten)                                           |     – |     0 | low      |
| D30 | A pose field named __proto__ is dropped                                                                          | packages/panel/src/pose.ts:46 (readPose)                                          |     – |     0 | low      |
| D31 | Flatten drops an own numeric pose field named __proto__.                                                         | packages/panel/src/pose.ts:8 (flatten)                                            |     – |     0 | low      |
| D32 | Pulling a one-component vector that has no kind changes its plot key                                             | packages/panel/src/pose.ts:114 (pulledPose)                                       |     – |     0 | low      |
| D33 | Pulling only some channels leaves the plots of the other channels empty                                          | packages/panel/src/pose.ts:119 (pulledPose)                                       |     – |     0 | medium   |
| D34 | Pulling a pose turns an absent color into a transparent color sample instead of leaving it absent                | packages/panel/src/pose.ts:113 (pulledPose)                                       |     – |     0 | low      |
| D35 | Marks on the return leg of a rate ramp disappear                                                                 | packages/panel/src/marks.ts:32 (marksOf)                                          |     7 |     5 | medium   |
| D36 | A second wire subscriber opens with an empty plot                                                                | packages/panel/src/wire.ts:86 (wireSource)                                        |     7 |     4 | medium   |
| D37 | Reversing the clock hides marks already in the history window                                                    | packages/panel/src/marks.ts:17 (marksOf)                                          |     7 |     1 | medium   |
| D38 | One archived mark hides the live plan                                                                            | packages/panel/src/marks.ts:50 (marksOf)                                          |     7 |     3 | medium   |
| D39 | Backfill timestamps disagree with live samples on a grid                                                         | packages/panel/src/samples.ts:51 (backfill)                                       |     7 |     4 | medium   |
| D40 | The legacy seek counter can falsely acknowledge another viewer's seek                                            | packages/panel/src/protocol.ts:82 (HoldInfo.seek)                                 |     7 |     1 | low      |
| D41 | A viewer identifier is accepted on a seek that cannot acknowledge that viewer                                    | packages/panel/src/protocol.ts:118 (Command)                                      |     8 |     2 | low      |
| D42 | One throwing wire subscriber can leave other subscribers permanently stale                                       | packages/panel/src/wire.ts:71 (wireSource)                                        |     8 |     4 | medium   |
| D43 | Object subject IDs survive pruning as long as the app keeps the objects                                          | packages/panel/src/ids.ts:32 (Ids.prune)                                          |     8 |     1 | medium   |
| D44 | A temporary snapshot send failure permanently disconnects a served wire                                          | packages/panel/src/wire.ts:155 (serve)                                            |     9 |     2 | medium   |
| D45 | Replacing mounted panels can retain every previous history default                                               | packages/panel/src/mount.tsx:33 (takeHistory)                                     |     9 |     1 | low      |
| D46 | A role-only probe overwrites the full pose in the panel                                                          | packages/panel/src/samples.ts:16 (sampleOf)                                       |     9 |     5 | medium   |
| D47 | A later host pull cannot replace an earlier probe in the same frame                                              | packages/panel/src/samples.ts:16 (sampleOf)                                       |    10 |     1 | medium   |
| D48 | Aliased pull columns give different channels the same plotted value                                              | packages/panel/src/pose.ts:114 (pulledPose)                                       |    10 |     1 | low      |
| D49 | Switching to a wire merges subscriptions that share a callback                                                   | packages/panel/src/wire.ts:96 (wireSource)                                        |    12 |     2 | low      |
