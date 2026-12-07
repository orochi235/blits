# apps.playground.blits.score: saturation

Repeated blind reviews of the area `apps.playground.blits.score` (6 files, 958 lines) at the frozen commit
`4a9a0d5e88`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: D1 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.26. `skulkr scour report apps.playground.blits.score` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       16 |  16 |       16 |  16 |   0 |          – |      – |        – | $0.33 |    $0.02 |     2.3 |
|   2 | codex  |       19 |   7 |       23 |  11 |  12 |       25.5 |    2.5 |     9.9% | $0.33 |    $0.03 |     2.8 |
|   3 | codex  |       14 |   1 |       24 |   9 |   4 |       30.8 |    6.8 |    12.5% | $0.33 |    $0.04 |     2.4 |
|   4 | codex  |       15 |   3 |       27 |  10 |   4 |       36.4 |    9.4 |    12.1% | $0.29 |    $0.05 |     2.2 |
|   5 | codex  |       17 |   2 |       29 |   8 |   8 |       32.2 |    3.2 |     6.5% | $0.27 |    $0.05 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       29 |       32.2 |    3.2 |     6.5% |       – |
| all sources | Chao2     |         5 |       29 |        5.0 |    3.2 |     6.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                              | where                                                                                                     | first | codex | severity |
|-----|-------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Anchor presets can select a voice outside the asker's group                         | apps/playground/src/blits/groups.ts:39 (waitableOf)                                                       |     1 |     5 | medium   |
| D2  | A combined reparent and kind change is rejected against the old parent              | apps/playground/src/blits/groupEdits.ts:115 (setGroup)                                                    |     1 |     5 | low      |
| D3  | An empty imported group ID bypasses cycle detection                                 | apps/playground/src/blits/groups.ts:53 (treeFault)                                                        |     1 |     5 | low      |
| D4  | Dragging a clip under a backward owner uses the wrong starting position             | apps/playground/src/blits/score.ts:225 (startOf)                                                          |     1 |     5 | medium   |
| D5  | Redrawing an anchor can silently preserve its old timing                            | apps/playground/src/blits/score.ts:208 (edited)                                                           |     1 |     4 | medium   |
| D6  | A linked blend can end up with anchors to its own members                           | apps/playground/src/blits/score.ts:202 (edited)                                                           |     1 |     3 | medium   |
| D7  | The score keeps drawing a clip after its anchored end                               | apps/playground/src/blits/score.ts:95 (clipsOf)                                                           |     1 |     2 | medium   |
| D8  | A score link can create a circular placement between ordinary clips                 | apps/playground/src/blits/score.ts:202 (edited)                                                           |     1 |     1 | medium   |
| D9  | Tag queries omit groups that blits can select                                       | apps/playground/src/blits/timing.ts:94 (Builder.source)                                                   |     1 |     5 | medium   |
| D10 | Query anchors omit matching host announcements                                      | apps/playground/src/blits/timing.ts:94 (Builder.source)                                                   |     1 |     5 | medium   |
| D11 | Announcements with the same name on different scores share one Timing node          | apps/playground/src/blits/timing.ts:74 (Builder.mark), apps/playground/src/blits/timing.ts:235 (liveOf)   |     1 |     4 | medium   |
| D12 | A plain anchor can show an announcement outside its lookup scope                    | apps/playground/src/blits/timing.ts:90 (Builder.source)                                                   |     1 |     2 | medium   |
| D13 | A join can light before the query resolver's chosen voice reaches its mark          | apps/playground/src/blits/timing.ts:287 (lit)                                                             |     1 |     5 | medium   |
| D14 | Timing marks a voice fully in as soon as it starts                                  | apps/playground/src/blits/timing.ts:263 (PAST), apps/playground/src/blits/timing.ts:298 (lit)             |     1 |     5 | medium   |
| D15 | Timing omits the fixed placements that groups use                                   | apps/playground/src/blits/timing.ts:166 (timingOf)                                                        |     1 |     3 | low      |
| D16 | Empty query filters turn into unfiltered named links                                | apps/playground/src/blits/score.ts:33 (targetOf), apps/playground/src/blits/timing.ts:87 (Builder.source) |     1 |     4 | low      |
| D17 | Renaming a level can duplicate a displayed name when an imported name has padding.  | apps/playground/src/blits/edit.ts:104 (nameFree)                                                          |     2 |     2 | medium   |
| D18 | Score links place the built-in in, coast, and out marks at the wrong times.         | apps/playground/src/blits/score.ts:17 (innerMark)                                                         |     2 |     1 | medium   |
| D19 | The styling of a score link to a repeated target depends on branch order.           | apps/playground/src/blits/score.ts:145 (joinedLinks)                                                      |     2 |     2 | low      |
| D20 | Timing drops a dependency when imported IDs produce colliding edge keys.            | apps/playground/src/blits/timing.ts:70 (Builder.edge)                                                     |     2 |     1 | low      |
| D21 | Timing shows coast as unreached during a live voice's explicit tail.                | apps/playground/src/blits/timing.ts:266 (PAST)                                                            |     2 |     1 | low      |
| D22 | Timing draws an end dependency when a queue fit overlaps its children.              | apps/playground/src/blits/timing.ts:201 (timingOf)                                                        |     2 |     2 | medium   |
| D23 | Creating a fresh score role can activate an unused saved blend.                     | apps/playground/src/blits/score.ts:164 (freshRole)                                                        |     2 |     1 | low      |
| D24 | Distinct joined links can collide when imported IDs contain punctuation.            | apps/playground/src/blits/score.ts:142 (joinedLinks)                                                      |     3 |     2 | low      |
| D25 | Level validation accepts names that differ only in leading or trailing whitespace.  | apps/playground/src/blits/edit.ts:114 (levelsOk)                                                          |     4 |     2 | low      |
| D26 | Score and Timing select a voice when a later announcement should win the same name. | apps/playground/src/blits/score.ts:108 (clipsOf)                                                          |     4 |     1 | medium   |
| D27 | Timing reports a coast mark after a voice is cut short.                             | apps/playground/src/blits/timing.ts:266 (PAST)                                                            |     4 |     2 | medium   |
| D28 | The ancestor walk stops before an owner with an empty ID                            | apps/playground/src/blits/groups.ts:30 (ancestorsOf)                                                      |     5 |     1 | low      |
| D29 | Turning a backward owner into a span leaves it unable to compile                    | apps/playground/src/blits/groupEdits.ts:113 (setGroup)                                                    |     5 |     1 | medium   |
