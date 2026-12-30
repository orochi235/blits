# panel.protocol: saturation

Repeated blind reviews of the area `panel.protocol` (6 files, 685 lines) at the frozen commit
`20d1678c89`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D41 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.20. `skulkr ledger report panel.protocol` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.20 |    $0.05 |     1.0 |
|   2 | codex  |        5 |   1 |        5 |   2 |   3 |        5.3 |    0.3 |     6.3% | $0.20 |    $0.08 |     1.0 |
|   3 | codex  |        5 |   2 |        7 |   4 |   0 |       11.0 |    4.0 |    23.1% | $0.23 |    $0.09 |     1.3 |
|   4 | codex  |        4 |   2 |        9 |   5 |   1 |       12.8 |    3.8 |    26.0% | $0.20 |    $0.09 |     1.0 |
|   5 | codex  |        5 |   1 |       10 |   6 |   0 |       22.0 |   12.0 |    24.8% | $0.19 |    $0.10 |     1.1 |
|   6 | codex  |        9 |   9 |       19 |  15 |   0 |      106.5 |   87.5 |    47.0% | $0.38 |    $0.07 |     2.8 |
|   7 | codex  |        4 |   0 |       19 |  11 |   4 |       32.0 |   13.0 |    28.0% | $0.29 |    $0.09 |     2.0 |
|   8 | codex  |        7 |   4 |       23 |  14 |   3 |       51.6 |   28.6 |    31.4% | $0.43 |    $0.09 |     2.9 |
|   9 | codex  |        5 |   1 |       24 |  13 |   5 |       39.0 |   15.0 |    25.2% | $0.31 |    $0.10 |     2.2 |
|  10 | codex  |        4 |   0 |       24 |  12 |   5 |       37.0 |   13.0 |    21.5% | $0.26 |    $0.11 |     3.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       14 |       16.9 |    2.9 |    14.6% |       – |
| all sources | Chao2     |        23 |       57 |       10.0 |   24.9 |    20.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                     | where                                                                             | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------|------:|------:|----------|
| D1  | The wire codec changes ordinary records that look like its number marker                                                   | packages/panel/src/wire.ts:22 (decode)                                            |     – |     0 | low      |
| D2  | A second wire subscriber misses the current state                                                                          | packages/panel/src/wire.ts:42 (wireSource)                                        |     – |     0 | medium   |
| D3  | A synchronous refresh can leave a second page subscription active after teardown                                           | packages/panel/src/wire.ts:68 (serve)                                             |     – |     0 | medium   |
| D4  | A slow ramp to a pause hides marks that are within the plot's mix-time range                                               | packages/panel/src/marks.ts:18 (marksOf)                                          |     – |     0 | medium   |
| D5  | Reverse playback returns marks in descending plot time                                                                     | packages/panel/src/marks.ts:34 (marksOf)                                          |     – |     0 | low      |
| D6  | Refresh can leave plot samples from the previous page                                                                      | packages/panel/src/wire.ts:53 (wireSource.refresh)                                |     – |     0 | medium   |
| D7  | A non-object JSON message throws in both wire receivers                                                                    | packages/panel/src/wire.ts:39 (wireSource), packages/panel/src/wire.ts:72 (serve) |     – |     0 | low      |
| D8  | Reversing a mix can place a past mark ahead of the playhead.                                                               | packages/panel/src/marks.ts:22 (marksOf)                                          |     – |     0 | medium   |
| D9  | Disconnecting the wire during the initial snapshot can leak a listener.                                                    | packages/panel/src/wire.ts:75 (serve)                                             |     – |     0 | medium   |
| D10 | Marks in retained history disappear when the mix clock starts running backward.                                            | packages/panel/src/marks.ts:17 (marksOf)                                          |     – |     0 | medium   |
| D11 | After close, new wire subscriptions can send requests that cannot receive replies.                                         | packages/panel/src/wire.ts:56 (wireSource.close)                                  |     – |     0 | low      |
| D12 | A nonnumeric frame cap disables both limits on retained samples.                                                           | packages/panel/src/store.ts:41 (Samples.push)                                     |     – |     0 | low      |
| D13 | Calling a stale unsubscribe removes a newer subscription made with the same callback                                       | packages/panel/src/wire.ts:87 (wireSource)                                        |     – |     0 | low      |
| D14 | Replaying the cached state to a new subscriber can overwrite a newer event that arrived while it was subscribing           | packages/panel/src/wire.ts:82 (wireSource)                                        |     – |     0 | medium   |
| D15 | A synchronous reply can reach later wire subscribers before the event that triggered it                                    | packages/panel/src/wire.ts:69 (wireSource)                                        |     – |     0 | medium   |
| D16 | Marks on the return leg of a rate ramp disappear                                                                           | packages/panel/src/marks.ts:32 (marksOf)                                          |     – |     0 | medium   |
| D17 | A second wire subscriber opens with an empty plot                                                                          | packages/panel/src/wire.ts:86 (wireSource)                                        |     – |     0 | medium   |
| D18 | Reversing the clock hides marks already in the history window                                                              | packages/panel/src/marks.ts:17 (marksOf)                                          |     – |     0 | medium   |
| D19 | One archived mark hides the live plan                                                                                      | packages/panel/src/marks.ts:50 (marksOf)                                          |     – |     0 | medium   |
| D20 | Backfill timestamps disagree with live samples on a grid                                                                   | packages/panel/src/samples.ts:51 (backfill)                                       |     – |     0 | medium   |
| D21 | The legacy seek counter can falsely acknowledge another viewer's seek                                                      | packages/panel/src/protocol.ts:82 (HoldInfo.seek)                                 |     – |     0 | low      |
| D22 | A viewer identifier is accepted on a seek that cannot acknowledge that viewer                                              | packages/panel/src/protocol.ts:118 (Command)                                      |     2 |     1 | low      |
| D23 | One throwing wire subscriber can leave other subscribers permanently stale                                                 | packages/panel/src/wire.ts:71 (wireSource)                                        |     – |     0 | medium   |
| D24 | Object subject IDs survive pruning as long as the app keeps the objects                                                    | packages/panel/src/ids.ts:32 (Ids.prune)                                          |     – |     0 | medium   |
| D25 | A temporary snapshot send failure permanently disconnects a served wire                                                    | packages/panel/src/wire.ts:155 (serve)                                            |     – |     0 | medium   |
| D26 | A role-only probe overwrites the full pose in the panel                                                                    | packages/panel/src/samples.ts:16 (sampleOf)                                       |     – |     0 | medium   |
| D27 | A later host pull cannot replace an earlier probe in the same frame                                                        | packages/panel/src/samples.ts:16 (sampleOf)                                       |     – |     0 | medium   |
| D28 | Aliased pull columns give different channels the same plotted value                                                        | packages/panel/src/pose.ts:114 (pulledPose)                                       |     – |     0 | low      |
| D29 | Switching to a wire merges subscriptions that share a callback                                                             | packages/panel/src/wire.ts:96 (wireSource)                                        |     – |     0 | low      |
| D30 | Disposing from inside a subscriber delivers teardown events out of order and skips the current event for other subscribers | packages/panel/src/delivery.ts:89 (Delivery.end)                                  |     1 |     5 | medium   |
| D31 | A failed snapshot still calls the subscriber with a partial initial state                                                  | packages/panel/src/delivery.ts:68 (Delivery.subscribe)                            |     1 |     1 | medium   |
| D32 | A wire subscriber that fails its deferred snapshot remains registered                                                      | packages/panel/src/wire.ts:100 (wireSource)                                       |     1 |     4 | medium   |
| D33 | The older-agent mark fallback hides marks reachable before a ramp stops                                                    | packages/panel/src/marks.ts:71 (listed)                                           |     1 |     4 | medium   |
| D34 | A wire source can cache samples that it never replays                                                                      | packages/panel/src/wire.ts:92 (wireSource)                                        |     2 |     3 | low      |
| D35 | A wire subscriber that throws during the DevTools handshake remains registered                                             | packages/panel/src/wire.ts:154 (wireSource)                                       |     3 |     1 | medium   |
| D36 | Arm ownership cannot distinguish panels on separate connections                                                            | packages/panel/src/protocol.ts:134 (Command)                                      |     3 |     1 | medium   |
| D37 | The older-engine marks fallback drops upcoming marks when the mix plays in reverse                                         | packages/panel/src/marks.ts:71 (listed)                                           |     4 |     1 | medium   |
| D38 | A failed refresh can leave an upstream subscription active that nothing can reach to unsubscribe                           | packages/panel/src/wire.ts:198 (serve)                                            |     4 |     1 | medium   |
| D39 | A late wire subscriber can inherit the previous mix's marks                                                                | packages/panel/src/wire.ts:78 (keep)                                              |     5 |     1 | medium   |
| D40 | The legacy marks path shows announcements made for after a reversing clock has stopped                                     | packages/panel/src/marks.ts:73 (listed)                                           |     6 |     3 | medium   |
| D41 | The legacy marks path drops marks on the return leg of a turning ramp                                                      | packages/panel/src/marks.ts:73 (listed)                                           |     6 |     5 | medium   |
| D42 | A refresh requested by an opening callback can keep that callback registered after it throws                               | packages/panel/src/delivery.ts:67 (Delivery.renew)                                |     6 |     2 | medium   |
| D43 | A command raised while building a snapshot can deliver stale state after the command's events                              | packages/panel/src/delivery.ts:107 (Delivery.subscribe)                           |     6 |     2 | medium   |
| D44 | A later subscriber can be replayed the previous subject's voice weights under the new pick                                 | packages/panel/src/wire.ts:90 (wireSource keep)                                   |     6 |     5 | medium   |
| D45 | A buffered hello can leave the wire listener registered if its first snapshot fails                                        | packages/panel/src/wire.ts:208 (serve)                                            |     6 |     2 | low      |
| D46 | A paged-out announcement hides the cancellation of an unrelated cue                                                        | packages/panel/src/marks.ts:49 (unplayedOf)                                       |     6 |     1 | low      |
| D47 | An update already in flight can disable opening error handling before the hello is answered                                | packages/panel/src/wire.ts:105 (wireSource hear)                                  |     6 |     1 | low      |
| D48 | A wire round trip loses the sign of zero in sample values                                                                  | packages/panel/src/wire.ts:21 (encode)                                            |     6 |     2 | low      |
| D49 | The legacy mark path shows announcements beyond the reverse history floor                                                  | packages/panel/src/marks.ts:61 (hostEnd)                                          |     8 |     1 | medium   |
| D50 | The legacy mark path shifts voice marks already passed before a reversal                                                   | packages/panel/src/marks.ts:74 (listed)                                           |     8 |     1 | medium   |
| D51 | A subscription whose snapshot throws can still call its listener during reentrant disposal                                 | packages/panel/src/delivery.ts:140 (Delivery.end)                                 |     8 |     1 | low      |
| D52 | The wire treats a deferred agent snapshot as live events                                                                   | packages/panel/src/wire.ts:186 (serve)                                            |     8 |     2 | medium   |
| D53 | A reentrant wire refresh can leave a new subscriber with state from the old page                                           | packages/panel/src/delivery.ts:66 (Delivery.renew)                                |     9 |     1 | medium   |
| D54 | A failed mount leaves the default history installed and can leave a panel host in the DOM                                  | packages/panel/src/mount.tsx:59 (mount)                                           |     – |     0 | medium   |
| D55 | Unmounting the first default panel disables history for the second panel.                                                  | packages/panel/src/mount.tsx:32 (mount)                                           |     – |     0 | low      |
| D56 | Panels loaded from separate bundles release or restore each other's history incorrectly                                    | packages/panel/src/mount.tsx:20 (takeHistory)                                     |     – |     0 | low      |
| D57 | An armed panel intercepts clicks meant for another mounted panel                                                           | packages/panel/src/mount.tsx:92 (mount)                                           |     – |     0 | low      |
| D58 | Replacing mounted panels can retain every previous history default                                                         | packages/panel/src/mount.tsx:33 (takeHistory)                                     |     – |     0 | low      |
