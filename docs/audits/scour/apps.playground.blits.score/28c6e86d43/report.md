# apps.playground.blits.score: saturation

Repeated blind reviews of the area `apps.playground.blits.score` (5 files, 728 lines) at the frozen commit
`28c6e86d43`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.29, or 40 occasions have run.
Stopped: D64 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.17. `skulkr scour report apps.playground.blits.score` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.45 |    $0.05 |     3.5 |
|   2 | codex  |       10 |   4 |       14 |   8 |   6 |       16.7 |    2.7 |    16.0% | $0.35 |    $0.06 |     2.5 |
|   3 | codex  |        9 |   3 |       17 |  10 |   2 |       33.7 |   16.7 |    28.7% | $0.39 |    $0.07 |     2.9 |
|   4 | codex  |        9 |   9 |       26 |  19 |   2 |       93.7 |   67.7 |    46.7% | $0.60 |    $0.07 |     3.0 |
|   5 | codex  |        7 |   5 |       31 |  21 |   5 |       66.3 |   35.3 |    40.8% | $0.71 |    $0.08 |     4.1 |
|   6 | codex  |        9 |   4 |       35 |  23 |   4 |       90.1 |   55.1 |    39.1% | $0.67 |    $0.09 |     3.6 |
|   7 | codex  |        6 |   0 |       35 |  19 |   8 |       54.3 |   19.3 |    27.3% | $0.78 |    $0.11 |     3.9 |
|   8 | codex  |        9 |   5 |       40 |  23 |   7 |       73.1 |   33.1 |    30.2% | $0.58 |    $0.11 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       23 |       36.5 |   13.5 |    26.6% |       – |
| all sources | Chao2     |        11 |       45 |        8.0 |   41.4 |    33.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                               | where                                                                                                     | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | A reverse owner's clip omits the gap when a child seeks to a negative position.                      | apps/playground/src/blits/clip.ts:169 (entryOf)                                                           |     – |     0 | medium   |
| D2  | A paused voice sought outside its pass is drawn as playing indefinitely.                             | apps/playground/src/blits/clip.ts:74 (playOf)                                                             |     – |     0 | medium   |
| D3  | A fitted child's score can retain a seek that its span removed.                                      | apps/playground/src/blits/clip.ts:137 (clipOf)                                                            |     – |     0 | medium   |
| D4  | The loop handle offers incorrect pass stops under a reverse owner.                                   | apps/playground/src/blits/clip.ts:146 (clipOf)                                                            |     – |     0 | medium   |
| D5  | A reverse seek past the end hides an existing stagger spread.                                        | apps/playground/src/blits/clip.ts:30 (spreadOf)                                                           |     – |     0 | medium   |
| D6  | A stagger result that throws during numeric conversion crashes the score and flow panels             | apps/playground/src/blits/clip.ts:21 (spreadOf)                                                           |     – |     0 | medium   |
| D7  | Recalculating a reverse-owned clip at a pass boundary retains its old partial pass                   | apps/playground/src/blits/clip.ts:131 (placeFrom)                                                         |     – |     0 | medium   |
| D8  | The score shows later subject starts for a reverse voice that starts them together                   | apps/playground/src/blits/clip.ts:107 (clipOf)                                                            |     – |     0 | medium   |
| D9  | A targeted score clip includes stagger delays for subjects the voice never reaches                   | apps/playground/src/blits/clip.ts:91 (clipOf)                                                             |     – |     0 | medium   |
| D10 | Score stagger shading uses the wrong time when a voice starts partway.                               | apps/playground/src/blits/clip.ts:105 (clipOf)                                                            |     – |     0 | medium   |
| D11 | The score draws a backward voice too early when it is sought beyond its end.                         | apps/playground/src/blits/clip.ts:54 (playOf)                                                             |     – |     0 | medium   |
| D12 | Seeking before the first pass shortens the score clip.                                               | apps/playground/src/blits/clip.ts:59 (playOf)                                                             |     – |     0 | medium   |
| D13 | The score omits freeze inherited from an owner.                                                      | apps/playground/src/blits/clip.ts:90 (clipOf)                                                             |     – |     0 | medium   |
| D14 | Score clips can extend past an explicitly placed end.                                                | apps/playground/src/blits/clip.ts:135 (placeFrom)                                                         |     – |     0 | medium   |
| D15 | The score cannot change a reverse infinite clip to a finite loop.                                    | apps/playground/src/blits/clip.ts:54 (playOf)                                                             |     – |     0 | medium   |
| D16 | Pointer-driven staggers lose their delays in score and flow previews.                                | apps/playground/src/blits/clip.ts:17 (spreadOf)                                                           |     – |     0 | medium   |
| D17 | Reverse endless loops lose all score pass dividers.                                                  | apps/playground/src/blits/clip.ts:54 (playOf)                                                             |     – |     0 | low      |
| D18 | Score clips draw fades under reduced motion                                                          | apps/playground/src/blits/clip.ts:101 (clipOf)                                                            |     – |     0 | medium   |
| D19 | An endless child is drawn past the point where its reversing owner leaves it                         | apps/playground/src/blits/clip.ts:129 (enteredAt)                                                         |     – |     0 | medium   |
| D20 | A child loses its authored seek phase when its owner plays it backward.                              | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                         |     – |     0 | medium   |
| D21 | A finite clip draws its fade-out before the engine starts it.                                        | apps/playground/src/blits/clip.ts:100 (clipOf), apps/playground/src/blits/clip.ts:162 (placeFrom)         |     – |     0 | medium   |
| D22 | A backward voice inside a backward owner can collapse to a zero-length score clip.                   | apps/playground/src/blits/clip.ts:152 (placeFrom)                                                         |     – |     0 | medium   |
| D23 | Score links can point at voices that failed compilation.                                             | apps/playground/src/blits/score.ts:162 (joinedLinks)                                                      |     1 |     1 | medium   |
| D24 | A backward voice shows the wrong freeze hatch at its exit.                                           | apps/playground/src/blits/clip.ts:158 (clipOf)                                                            |     1 |     3 | medium   |
| D25 | An anchored instant is drawn as though the span had shed the voice.                                  | apps/playground/src/blits/clip.ts:242 (placeFrom)                                                         |     1 |     3 | medium   |
| D26 | A fitted subgroup's score header uses a seek that its parent fit reset.                              | apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)                                                   |     1 |     3 | medium   |
| D27 | A group's hit notches can extend past the end of its enclosing group.                                | apps/playground/src/blits/scoreHeaders.ts:45 (headerOf)                                                   |     1 |     1 | medium   |
| D28 | A nested reverse clock collapses its child's visible passes.                                         | apps/playground/src/blits/score.ts:122 (clipsOf)                                                          |     1 |     1 | medium   |
| D29 | The score draws a voice at its saved start while its anchor is unresolved.                           | apps/playground/src/blits/score.ts:114 (clipsOf)                                                          |     1 |     2 | medium   |
| D30 | Dragging a clipped reverse child can leave its clip at the original position.                        | apps/playground/src/blits/score.ts:278 (startOf)                                                          |     1 |     3 | medium   |
| D31 | Selecting No hatch leaves an inherited hatch visible.                                                | apps/playground/src/blits/score.ts:245 (edited)                                                           |     1 |     3 | low      |
| D32 | A staggered child under a reverse owner can begin playing before its score clip starts.              | apps/playground/src/blits/clip.ts:183 (entryOf)                                                           |     1 |     1 | medium   |
| D33 | A reverse child whose interval falls before its owner opens is placed outside the owner.             | apps/playground/src/blits/clip.ts:191 (entryOf)                                                           |     2 |     1 | medium   |
| D34 | A plain-name anchor link points to the first duplicate when blits resolves the anchor to the last.   | apps/playground/src/blits/score.ts:135 (clipsOf)                                                          |     2 |     1 | medium   |
| D35 | Anchor links for a voice's in and out marks attach to its start and end.                             | apps/playground/src/blits/score.ts:138 (clipsOf)                                                          |     2 |     1 | medium   |
| D36 | A start anchor to a reverse child points to its visual entry instead of its start mark.              | apps/playground/src/blits/clip.ts:238 (placeFrom)                                                         |     2 |     2 | medium   |
| D37 | A positive seek hides voice hits that the player takes late.                                         | apps/playground/src/blits/clip.ts:166 (clipOf)                                                            |     3 |     1 | medium   |
| D38 | An unresolved voice anchor leaves its hits visible at fallback times.                                | apps/playground/src/blits/score.ts:117 (clipsOf)                                                          |     3 |     1 | medium   |
| D39 | A simultaneous group end replaces a clip's earlier fade with a hard cut.                             | apps/playground/src/blits/score.ts:124 (clipsOf)                                                          |     3 |     1 | medium   |
| D40 | Live timing lets an any join answer while an unknown branch can still win                            | apps/playground/src/blits/timingLive.ts:102 (lit)                                                         |     – |     0 | medium   |
| D41 | Live timing keeps a latest query open when one candidate never reaches its mark                      | apps/playground/src/blits/timingLive.ts:117 (lit)                                                         |     – |     0 | medium   |
| D42 | Live timing's next resolver reuses marks that are already behind the running asker                   | apps/playground/src/blits/timingLive.ts:125 (lit)                                                         |     – |     0 | medium   |
| D43 | Live timing applies owner-clock anchor offsets on the host clock                                     | apps/playground/src/blits/timingLive.ts:98 (lit)                                                          |     – |     0 | medium   |
| D44 | Fitted nested spans place their budget and hits using the authored seek.                             | apps/playground/src/blits/scoreHeaders.ts:54 (headerOf)                                                   |     – |     0 | medium   |
| D45 | An outer owner masks an inner group's fade when both end together.                                   | apps/playground/src/blits/scoreHeaders.ts:82 (cutUnder)                                                   |     8 |     1 | medium   |
| D46 | A group header misdraws a fade-in interrupted by a fade-out.                                         | apps/playground/src/blits/scoreHeaders.ts:39 (headerOf)                                                   |     – |     0 | medium   |
| D47 | A stopped group's hit at its initial reading is booked but omitted from the score.                   | apps/playground/src/blits/scoreHeaders.ts:71 (hitTimes)                                                   |     – |     0 | low      |
| D48 | Dragging a clip under a backward owner uses the wrong starting position                              | apps/playground/src/blits/score.ts:225 (startOf)                                                          |     – |     0 | medium   |
| D49 | Redrawing an anchor can silently preserve its old timing                                             | apps/playground/src/blits/score.ts:208 (edited)                                                           |     – |     0 | medium   |
| D50 | A linked blend can end up with anchors to its own members                                            | apps/playground/src/blits/score.ts:202 (edited)                                                           |     – |     0 | medium   |
| D51 | The score keeps drawing a clip after its anchored end                                                | apps/playground/src/blits/score.ts:95 (clipsOf)                                                           |     – |     0 | medium   |
| D52 | A score link can create a circular placement between ordinary clips                                  | apps/playground/src/blits/score.ts:202 (edited)                                                           |     – |     0 | medium   |
| D53 | Empty query filters turn into unfiltered named links                                                 | apps/playground/src/blits/score.ts:33 (targetOf), apps/playground/src/blits/timing.ts:87 (Builder.source) |     – |     0 | low      |
| D54 | Score links place the built-in in, coast, and out marks at the wrong times.                          | apps/playground/src/blits/score.ts:17 (innerMark)                                                         |     – |     0 | medium   |
| D55 | The styling of a score link to a repeated target depends on branch order.                            | apps/playground/src/blits/score.ts:145 (joinedLinks)                                                      |     – |     0 | low      |
| D56 | Creating a fresh score role can activate an unused saved blend.                                      | apps/playground/src/blits/score.ts:164 (freshRole)                                                        |     – |     0 | low      |
| D57 | Distinct joined links can collide when imported IDs contain punctuation.                             | apps/playground/src/blits/score.ts:142 (joinedLinks)                                                      |     – |     0 | low      |
| D58 | Score and Timing select a voice when a later announcement should win the same name.                  | apps/playground/src/blits/score.ts:108 (clipsOf)                                                          |     – |     0 | medium   |
| D59 | The score draws dependencies on voices that failed to cue.                                           | apps/playground/src/blits/score.ts:132 (clipsOf), apps/playground/src/blits/score.ts:151 (joinedLinks)    |     – |     0 | medium   |
| D60 | Join and query links drop valid IDs containing line breaks.                                          | apps/playground/src/blits/score.ts:160 (joinedLinks, walk)                                                |     – |     0 | low      |
| D61 | The score displays a start time for a voice blits has yet to place.                                  | apps/playground/src/blits/score.ts:114 (clipsOf), apps/playground/src/blits/score.ts:118 (clipsOf)        |     – |     0 | medium   |
| D62 | Score links to fade placements terminate at the clip boundary.                                       | apps/playground/src/blits/score.ts:129 (clipsOf), apps/playground/src/blits/score.ts:183 (joinedLinks)    |     – |     0 | medium   |
| D63 | Dragging a voice into a blend can copy a self-dependent anchor onto it.                              | apps/playground/src/blits/score.ts:264 (applyEdit)                                                        |     – |     0 | medium   |
| D64 | A fitted voice's score clip ignores the seek that its clock keeps.                                   | apps/playground/src/blits/score.ts:81 (clipsOf)                                                           |     4 |     5 | medium   |
| D65 | Under a reverse owner, entry places pass dividers using the phase before stagger is applied.         | apps/playground/src/blits/clip.ts:204 (entryOf)                                                           |     4 |     3 | medium   |
| D66 | An endless backward child under a reverse owner is drawn on the wrong side of its cue.               | apps/playground/src/blits/clip.ts:190 (entryOf)                                                           |     4 |     1 | medium   |
| D67 | A child of a reverse owner loses the stagger between its subjects' entries.                          | apps/playground/src/blits/clip.ts:263 (placeFrom)                                                         |     4 |     2 | medium   |
| D68 | A forward voice with no period draws its body and hits before its clock reaches zero.                | apps/playground/src/blits/clip.ts:84 (playOf)                                                             |     4 |     3 | medium   |
| D69 | An endless backward clip cued before zero loses its pass phase.                                      | apps/playground/src/blits/clip.ts:93 (playOf)                                                             |     4 |     2 | low      |
| D70 | A subgroup under a reverse owner is drawn starting at the point where it stops owning its children.  | apps/playground/src/blits/scoreHeaders.ts:25 (headerOf)                                                   |     4 |     4 | medium   |
| D71 | A paused child under a reverse owner is drawn after the owner has passed the child's cue.            | apps/playground/src/blits/clip.ts:188 (entryOf)                                                           |     4 |     2 | medium   |
| D72 | A child with no period under a reverse owner is drawn starting from its exit.                        | apps/playground/src/blits/clip.ts:188 (entryOf)                                                           |     4 |     1 | medium   |
| D73 | End-handle edits on a fitted voice drop the seek its clock keeps                                     | apps/playground/src/blits/score.ts:81 (clipsOf)                                                           |     5 |     1 | medium   |
| D74 | The score draws a link to a valid name that its link editor refuses to accept                        | apps/playground/src/blits/score.ts:174 (edited)                                                           |     5 |     1 | medium   |
| D75 | A waiting group is drawn as an open-ended bar at its authored start                                  | apps/playground/src/blits/scoreHeaders.ts:25 (headerOf)                                                   |     5 |     3 | medium   |
| D76 | The clip menu saves freeze settings that motion voices ignore                                        | apps/playground/src/blits/score.ts:167 (edited)                                                           |     5 |     2 | low      |
| D77 | Link edits accept a named mark but silently anchor to the lane edge                                  | apps/playground/src/blits/score.ts:180 (edited)                                                           |     5 |     1 | low      |
| D78 | A staggered child under a reverse owner is drawn across a gap where none of its subjects is playing. | apps/playground/src/blits/clip.ts:195 (entryOf)                                                           |     6 |     1 | medium   |
| D79 | A forward owner's seek can make the score draw its child before the owner begins.                    | apps/playground/src/blits/clip.ts:253 (placeFrom)                                                         |     6 |     1 | medium   |
| D80 | The score leaves out hits on a stationary cue even though the booker takes them at the cue.          | apps/playground/src/blits/clip.ts:168 (clipOf)                                                            |     6 |     2 | low      |
| D81 | When the span sheds one child, the score can mark a different child as skipped.                      | apps/playground/src/blits/score.ts:93 (clipsOf)                                                           |     6 |     1 | low      |
| D82 | A reverse group's header takes its extent from the closing cue mark                                  | apps/playground/src/blits/scoreHeaders.ts:33 (headerOf)                                                   |     8 |     1 | medium   |
| D83 | A reverse-owned clip draws a shortened fade at its full authored length                              | apps/playground/src/blits/clip.ts:267 (placeFrom)                                                         |     8 |     1 | medium   |
| D84 | A child nested in two reverse groups can be drawn before either group starts                         | apps/playground/src/blits/clip.ts:252 (placeFrom)                                                         |     8 |     1 | medium   |
| D85 | A seek lead delays the score's fade-in, but the engine fades in from the cue                         | apps/playground/src/blits/clip.ts:155 (clipOf)                                                            |     8 |     1 | medium   |
