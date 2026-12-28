# apps.playground.blits.course: saturation

Repeated blind reviews of the area `apps.playground.blits.course` (7 files, 818 lines) at the frozen commit
`ea32e789bd`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D53 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.33. `skulkr ledger report apps.playground.blits.course` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        3 |   3 |        3 |   3 |   0 |          – |      – |        – | $0.33 |    $0.11 |     1.8 |
|   2 | codex  |        3 |   1 |        5 |   4 |   1 |        6.5 |    1.5 |    44.4% | $0.41 |    $0.15 |     2.4 |
|   3 | codex  |        5 |   2 |        7 |   4 |   2 |        9.7 |    2.7 |    24.2% | $0.43 |    $0.17 |     2.5 |
|   4 | codex  |        4 |   1 |        8 |   4 |   2 |       11.0 |    3.0 |    20.0% | $0.38 |    $0.19 |     2.0 |
|   5 | codex  |        3 |   0 |        8 |   4 |   1 |       10.4 |    2.4 |    19.8% | $0.39 |    $0.24 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        18 |       20 |       31.8 |   11.8 |    22.2% |       – |
| all sources | Chao2     |        18 |       20 |        5.0 |   11.8 |    22.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                                                                 | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Score traces skip stateful playback on frames between samples                                  | apps/playground/src/blits/course.ts:126 (tracing)                                                     |     – |     0 | medium   |
| D2  | The score can sample the wrong frame when the composition ends between frames                  | apps/playground/src/blits/course.ts:54 (frames)                                                       |     – |     0 | low      |
| D3  | Score weights can reuse a previous frame's readings after a failed pull                        | apps/playground/src/blits/course.ts:85 (weighing)                                                     |     – |     0 | medium   |
| D4  | A fully transparent multiply voice can show an opaque color track                              | apps/playground/src/blits/course.ts:143 (tracing)                                                     |     – |     0 | medium   |
| D5  | Solo traces skip the frame reads that drive stateful signals                                   | apps/playground/src/blits/course.ts:124 (tracing)                                                     |     – |     0 | medium   |
| D6  | Custom score sampling counts can make track construction throw                                 | apps/playground/src/blits/course.ts:167 (tracksOf)                                                    |     – |     0 | low      |
| D7  | Nearest-frame sampling shifts earlier samples when the last frame is short                     | apps/playground/src/blits/course.ts:54 (frames)                                                       |     – |     0 | low      |
| D8  | A transparent multiply layer produces an opaque color on the score                             | apps/playground/src/blits/course.ts:143 (tracing)                                                     |     – |     0 | medium   |
| D9  | Solo tracks omit numeric channels set to Last.                                                 | apps/playground/src/blits/course.ts:78 (coursesOf)                                                    |     – |     0 | medium   |
| D10 | Recomputing tracks can block the editor on supported large compositions.                       | apps/playground/src/blits/course.ts:49 (coursesOf)                                                    |     – |     0 | medium   |
| D11 | Course sampling leaves the final partial frame unrepresented.                                  | apps/playground/src/blits/course.ts:41 (coursesOf)                                                    |     – |     0 | medium   |
| D12 | Bare groups can show full course weight before starting.                                       | apps/playground/src/blits/course.ts:54 (coursesOf)                                                    |     – |     0 | medium   |
| D13 | A failed solo pull can throw out of track generation.                                          | apps/playground/src/blits/course.ts:59 (coursesOf)                                                    |     – |     0 | medium   |
| D14 | An unwritten color can appear as a changing color track                                        | apps/playground/src/blits/course.ts:64 (coursesOf)                                                    |     – |     0 | low      |
| D15 | The score sampler creates unnamed mixes                                                        | apps/playground/src/blits/course.ts:32 (coursesOf)                                                    |     – |     0 | low      |
| D16 | Course sampling skips a composition endpoint just past a 60 Hz frame                           | apps/playground/src/blits/course.ts:56 (frames)                                                       |     – |     0 | low      |
| D17 | Blend modes in score tracks use the default blue even when the stage uses the theme accent     | apps/playground/src/blits/course.ts:135 (tracing)                                                     |     – |     0 | medium   |
| D18 | Score weights and color traces can be joined to a different sampling grid.                     | apps/playground/src/blits/course.ts:184 (tracksOf)                                                    |     – |     0 | low      |
| D19 | The score turns a short rotation into a large reverse jump.                                    | apps/playground/src/blits/course.ts:194 (tracksOf)                                                    |     – |     0 | medium   |
| D20 | One failed bulk pull erases every voice and group weight at that sample.                       | apps/playground/src/blits/course.ts:103 (weighing)                                                    |     – |     0 | medium   |
| D21 | Angle tracks can erase whole turns between score samples.                                      | apps/playground/src/blits/course.ts:215 (tracksOf)                                                    |     – |     0 | medium   |
| D22 | Weight tracks hide a voice that freezes before its cue.                                        | apps/playground/src/blits/course.ts:105 (weighing)                                                    |     – |     0 | medium   |
| D23 | Group weight tracks keep a subject's strength after the last child contributing to it leaves   | apps/playground/src/blits/course.ts:105 (weighing)                                                    |     – |     0 | medium   |
| D24 | The course erases a pending owner's weight even when a frozen child uses it                    | apps/playground/src/blits/course.ts:105 (weighing)                                                    |     – |     0 | medium   |
| D25 | A group weight track drops a recorded positive weight when its only child sits at zero weight  | apps/playground/src/blits/course.ts:117 (weighing)                                                    |     – |     0 | medium   |
| D26 | Color tracks parse valid CSS backdrop colors as the wrong underlay                             | apps/playground/src/blits/course.ts:154 (tracing)                                                     |     – |     0 | medium   |
| D27 | Score playback previews ignore authored subject placement.                                     | apps/playground/src/blits/course.ts:114 (weighing), apps/playground/src/blits/course.ts:190 (tracing) |     – |     0 | medium   |
| D28 | An unwritten mean offset aborts all score traces.                                              | apps/playground/src/blits/course.ts:15 (tracing)                                                      |     – |     0 | medium   |
| D29 | Score tracks omit recorded level changes.                                                      | apps/playground/src/blits/course.ts:114 (weighing), apps/playground/src/blits/course.ts:190 (tracing) |     – |     0 | medium   |
| D30 | A zero-weight child makes the score hide a live owner's weight.                                | apps/playground/src/blits/course.ts:139 (weighing)                                                    |     – |     0 | medium   |
| D31 | Fast forward turns unwrap as backward turns in score traces.                                   | apps/playground/src/blits/course.ts:234 (advanceTurn)                                                 |     2 |     1 | medium   |
| D32 | Average-color tracks use a different underlay from the stage.                                  | apps/playground/src/blits/course.ts:179 (tracing)                                                     |     – |     0 | low      |
| D33 | Moving a backward voice into a span leaves it unplayable                                       | apps/playground/src/blits/groupEdits.ts:12 (placedUnder)                                              |     – |     0 | medium   |
| D34 | Adding a level can create a duplicate name that prevents reloading                             | apps/playground/src/blits/edit.ts:91 (addLevel)                                                       |     – |     0 | medium   |
| D35 | A loaded backward span silently drops unrelated edits                                          | apps/playground/src/blits/groupEdits.ts:115 (setGroup)                                                |     – |     0 | medium   |
| D36 | Moving a blend into a group can leave the stored voices out of cue order                       | apps/playground/src/blits/groupEdits.ts:97 (joinGroup)                                                |     – |     0 | low      |
| D37 | Deleting a group leaves other clips waiting on its marks.                                      | apps/playground/src/blits/groupEdits.ts:73 (deleteGroup)                                              |     – |     0 | medium   |
| D38 | Moving a clip into an owner can strand its sibling-scoped anchor.                              | apps/playground/src/blits/groupEdits.ts:98 (joinGroup)                                                |     – |     0 | medium   |
| D39 | Moving a blend into a group can reverse its stops                                              | apps/playground/src/blits/groupEdits.ts:97 (joinGroup)                                                |     – |     0 | medium   |
| D40 | Moving a reverse-playing voice into a span leaves it uncued.                                   | apps/playground/src/blits/groupEdits.ts:14 (placedUnder)                                              |     – |     0 | medium   |
| D41 | Adding a level can make a loadable composition fail to reload                                  | apps/playground/src/blits/edit.ts:93 (addLevel)                                                       |     – |     0 | low      |
| D42 | A combined reparent and kind change is rejected against the old parent                         | apps/playground/src/blits/groupEdits.ts:115 (setGroup)                                                |     – |     0 | low      |
| D43 | Renaming a level can duplicate a displayed name when an imported name has padding.             | apps/playground/src/blits/edit.ts:104 (nameFree)                                                      |     – |     0 | medium   |
| D44 | Level validation accepts names that differ only in leading or trailing whitespace.             | apps/playground/src/blits/edit.ts:114 (levelsOk)                                                      |     – |     0 | low      |
| D45 | Turning a backward owner into a span leaves it unable to compile                               | apps/playground/src/blits/groupEdits.ts:113 (setGroup)                                                |     – |     0 | medium   |
| D46 | Moving a voice can create a cycle between two previously working anchors.                      | apps/playground/src/blits/groupEdits.ts:119 (joinGroup)                                               |     – |     0 | medium   |
| D47 | Renaming a group strands voices anchored to its name                                           | apps/playground/src/blits/groupEdits.ts:147 (setGroup)                                                |     – |     0 | medium   |
| D48 | Editing a group's tags or marks can leave an existing anchor that refers to them unresolved    | apps/playground/src/blits/groupEdits.ts:149 (setGroup)                                                |     – |     0 | medium   |
| D49 | Group edits can place an aperiodic function voice inside a span, which cannot play it          | apps/playground/src/blits/groupEdits.ts:112 (joinGroup)                                               |     – |     0 | medium   |
| D50 | Setting a group's anchor in the panel accepts a wait that wiring later refuses                 | apps/playground/src/blits/groupEdits.ts:149 (setGroup)                                                |     – |     0 | medium   |
| D51 | The letter limit still segments and allocates for the whole of a large paste before truncating | apps/playground/src/blits/edit.ts:42 (lettersOf)                                                      |     – |     0 | low      |
| D52 | Adding an empty group can break a working last-match anchor                                    | apps/playground/src/blits/groupEdits.ts:67 (addGroup)                                                 |     – |     0 | medium   |
| D53 | Deleting a nested span can leave a blend in an incompatible parent span                        | apps/playground/src/blits/groupEdits.ts:98 (deleteGroup)                                              |     1 |     5 | medium   |
| D54 | A child's fade-in mark can revive a stale group weight on subjects it never targets            | apps/playground/src/blits/course.ts:149 (weighing)                                                    |     1 |     4 | medium   |
| D55 | Angle tracks jump a full turn when a weighted spin crosses the wrap point                      | apps/playground/src/blits/course.ts:238 (advanceTurn)                                                 |     1 |     1 | medium   |
| D56 | The group weight track misses a staggered child's first fade frame                             | apps/playground/src/blits/course.ts:135 (weighing)                                                    |     2 |     3 | low      |
| D57 | Recording across a loop silently drops slider moves at the start of the new lap                | apps/playground/src/blits/moves.ts:34 (createTake)                                                    |     3 |     1 | medium   |
| D58 | A full level recording silently ignores a later take                                           | apps/playground/src/blits/moves.ts:57 (withTake)                                                      |     3 |     2 | medium   |
| D59 | Resubmitting an unchanged level bound rebuilds a score with recorded moves                     | apps/playground/src/blits/edit.ts:204 (tuneLevel)                                                     |     4 |     1 | low      |
