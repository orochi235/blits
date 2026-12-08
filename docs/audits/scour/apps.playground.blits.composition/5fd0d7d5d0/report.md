# apps.playground.blits.composition: saturation

Repeated blind reviews of the area `apps.playground.blits.composition` (8 files, 999 lines) at the frozen commit
`5fd0d7d5d0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.29, or 40 occasions have run.
Stopped: D76 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.29. `skulkr scour report apps.playground.blits.composition` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.46 |    $0.06 |     3.7 |
|   2 | codex  |        5 |   2 |       10 |   7 |   3 |       14.1 |    4.1 |    29.0% | $0.36 |    $0.08 |     2.4 |
|   3 | codex  |        7 |   4 |       14 |  10 |   2 |       30.7 |   16.7 |    41.7% | $0.46 |    $0.09 |     3.3 |
|   4 | codex  |        8 |   6 |       20 |  14 |   4 |       38.4 |   18.4 |    42.0% | $0.65 |    $0.10 |     4.2 |
|   5 | codex  |       10 |   7 |       27 |  18 |   7 |       45.5 |   18.5 |    39.7% | $0.90 |    $0.10 |     4.8 |
|   6 | codex  |        6 |   2 |       29 |  19 |   5 |       59.1 |   30.1 |    39.1% | $0.64 |    $0.12 |     3.6 |
|   7 | codex  |        7 |   1 |       30 |  18 |   6 |       53.1 |   23.1 |    31.8% | $0.62 |    $0.14 |     3.1 |
|   8 | codex  |        7 |   1 |       31 |  17 |   7 |       49.1 |   18.1 |    26.2% | $0.62 |    $0.15 |     3.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        11 |       36 |        8.0 |   20.5 |    25.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                         | where                                                                                               | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | An around-based stagger preview treats every plotted position as missing.                      | apps/playground/src/blits/stamps.ts:61 (delaysOf)                                                   |     – |     0 | medium   |
| D2  | A dynamic radius causes the pointer's circle collection to grow without bound.                 | apps/playground/src/blits/pointer.ts:37 (Pointer.aroundIn)                                          |     – |     0 | medium   |
| D3  | An invalid easing leaves an unused circle behind on every retry.                               | apps/playground/src/blits/pointer.ts:45 (Pointer.aroundIn)                                          |     – |     0 | medium   |
| D4  | Escaped around identifiers compile without plotting subjects.                                  | apps/playground/src/blits/pointer.ts:61 (namesAround)                                               |     – |     0 | low      |
| D5  | An easing literal in a weight allocates a permanent pointer circle on every read.              | apps/playground/src/blits/pointer.ts:42 (Pointer.aroundIn)                                          |     2 |     5 | medium   |
| D6  | Reapplying delay stamps duplicates the spread parameter.                                       | apps/playground/src/blits/stamps.ts:92 (stampDelays)                                                |     – |     0 | low      |
| D7  | A line break before an around argument list disables pointer weights                           | apps/playground/src/blits/pointer.ts:45 (usesAround)                                                |     – |     0 | medium   |
| D8  | A weight that constructs around on each read leaks circles                                     | apps/playground/src/blits/pointer.ts:36 (Pointer.aroundIn)                                          |     – |     0 | medium   |
| D9  | Aliasing around disables its subject positions.                                                | apps/playground/src/blits/pointer.ts:45 (usesAround)                                                |     – |     0 | medium   |
| D10 | A NaN voice weight masks valid weights on the same channel                                     | apps/playground/src/blits/stamps.ts:19 (stampWeights)                                               |     – |     0 | low      |
| D11 | Score traces skip stateful playback on frames between samples                                  | apps/playground/src/blits/course.ts:126 (tracing)                                                   |     – |     0 | medium   |
| D12 | The score can sample the wrong frame when the composition ends between frames                  | apps/playground/src/blits/course.ts:54 (frames)                                                     |     – |     0 | low      |
| D13 | Score weights can reuse a previous frame's readings after a failed pull                        | apps/playground/src/blits/course.ts:85 (weighing)                                                   |     – |     0 | medium   |
| D14 | A fully transparent multiply voice can show an opaque color track                              | apps/playground/src/blits/course.ts:143 (tracing)                                                   |     – |     0 | medium   |
| D15 | Solo traces skip the frame reads that drive stateful signals                                   | apps/playground/src/blits/course.ts:124 (tracing)                                                   |     – |     0 | medium   |
| D16 | Custom score sampling counts can make track construction throw                                 | apps/playground/src/blits/course.ts:167 (tracksOf)                                                  |     – |     0 | low      |
| D17 | Nearest-frame sampling shifts earlier samples when the last frame is short                     | apps/playground/src/blits/course.ts:54 (frames)                                                     |     – |     0 | low      |
| D18 | A transparent multiply layer produces an opaque color on the score                             | apps/playground/src/blits/course.ts:143 (tracing)                                                   |     – |     0 | medium   |
| D19 | Solo tracks omit numeric channels set to Last.                                                 | apps/playground/src/blits/course.ts:78 (coursesOf)                                                  |     – |     0 | medium   |
| D20 | Recomputing tracks can block the editor on supported large compositions.                       | apps/playground/src/blits/course.ts:49 (coursesOf)                                                  |     – |     0 | medium   |
| D21 | Course sampling leaves the final partial frame unrepresented.                                  | apps/playground/src/blits/course.ts:41 (coursesOf)                                                  |     – |     0 | medium   |
| D22 | Bare groups can show full course weight before starting.                                       | apps/playground/src/blits/course.ts:54 (coursesOf)                                                  |     – |     0 | medium   |
| D23 | A failed solo pull can throw out of track generation.                                          | apps/playground/src/blits/course.ts:59 (coursesOf)                                                  |     – |     0 | medium   |
| D24 | An unwritten color can appear as a changing color track                                        | apps/playground/src/blits/course.ts:64 (coursesOf)                                                  |     – |     0 | low      |
| D25 | The score sampler creates unnamed mixes                                                        | apps/playground/src/blits/course.ts:32 (coursesOf)                                                  |     – |     0 | low      |
| D26 | A reverse owner's clip omits the gap when a child seeks to a negative position.                | apps/playground/src/blits/clip.ts:169 (entryOf)                                                     |     – |     0 | medium   |
| D27 | A paused voice sought outside its pass is drawn as playing indefinitely.                       | apps/playground/src/blits/clip.ts:74 (playOf)                                                       |     5 |     1 | medium   |
| D28 | A fitted child's score can retain a seek that its span removed.                                | apps/playground/src/blits/clip.ts:137 (clipOf)                                                      |     – |     0 | medium   |
| D29 | The loop handle offers incorrect pass stops under a reverse owner.                             | apps/playground/src/blits/clip.ts:146 (clipOf)                                                      |     – |     0 | medium   |
| D30 | A reverse seek past the end hides an existing stagger spread.                                  | apps/playground/src/blits/clip.ts:30 (spreadOf)                                                     |     – |     0 | medium   |
| D31 | A stagger result that throws during numeric conversion crashes the score and flow panels       | apps/playground/src/blits/clip.ts:21 (spreadOf)                                                     |     – |     0 | medium   |
| D32 | Recalculating a reverse-owned clip at a pass boundary retains its old partial pass             | apps/playground/src/blits/clip.ts:131 (placeFrom)                                                   |     – |     0 | medium   |
| D33 | The score shows later subject starts for a reverse voice that starts them together             | apps/playground/src/blits/clip.ts:107 (clipOf)                                                      |     – |     0 | medium   |
| D34 | A targeted score clip includes stagger delays for subjects the voice never reaches             | apps/playground/src/blits/clip.ts:91 (clipOf)                                                       |     – |     0 | medium   |
| D35 | Score stagger shading uses the wrong time when a voice starts partway.                         | apps/playground/src/blits/clip.ts:105 (clipOf)                                                      |     – |     0 | medium   |
| D36 | The score draws a backward voice too early when it is sought beyond its end.                   | apps/playground/src/blits/clip.ts:54 (playOf)                                                       |     – |     0 | medium   |
| D37 | Seeking before the first pass shortens the score clip.                                         | apps/playground/src/blits/clip.ts:59 (playOf)                                                       |     – |     0 | medium   |
| D38 | The score omits freeze inherited from an owner.                                                | apps/playground/src/blits/clip.ts:90 (clipOf)                                                       |     – |     0 | medium   |
| D39 | Score clips can extend past an explicitly placed end.                                          | apps/playground/src/blits/clip.ts:135 (placeFrom)                                                   |     4 |     1 | medium   |
| D40 | The score cannot change a reverse infinite clip to a finite loop.                              | apps/playground/src/blits/clip.ts:54 (playOf)                                                       |     – |     0 | medium   |
| D41 | Pointer-driven staggers lose their delays in score and flow previews.                          | apps/playground/src/blits/clip.ts:17 (spreadOf)                                                     |     – |     0 | medium   |
| D42 | Reverse endless loops lose all score pass dividers.                                            | apps/playground/src/blits/clip.ts:54 (playOf)                                                       |     – |     0 | low      |
| D43 | Score clips draw fades under reduced motion                                                    | apps/playground/src/blits/clip.ts:101 (clipOf)                                                      |     – |     0 | medium   |
| D44 | An endless child is drawn past the point where its reversing owner leaves it                   | apps/playground/src/blits/clip.ts:129 (enteredAt)                                                   |     – |     0 | medium   |
| D45 | A child loses its authored seek phase when its owner plays it backward.                        | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                   |     6 |     2 | medium   |
| D46 | A finite clip draws its fade-out before the engine starts it.                                  | apps/playground/src/blits/clip.ts:100 (clipOf), apps/playground/src/blits/clip.ts:162 (placeFrom)   |     – |     0 | medium   |
| D47 | A backward voice inside a backward owner can collapse to a zero-length score clip.             | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                   |     2 |     1 | medium   |
| D48 | A backward voice shows the wrong freeze hatch at its exit.                                     | apps/playground/src/blits/clip.ts:158 (clipOf)                                                      |     – |     0 | medium   |
| D49 | An anchored instant is drawn as though the span had shed the voice.                            | apps/playground/src/blits/clip.ts:242 (placeFrom)                                                   |     – |     0 | medium   |
| D50 | A staggered child under a reverse owner can begin playing before its score clip starts.        | apps/playground/src/blits/clip.ts:183 (entryOf)                                                     |     – |     0 | medium   |
| D51 | A reverse child whose interval falls before its owner opens is placed outside the owner.       | apps/playground/src/blits/clip.ts:191 (entryOf)                                                     |     – |     0 | medium   |
| D52 | A start anchor to a reverse child points to its visual entry instead of its start mark.        | apps/playground/src/blits/clip.ts:238 (placeFrom)                                                   |     – |     0 | medium   |
| D53 | A positive seek hides voice hits that the player takes late.                                   | apps/playground/src/blits/clip.ts:166 (clipOf)                                                      |     – |     0 | medium   |
| D54 | Course sampling skips a composition endpoint just past a 60 Hz frame                           | apps/playground/src/blits/course.ts:56 (frames)                                                     |     – |     0 | low      |
| D55 | Blend modes in score tracks use the default blue even when the stage uses the theme accent     | apps/playground/src/blits/course.ts:135 (tracing)                                                   |     – |     0 | medium   |
| D56 | Score weights and color traces can be joined to a different sampling grid.                     | apps/playground/src/blits/course.ts:184 (tracksOf)                                                  |     – |     0 | low      |
| D57 | The score turns a short rotation into a large reverse jump.                                    | apps/playground/src/blits/course.ts:194 (tracksOf)                                                  |     – |     0 | medium   |
| D58 | One failed bulk pull erases every voice and group weight at that sample.                       | apps/playground/src/blits/course.ts:103 (weighing)                                                  |     – |     0 | medium   |
| D59 | Compositions accept easing functions that silently vanish on export                            | apps/playground/src/blits/composition.ts:66 (Voice)                                                 |     – |     0 | low      |
| D60 | Spring and glide patches accept an easing field that playback discards                         | apps/playground/src/blits/composition.ts:45 (PatchSource)                                           |     – |     0 | low      |
| D61 | A zero-period function patch cannot edit hits or marks.                                        | apps/playground/src/blits/composition.ts:205 (passOf)                                               |     – |     0 | medium   |
| D62 | Backward endless clips lose the starting phase of a negative seek.                             | apps/playground/src/blits/clip.ts:92 (playOf)                                                       |     1 |     3 | medium   |
| D63 | Reverse-owned staggered clips position pass dividers using unstaggered time.                   | apps/playground/src/blits/clip.ts:204 (entryOf)                                                     |     1 |     3 | medium   |
| D64 | Reverse-owned clips drop the start spread between staggered subjects.                          | apps/playground/src/blits/clip.ts:264 (placeFrom)                                                   |     1 |     2 | medium   |
| D65 | Angle tracks can erase whole turns between score samples.                                      | apps/playground/src/blits/course.ts:215 (tracksOf)                                                  |     1 |     2 | medium   |
| D66 | Weight tracks hide a voice that freezes before its cue.                                        | apps/playground/src/blits/course.ts:105 (weighing)                                                  |     1 |     2 | medium   |
| D67 | The score fills the hidden lead of a durationless patch.                                       | apps/playground/src/blits/clip.ts:84 (playOf)                                                       |     1 |     1 | medium   |
| D68 | Restamping a broken stagger preserves the old delay preview.                                   | apps/playground/src/blits/stamps.ts:93 (stampDelays)                                                |     1 |     1 | low      |
| D69 | Paused children under reverse owners are drawn from their exit.                                | apps/playground/src/blits/clip.ts:188 (entryOf)                                                     |     1 |     1 | medium   |
| D70 | Reverse-owner clips omit part of a child's playback after its cue mark.                        | apps/playground/src/blits/clip.ts:203 (entryOf)                                                     |     3 |     1 | medium   |
| D71 | Mix settings describe the implicit stepping interval as the frame gap.                         | apps/playground/src/blits/composition.ts:164 (MixSettings)                                          |     3 |     1 | low      |
| D72 | A paused finite clip at its exact end is drawn as an indefinite hold.                          | apps/playground/src/blits/clip.ts:88 (playOf)                                                       |     3 |     1 | medium   |
| D73 | A backward clip can end before negatively staggered subjects stop playing.                     | apps/playground/src/blits/clip.ts:154 (clipOf)                                                      |     3 |     2 | medium   |
| D74 | A reverse clip shows a full run while every staggered subject is still before its start        | apps/playground/src/blits/clip.ts:172 (clipOf)                                                      |     4 |     3 | medium   |
| D75 | A negative stagger adds a phantom lead to a backward clip                                      | apps/playground/src/blits/clip.ts:203 (passWindow)                                                  |     4 |     1 | medium   |
| D76 | A paused clip ignores the stagger when deciding whether anything plays                         | apps/playground/src/blits/clip.ts:159 (clipOf)                                                      |     4 |     5 | medium   |
| D77 | A forward clip draws its pass before any staggered subject can play                            | apps/playground/src/blits/clip.ts:159 (clipOf)                                                      |     4 |     1 | medium   |
| D78 | An owner can carry span settings that playback drops and that break reload                     | apps/playground/src/blits/composition.ts:129 (Group)                                                |     4 |     5 | medium   |
| D79 | A reverse stagger that matches no subjects falls back to an unstaggered clip                   | apps/playground/src/blits/clip.ts:152 (clipOf), apps/playground/src/blits/clip.ts:227 (passesLeft)  |     5 |     2 | medium   |
| D80 | A clip under a reverse owner ignores its own anchored cut                                      | apps/playground/src/blits/clip.ts:334 (placeFrom)                                                   |     5 |     3 | medium   |
| D81 | Group weight tracks keep a subject's strength after the last child contributing to it leaves   | apps/playground/src/blits/course.ts:105 (weighing)                                                  |     5 |     1 | medium   |
| D82 | A forward stagger can keep playing after the score's pass bar ends                             | apps/playground/src/blits/clip.ts:152 (clipOf), apps/playground/src/blits/clip.ts:160 (clipOf)      |     5 |     1 | medium   |
| D83 | A durationless child under a backward owner draws its body on the wrong side of the cue        | apps/playground/src/blits/clip.ts:244 (entryOf), apps/playground/src/blits/clip.ts:336 (placeFrom)  |     5 |     2 | medium   |
| D84 | The course erases a pending owner's weight even when a frozen child uses it                    | apps/playground/src/blits/course.ts:105 (weighing)                                                  |     5 |     1 | medium   |
| D85 | Under a reverse owner, the score hides the beginless part of an endlessly looping child        | apps/playground/src/blits/clip.ts:255 (entryOf), apps/playground/src/blits/clip.ts:200 (passWindow) |     6 |     1 | medium   |
| D86 | Hit ticks are drawn before the start of a voice that is cued to begin partway through.         | apps/playground/src/blits/clip.ts:178 (clipOf)                                                      |     7 |     1 | medium   |
| D87 | Hit notches are drawn at shifted positions when a reverse owner moves the clip's visible start | apps/playground/src/blits/clip.ts:334 (placeFrom)                                                   |     8 |     1 | medium   |
