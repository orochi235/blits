# panel.index: saturation

Repeated blind reviews of the area `panel.index` (8 files, 476 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.09. `skulkr scour report panel.index` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.20 |    $0.02 |     2.0 |
|   2 | codex  |        8 |   2 |       13 |   7 |   6 |       15.0 |    2.0 |    13.6% | $0.17 |    $0.03 |     1.6 |
|   3 | codex  |       14 |   5 |       18 |   9 |   3 |       27.0 |    9.0 |    20.5% | $0.28 |    $0.04 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       18 |       27.0 |    9.0 |    20.5% |       – |
| all sources | Chao2     |         3 |       18 |        3.0 |    9.0 |    20.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                    | where                                                                             | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A failed mount leaves the default history installed and can leave a panel host in the DOM | packages/panel/src/mount.tsx:59 (mount)                                           |     1 |     3 | medium   |
| D2  | The wire codec changes ordinary records that look like its number marker                  | packages/panel/src/wire.ts:22 (decode)                                            |     1 |     3 | low      |
| D3  | A second wire subscriber misses the current state                                         | packages/panel/src/wire.ts:42 (wireSource)                                        |     1 |     3 | medium   |
| D4  | A synchronous refresh can leave a second page subscription active after teardown          | packages/panel/src/wire.ts:68 (serve)                                             |     1 |     2 | medium   |
| D5  | A slow ramp to a pause hides marks that are within the plot's mix-time range              | packages/panel/src/marks.ts:18 (marksOf)                                          |     1 |     3 | medium   |
| D6  | Paths containing dots or brackets overwrite other pose values                             | packages/panel/src/pose.ts:15 (flatten)                                           |     1 |     3 | medium   |
| D7  | Pose fields deeper than three segments vanish from plots                                  | packages/panel/src/pose.ts:14 (flatten)                                           |     1 |     3 | low      |
| D8  | A pose field named __proto__ is dropped                                                   | packages/panel/src/pose.ts:46 (readPose)                                          |     1 |     1 | low      |
| D9  | Reverse playback returns marks in descending plot time                                    | packages/panel/src/marks.ts:34 (marksOf)                                          |     1 |     2 | low      |
| D10 | Refresh can leave plot samples from the previous page                                     | packages/panel/src/wire.ts:53 (wireSource.refresh)                                |     1 |     2 | medium   |
| D11 | A non-object JSON message throws in both wire receivers                                   | packages/panel/src/wire.ts:39 (wireSource), packages/panel/src/wire.ts:72 (serve) |     1 |     1 | low      |
| D12 | Reversing a mix can place a past mark ahead of the playhead.                              | packages/panel/src/marks.ts:22 (marksOf)                                          |     2 |     1 | medium   |
| D13 | Disconnecting the wire during the initial snapshot can leak a listener.                   | packages/panel/src/wire.ts:75 (serve)                                             |     2 |     1 | medium   |
| D14 | Unmounting the first default panel disables history for the second panel.                 | packages/panel/src/mount.tsx:32 (mount)                                           |     3 |     1 | low      |
| D15 | Marks in retained history disappear when the mix clock starts running backward.           | packages/panel/src/marks.ts:17 (marksOf)                                          |     3 |     1 | medium   |
| D16 | After close, new wire subscriptions can send requests that cannot receive replies.        | packages/panel/src/wire.ts:56 (wireSource.close)                                  |     3 |     1 | low      |
| D17 | A nonnumeric frame cap disables both limits on retained samples.                          | packages/panel/src/store.ts:41 (Samples.push)                                     |     3 |     1 | low      |
| D18 | Flatten drops an own numeric pose field named __proto__.                                  | packages/panel/src/pose.ts:8 (flatten)                                            |     3 |     1 | low      |
