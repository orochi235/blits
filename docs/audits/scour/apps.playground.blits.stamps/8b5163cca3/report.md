# apps.playground.blits.stamps: saturation

Repeated blind reviews of the area `apps.playground.blits.stamps` (9 files, 874 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.11. `skulkr scour report apps.playground.blits.stamps` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.33 |    $0.07 |     2.5 |
|   2 | codex  |        7 |   4 |        9 |   6 |   3 |       12.0 |    3.0 |    25.0% | $0.30 |    $0.07 |     2.4 |
|   3 | codex  |        5 |   1 |       10 |   6 |   1 |       15.0 |    5.0 |    30.3% | $0.34 |    $0.10 |     2.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        16 |       20 |       59.6 |   39.6 |    36.4% |       – |
| all sources | Chao2     |        16 |       20 |        3.0 |   39.6 |    36.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                 | where                                                                                                 | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | An around-based stagger preview treats every plotted position as missing.                                              | apps/playground/src/blits/stamps.ts:61 (delaysOf)                                                     |     – |     0 | medium   |
| D2  | A dynamic radius causes the pointer's circle collection to grow without bound.                                         | apps/playground/src/blits/pointer.ts:37 (Pointer.aroundIn)                                            |     – |     0 | medium   |
| D3  | An invalid easing leaves an unused circle behind on every retry.                                                       | apps/playground/src/blits/pointer.ts:45 (Pointer.aroundIn)                                            |     – |     0 | medium   |
| D4  | Escaped around identifiers compile without plotting subjects.                                                          | apps/playground/src/blits/pointer.ts:61 (namesAround)                                                 |     – |     0 | low      |
| D5  | An easing literal in a weight allocates a permanent pointer circle on every read.                                      | apps/playground/src/blits/pointer.ts:42 (Pointer.aroundIn)                                            |     – |     0 | medium   |
| D6  | Reapplying delay stamps duplicates the spread parameter.                                                               | apps/playground/src/blits/stamps.ts:92 (stampDelays)                                                  |     – |     0 | low      |
| D7  | A line break before an around argument list disables pointer weights                                                   | apps/playground/src/blits/pointer.ts:45 (usesAround)                                                  |     – |     0 | medium   |
| D8  | A weight that constructs around on each read leaks circles                                                             | apps/playground/src/blits/pointer.ts:36 (Pointer.aroundIn)                                            |     – |     0 | medium   |
| D9  | Aliasing around disables its subject positions.                                                                        | apps/playground/src/blits/pointer.ts:45 (usesAround)                                                  |     – |     0 | medium   |
| D10 | A NaN voice weight masks valid weights on the same channel                                                             | apps/playground/src/blits/stamps.ts:19 (stampWeights)                                                 |     – |     0 | low      |
| D11 | Restamping a broken stagger preserves the old delay preview.                                                           | apps/playground/src/blits/stamps.ts:93 (stampDelays)                                                  |     – |     0 | low      |
| D12 | Building a flow preview broadcasts a spurious mix lifecycle to the debug panel                                         | apps/playground/src/blits/stamps.ts:63 (previewScopeOf)                                               |     – |     0 | low      |
| D13 | Blended voices display a weight the engine discards.                                                                   | apps/playground/src/blits/flow.ts:81 (flowOf)                                                         |     – |     0 | low      |
| D14 | Valid expressions with trailing comments or redundant grouping are marked faulted                                      | apps/playground/src/blits/flow.ts:51 (parse)                                                          |     – |     0 | medium   |
| D15 | A recognized signal call hides level dependencies inside its arguments                                                 | apps/playground/src/blits/flow.ts:120 (Builder.signal)                                                |     – |     0 | medium   |
| D16 | The combined diagram loses flow parameters when a group gains children                                                 | apps/playground/src/blits/both.ts:35 (bothOf)                                                         |     – |     0 | medium   |
| D17 | An inherited property can cause a plain role to be classified as a blend.                                              | apps/playground/src/blits/flow.ts:228 (flowOf)                                                        |     – |     0 | medium   |
| D18 | Flow dependency extraction misses signals inside expression bodies.                                                    | apps/playground/src/blits/flow.ts:146 (Builder.inputs)                                                |     – |     0 | medium   |
| D19 | Rewiring a nested operator can copy references to out-of-scope variables.                                              | apps/playground/src/blits/flow.ts:129 (Builder.signal)                                                |     – |     0 | medium   |
| D20 | A blend expression can overwrite another voice's signal flow.                                                          | apps/playground/src/blits/flow.ts:242 (flowOf)                                                        |     – |     0 | low      |
| D21 | Both sends a boxed group's weight to a port the box does not have                                                      | apps/playground/src/blits/both.ts:54 (bothOf)                                                         |     – |     0 | medium   |
| D22 | Boxing a group can erase its fault indicator.                                                                          | apps/playground/src/blits/both.ts:25 (bothOf)                                                         |     – |     0 | low      |
| D23 | Patch expressions do not contribute their signal dependencies to the flow.                                             | apps/playground/src/blits/flow.ts:86 (flowOf)                                                         |     – |     0 | medium   |
| D24 | Blend steps show the selector as each member's weight                                                                  | apps/playground/src/blits/flow.ts:88 (flowOf)                                                         |     – |     0 | medium   |
| D25 | Both leaves a grouped voice's processing steps outside its group                                                       | apps/playground/src/blits/both.ts:25 (bothOf)                                                         |     – |     0 | low      |
| D26 | Score traces skip stateful playback on frames between samples                                                          | apps/playground/src/blits/course.ts:126 (tracing)                                                     |     – |     0 | medium   |
| D27 | The score can sample the wrong frame when the composition ends between frames                                          | apps/playground/src/blits/course.ts:54 (frames)                                                       |     – |     0 | low      |
| D28 | Score weights can reuse a previous frame's readings after a failed pull                                                | apps/playground/src/blits/course.ts:85 (weighing)                                                     |     – |     0 | medium   |
| D29 | A fully transparent multiply voice can show an opaque color track                                                      | apps/playground/src/blits/course.ts:143 (tracing)                                                     |     – |     0 | medium   |
| D30 | Solo traces skip the frame reads that drive stateful signals                                                           | apps/playground/src/blits/course.ts:124 (tracing)                                                     |     – |     0 | medium   |
| D31 | Custom score sampling counts can make track construction throw                                                         | apps/playground/src/blits/course.ts:167 (tracksOf)                                                    |     – |     0 | low      |
| D32 | Nearest-frame sampling shifts earlier samples when the last frame is short                                             | apps/playground/src/blits/course.ts:54 (frames)                                                       |     – |     0 | low      |
| D33 | A transparent multiply layer produces an opaque color on the score                                                     | apps/playground/src/blits/course.ts:143 (tracing)                                                     |     – |     0 | medium   |
| D34 | Solo tracks omit numeric channels set to Last.                                                                         | apps/playground/src/blits/course.ts:78 (coursesOf)                                                    |     – |     0 | medium   |
| D35 | Recomputing tracks can block the editor on supported large compositions.                                               | apps/playground/src/blits/course.ts:49 (coursesOf)                                                    |     – |     0 | medium   |
| D36 | Course sampling leaves the final partial frame unrepresented.                                                          | apps/playground/src/blits/course.ts:41 (coursesOf)                                                    |     – |     0 | medium   |
| D37 | Bare groups can show full course weight before starting.                                                               | apps/playground/src/blits/course.ts:54 (coursesOf)                                                    |     – |     0 | medium   |
| D38 | A failed solo pull can throw out of track generation.                                                                  | apps/playground/src/blits/course.ts:59 (coursesOf)                                                    |     – |     0 | medium   |
| D39 | An unwritten color can appear as a changing color track                                                                | apps/playground/src/blits/course.ts:64 (coursesOf)                                                    |     – |     0 | low      |
| D40 | The score sampler creates unnamed mixes                                                                                | apps/playground/src/blits/course.ts:32 (coursesOf)                                                    |     – |     0 | low      |
| D41 | Course sampling skips a composition endpoint just past a 60 Hz frame                                                   | apps/playground/src/blits/course.ts:56 (frames)                                                       |     – |     0 | low      |
| D42 | Blend modes in score tracks use the default blue even when the stage uses the theme accent                             | apps/playground/src/blits/course.ts:135 (tracing)                                                     |     – |     0 | medium   |
| D43 | Score weights and color traces can be joined to a different sampling grid.                                             | apps/playground/src/blits/course.ts:184 (tracksOf)                                                    |     – |     0 | low      |
| D44 | The score turns a short rotation into a large reverse jump.                                                            | apps/playground/src/blits/course.ts:194 (tracksOf)                                                    |     – |     0 | medium   |
| D45 | One failed bulk pull erases every voice and group weight at that sample.                                               | apps/playground/src/blits/course.ts:103 (weighing)                                                    |     – |     0 | medium   |
| D46 | Angle tracks can erase whole turns between score samples.                                                              | apps/playground/src/blits/course.ts:215 (tracksOf)                                                    |     – |     0 | medium   |
| D47 | Weight tracks hide a voice that freezes before its cue.                                                                | apps/playground/src/blits/course.ts:105 (weighing)                                                    |     – |     0 | medium   |
| D48 | Group weight tracks keep a subject's strength after the last child contributing to it leaves                           | apps/playground/src/blits/course.ts:105 (weighing)                                                    |     – |     0 | medium   |
| D49 | The course erases a pending owner's weight even when a frozen child uses it                                            | apps/playground/src/blits/course.ts:105 (weighing)                                                    |     – |     0 | medium   |
| D50 | A group weight track drops a recorded positive weight when its only child sits at zero weight                          | apps/playground/src/blits/course.ts:117 (weighing)                                                    |     – |     0 | medium   |
| D51 | Color tracks parse valid CSS backdrop colors as the wrong underlay                                                     | apps/playground/src/blits/course.ts:154 (tracing)                                                     |     – |     0 | medium   |
| D52 | A target that excludes every subject empties the clip only when a stagger is present; without one the clip still draws | apps/playground/src/blits/stagger.ts:15 (delaysIn)                                                    |     – |     0 | medium   |
| D53 | Score playback previews ignore authored subject placement.                                                             | apps/playground/src/blits/course.ts:114 (weighing), apps/playground/src/blits/course.ts:190 (tracing) |     1 |     3 | medium   |
| D54 | Flow stamps show unbounded folds for channels with authored bounds.                                                    | apps/playground/src/blits/flow.ts:132 (flowOf)                                                        |     1 |     1 | medium   |
| D55 | An unwritten mean offset aborts all score traces.                                                                      | apps/playground/src/blits/course.ts:15 (tracing)                                                      |     1 |     2 | medium   |
| D56 | Score tracks omit recorded level changes.                                                                              | apps/playground/src/blits/course.ts:114 (weighing), apps/playground/src/blits/course.ts:190 (tracing) |     1 |     3 | medium   |
| D57 | Stagger grids use grid positions for subjects with authored placement.                                                 | apps/playground/src/blits/stamps.ts:65 (previewScopeOf)                                               |     1 |     3 | medium   |
| D58 | A zero-weight child makes the score hide a live owner's weight.                                                        | apps/playground/src/blits/course.ts:139 (weighing)                                                    |     2 |     1 | medium   |
| D59 | Fast forward turns unwrap as backward turns in score traces.                                                           | apps/playground/src/blits/course.ts:234 (advanceTurn)                                                 |     2 |     1 | low      |
| D60 | A fixed pointer radius with an inline custom ease exhausts the circle limit.                                           | apps/playground/src/blits/pointer.ts:59 (aroundIn)                                                    |     2 |     1 | medium   |
| D61 | Average-color tracks use a different underlay from the stage.                                                          | apps/playground/src/blits/course.ts:179 (tracing)                                                     |     2 |     1 | low      |
| D62 | The signal diagram puts staggering before the target that guards it.                                                   | apps/playground/src/blits/flow.ts:103 (flowOf)                                                        |     3 |     1 | low      |
