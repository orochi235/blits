# apps.playground.blits.anchor: saturation

Repeated blind reviews of the area `apps.playground.blits.anchor` (4 files, 803 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D47 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.15. `skulkr ledger report apps.playground.blits.anchor` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.36 |    $0.09 |     2.5 |
|   2 | codex  |        5 |   1 |        5 |   1 |   4 |        5.1 |    0.1 |     1.2% | $0.46 |    $0.16 |     3.1 |
|   3 | codex  |        4 |   1 |        6 |   2 |   1 |        6.3 |    0.3 |    10.3% | $0.34 |    $0.19 |     2.7 |
|   4 | codex  |        8 |   4 |       10 |   5 |   1 |       13.8 |    3.8 |    21.0% | $0.34 |    $0.15 |     2.8 |
|   5 | codex  |        6 |   2 |       12 |   6 |   1 |       18.0 |    6.0 |    20.5% | $0.32 |    $0.15 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        19 |       38 |      100.6 |   62.6 |    32.2% |       – |
| all sources | Chao2     |        19 |       38 |        5.0 |   62.6 |    32.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                               | where                                                                                               | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Dragging an announced mark creates an anchor to the diagram ID suffix                                                | apps/playground/src/blits/wire.ts:106 (wired)                                                       |     – |     0 | medium   |
| D2  | Wiring a timing edge can create a placement cycle                                                                    | apps/playground/src/blits/wire.ts:109 (wired)                                                       |     – |     0 | medium   |
| D3  | Wiring between blend members creates a shared anchor one member cannot resolve                                       | apps/playground/src/blits/wire.ts:80 (placed)                                                       |     – |     0 | medium   |
| D4  | Wiring a mark to a same-named item rejects valid cross-score anchors.                                                | apps/playground/src/blits/wire.ts:76 (placed)                                                       |     – |     0 | medium   |
| D5  | Wiring rejects an anchor with an independent fallback.                                                               | apps/playground/src/blits/wire.ts:87 (placed)                                                       |     – |     0 | medium   |
| D6  | Wiring can miss a placement cycle that passes through a plain owner's end.                                           | apps/playground/src/blits/wire.ts:87 (placed)                                                       |     – |     0 | medium   |
| D7  | An optional cyclic branch blocks an otherwise valid timing wire.                                                     | apps/playground/src/blits/anchor.ts:138 (waitsOnSelf)                                               |     – |     0 | medium   |
| D8  | A blend cannot be wired to a host mark named after one of its members.                                               | apps/playground/src/blits/anchor.ts:142 (waitsOnSelf)                                               |     – |     0 | medium   |
| D9  | The cycle checker misses a plain owner's dependency on its children.                                                 | apps/playground/src/blits/anchor.ts:158 (waitsOnSelf)                                               |     – |     0 | medium   |
| D10 | Moving the selected tag match can leave an anchor waiting on a missing mark.                                         | apps/playground/src/blits/anchor.ts:88 (losesAnchor)                                                |     – |     0 | medium   |
| D11 | The wire cycle check uses row order for blend candidates that are cued together.                                     | apps/playground/src/blits/anchor.ts:133 (waitsOnSelf)                                               |     – |     0 | medium   |
| D12 | Placement JSON rejects empty-name queries that playback can resolve.                                                 | apps/playground/src/blits/anchor.ts:206 (queryFault)                                                |     – |     0 | low      |
| D13 | A cyclic candidate causes the editor to reject a time-based query even when an independent candidate can satisfy it. | apps/playground/src/blits/anchor.ts:148 (waitsOnSelf)                                               |     – |     0 | medium   |
| D14 | The cycle checker reports a self-reference even when the query filters out the asker.                                | apps/playground/src/blits/anchor.ts:141 (waitsOnSelf)                                               |     – |     0 | low      |
| D15 | Wiring an announced mark can silently anchor to a voice with the same name.                                          | apps/playground/src/blits/anchor.ts:43 (markQueryFor)                                               |     – |     0 | medium   |
| D16 | Dragging an announced mark to a grouped item creates a wait that cannot resolve                                      | apps/playground/src/blits/wire.ts:76 (placed)                                                       |     – |     0 | medium   |
| D17 | Timing drags can create anchor cycles that make a voice fail to cue                                                  | apps/playground/src/blits/wire.ts:109 (wired)                                                       |     – |     0 | medium   |
| D18 | Wiring one blend member to another installs a self-reference                                                         | apps/playground/src/blits/wire.ts:78 (placed)                                                       |     – |     0 | medium   |
| D19 | A timing wire can bind to a different voice with the same name.                                                      | apps/playground/src/blits/wire.ts:77 (placed)                                                       |     – |     0 | medium   |
| D20 | Wiring a specific announcement can bind to a different announcement                                                  | apps/playground/src/blits/wire.ts:115 (wired)                                                       |     – |     0 | medium   |
| D21 | A voice cannot be wired to a host announcement with its own name                                                     | apps/playground/src/blits/wire.ts:76 (placed)                                                       |     – |     0 | medium   |
| D22 | Wiring rejects a valid dependency with an independent any branch                                                     | apps/playground/src/blits/wire.ts:87 (placed)                                                       |     – |     0 | medium   |
| D23 | A wire cannot use an explicitly named score to reach another group                                                   | apps/playground/src/blits/wire.ts:80 (placed)                                                       |     – |     0 | low      |
| D24 | An announcement in the middle of a score cannot be wired even when its tag is unique                                 | apps/playground/src/blits/wire.ts:79 (queryForMark)                                                 |     – |     0 | low      |
| D25 | An omitted voice can stop a wire to the last announcement from being made.                                           | apps/playground/src/blits/wire.ts:79 (queryForMark)                                                 |     – |     0 | medium   |
| D26 | A wire to a host mark passes the editor's check but fails the engine's cue check                                     | apps/playground/src/blits/wire.ts:82 (queryForMark), apps/playground/src/blits/wire.ts:107 (placed) |     – |     0 | medium   |
| D27 | Wiring requires an announcement's tag to be unique even when the first tagged match already identifies it            | apps/playground/src/blits/wire.ts:89 (queryForMark)                                                 |     – |     0 | low      |
| D28 | The placement editor refuses valid anchors nested five levels deep                                                   | apps/playground/src/blits/anchor.ts:52 (anchorFault)                                                |     – |     0 | low      |
| D29 | The beat preset waits forever inside an owner                                                                        | apps/playground/src/blits/anchor.ts:124 (PLACEMENTS)                                                |     – |     0 | medium   |
| D30 | The anchor writer can generate a name that its parser rejects.                                                       | apps/playground/src/blits/anchor.ts:36 (queryFault)                                                 |     – |     0 | low      |
| D31 | A middle announcement cannot be wired as the last occurrence of its tag                                              | apps/playground/src/blits/wire.ts:89 (queryForMark)                                                 |     – |     0 | medium   |
| D32 | Turning on a blend can strand a follower waiting for a member's end                                                  | apps/playground/src/blits/anchor.ts:133 (losesAnchor)                                               |     – |     0 | medium   |
| D33 | An omitted voice can hide the loss of the actual target of a custom-mark anchor                                      | apps/playground/src/blits/anchor.ts:132 (losesAnchor)                                               |     – |     0 | medium   |
| D34 | A voice without the requested custom mark can mask a blend's anchor cycle                                            | apps/playground/src/blits/anchor.ts:206 (waitsOnSelf)                                               |     – |     0 | medium   |
| D35 | An item wire can anchor to a live announcement instead of its source                                                 | apps/playground/src/blits/anchor.ts:58 (findsOnly)                                                  |     – |     0 | medium   |
| D36 | Anchor presets offer voices that failed to cue as their targets                                                      | apps/playground/src/blits/anchor.ts:255 (waitableOf)                                                |     – |     0 | medium   |
| D37 | The first-voice-by-tag preset can start from a host announcement instead of a voice                                  | apps/playground/src/blits/anchor.ts:393 (PLACEMENTS)                                                |     – |     0 | medium   |
| D38 | A wire to the only authored announcement can switch to a later live announcement                                     | apps/playground/src/blits/wire.ts:86 (queryForMark)                                                 |     – |     0 | medium   |
| D39 | The last-pass anchor preset can wait forever on a newly added voice                                                  | apps/playground/src/blits/anchor.ts:421 (presetFault)                                               |     – |     0 | low      |
| D40 | A same-name voice blocks wiring to the last announcement even when a tag excludes the voice                          | apps/playground/src/blits/wire.ts:89 (queryForMark)                                                 |     – |     0 | medium   |
| D41 | Anchor presets insert a wait on a custom mark that the suggested voice does not have                                 | apps/playground/src/blits/anchor.ts:380 (PLACEMENTS)                                                |     – |     0 | medium   |
| D42 | Switching a blend to repeat forever drops an existing coast anchor without tripping the edit guard                   | apps/playground/src/blits/anchor.ts:133 (losesAnchor)                                               |     – |     0 | medium   |
| D43 | The anchor preset suggests a blend sibling even when the shared anchor would make that sibling wait on itself        | apps/playground/src/blits/anchor.ts:255 (waitableOf)                                                |     – |     0 | low      |
| D44 | The cycle check still treats an owner with an explicit end as depending on its children's coast                      | apps/playground/src/blits/anchor.ts:198 (waitsOnSelf)                                               |     – |     0 | medium   |
| D45 | The cycle check lets an owner be wired to start at its own child's start                                             | apps/playground/src/blits/anchor.ts:208 (waitsOnSelf)                                               |     – |     0 | medium   |
| D46 | The beat presets can select a voice instead of an authored beat                                                      | apps/playground/src/blits/anchor.ts:273 (PLACEMENTS)                                                |     1 |     3 | medium   |
| D47 | An unrelated synthetic announcement can hide a placement cycle                                                       | apps/playground/src/blits/anchorFaults.ts:86 (awaited)                                              |     1 |     5 | medium   |
| D48 | The checker stops looking for deferred end marks once every start is placed                                          | apps/playground/src/blits/anchorFaults.ts:67 (marksIn)                                              |     1 |     4 | medium   |
| D49 | The wire picker misses time-extreme queries narrowed by a tag                                                        | apps/playground/src/blits/pickQuery.ts:24 (queriesFor)                                              |     1 |     4 | medium   |
| D50 | Voice presets can switch to a later live announcement with the same name as the suggested voice                      | apps/playground/src/blits/anchor.ts:129 (waitableOf)                                                |     2 |     1 | medium   |
| D51 | Anchor checks use score row order where blends change the actual cue order                                           | apps/playground/src/blits/anchorFaults.ts:34 (settle)                                               |     3 |     3 | medium   |
| D52 | The mark preset gives up after the first eligible voice instead of trying later voices                               | apps/playground/src/blits/anchor.ts:135 (waitableOf)                                                |     4 |     1 | low      |
| D53 | An expired mark still counts as an answer to a next query                                                            | apps/playground/src/blits/anchorFaults.ts:142 (answered)                                            |     4 |     1 | medium   |
| D54 | A mark with the right time cannot be wired when a voice shares its name                                              | apps/playground/src/blits/pickQuery.ts:18 (picked)                                                  |     4 |     1 | medium   |
| D55 | A custom mark accepted by the loader cannot be referenced in placement JSON                                          | apps/playground/src/blits/anchor.ts:177 (anchorFault)                                               |     4 |     2 | low      |
| D56 | The anchor checker misses future answers when the first playback step places nothing                                 | apps/playground/src/blits/anchorFaults.ts:70 (marksIn)                                              |     5 |     1 | medium   |
| D57 | Wiring the first writer of a channel can fail when the source shares its name                                        | apps/playground/src/blits/pickQuery.ts:34 (queriesFor)                                              |     5 |     1 | medium   |
