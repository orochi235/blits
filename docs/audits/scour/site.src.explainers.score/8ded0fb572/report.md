# site.src.explainers.score: saturation

Repeated blind reviews of the area `site.src.explainers.score` (5 files, 661 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: D26 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.34. `skulkr ledger report site.src.explainers.score` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       10 |  10 |       10 |  10 |   0 |          – |      – |        – | $0.21 |    $0.02 |     1.7 |
|   2 | codex  |       10 |   3 |       13 |   6 |   7 |       14.3 |    1.3 |     9.0% | $0.19 |    $0.03 |     1.7 |
|   3 | codex  |       11 |   2 |       15 |   6 |   2 |       21.0 |    6.0 |    14.5% | $0.11 |    $0.03 |     1.2 |
|   4 | codex  |        5 |   5 |       20 |  11 |   2 |       42.7 |   22.7 |    27.3% | $0.42 |    $0.05 |     2.1 |
|   5 | codex  |        7 |   5 |       25 |  14 |   4 |       44.6 |   19.6 |    28.5% | $0.57 |    $0.06 |     2.9 |
|   6 | codex  |        4 |   0 |       25 |  12 |   4 |       40.0 |   15.0 |    22.5% | $0.39 |    $0.08 |     1.8 |
|   7 | codex  |        6 |   0 |       25 |  11 |   3 |       42.3 |   17.3 |    19.4% | $0.54 |    $0.10 |     2.6 |
|   8 | codex  |        4 |   4 |       29 |  15 |   3 |       61.8 |   32.8 |    25.3% | $0.23 |    $0.09 |     2.0 |
|   9 | codex  |        4 |   2 |       31 |  15 |   5 |       51.0 |   20.0 |    23.1% | $0.33 |    $0.10 |     2.8 |
|  10 | codex  |        4 |   2 |       33 |  17 |   3 |       76.3 |   43.4 |    25.6% | $0.25 |    $0.10 |     1.9 |
|  11 | codex  |        4 |   0 |       33 |  15 |   5 |       53.5 |   20.5 |    20.7% | $0.42 |    $0.11 |     3.1 |
|  12 | codex  |        3 |   0 |       33 |  13 |   7 |       44.1 |   11.1 |    16.7% | $0.29 |    $0.12 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |        8.4 |    0.4 |     5.3% |       – |
| all sources | Chao2     |        12 |       33 |       12.0 |   11.1 |    16.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                          | where                                                 | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | Pausing the score leaves scheduled notes playing                                                | site/src/explainers/score/sing.ts:257 (choir)         |     1 |     3 | medium   |
| D2  | Cutting a line leaves its already sounding syllable at full duration                            | site/src/explainers/score/sing.ts:246 (choir)         |     1 |     3 | medium   |
| D3  | A short forward scrub books and plays sound                                                     | site/src/explainers/score/sing.ts:244 (choir)         |     1 |     1 | medium   |
| D4  | The bridge loses its written chromatic note                                                     | site/src/explainers/score/song.ts:235 (notesOf)       |     1 |     3 | medium   |
| D5  | Resuming after a forward seek can skip the next syllable                                        | site/src/explainers/score/sing.ts:245 (choir)         |     1 |     3 | medium   |
| D6  | Turning Sound off leaves the choir's echo and reverb audible                                    | site/src/explainers/score/sing.ts:262 (choir)         |     1 |     1 | low      |
| D7  | Song duration omits the fades counted by the placement anchors                                  | site/src/explainers/score/song.ts:245 (songMs)        |     1 |     1 | medium   |
| D8  | The chord under a cut line obscures the answer's chords                                         | site/src/explainers/score/song.ts:265 (voices)        |     1 |     3 | medium   |
| D9  | The stage computes the ball's animation in the draw loop                                        | site/src/explainers/score/stage.ts:94 (stage)         |     1 |     3 | medium   |
| D10 | Narrow stages clip the lyrics                                                                   | site/src/explainers/score/stage.ts:72 (stage)         |     1 |     3 | medium   |
| D11 | The first two answers sing a fourth where the arrangement calls for a third.                    | site/src/explainers/score/song.ts:67 (A_FA_LA)        |     2 |     2 | low      |
| D12 | Slightly late hits are discarded during forward playback.                                       | site/src/explainers/score/sing.ts:245 (choir)         |     2 |     2 | medium   |
| D13 | On narrow canvases the chorus ball crosses the lead lyrics.                                     | site/src/explainers/score/stage.ts:94 (stage)         |     2 |     1 | low      |
| D14 | Chord labels use the wrong enharmonic spelling for the selected key                             | site/src/explainers/score/song.ts:217 (chordName)     |     3 |     1 | low      |
| D15 | Returning with saved sound enabled leaves the audio engine locked                               | site/src/explainers/score/sing.ts:49 (primeOn)        |     3 |     1 | medium   |
| D16 | Resuming playback replays a syllable that already sounded                                       | site/src/explainers/score/sing.ts:106 (choir)         |     4 |     2 | medium   |
| D17 | Resuming inside a cut fade sounds a new syllable from the cut line                              | site/src/explainers/score/sing.ts:123 (choir)         |     4 |     3 | medium   |
| D18 | Pausing or scrubbing leaves the choir's echo/reverb effects audible                             | site/src/explainers/score/sing.ts:106 (choir)         |     4 |     4 | medium   |
| D19 | A cut made before line 2 starts advances the mix but the player's duration stays unchanged      | site/src/explainers/score/song.ts:262 (songMs)        |     4 |     4 | medium   |
| D20 | The chorus ball stops bouncing at phone widths                                                  | site/src/explainers/score/stage.ts:109 (stage)        |     4 |     1 | low      |
| D21 | A new score can replay the previous score's echo and reverb                                     | site/src/explainers/score/sing.ts:76 (choir)          |     5 |     1 | medium   |
| D22 | Changing the playback rate moves note onsets but leaves note lengths unscaled                   | site/src/explainers/score/sing.ts:133 (choir)         |     5 |     1 | medium   |
| D23 | A syllable can light up for the first time after its audio has already been cut                 | site/src/explainers/score/song.ts:172 (sung)          |     5 |     1 | medium   |
| D24 | The stage draws upcoming words and chord names in a border color                                | site/src/explainers/score/stage.ts:88 (stage)         |     5 |     1 | medium   |
| D25 | The stage hides active lines when a part overlaps itself                                        | site/src/explainers/score/stage.ts:41 (lineOf)        |     5 |     3 | medium   |
| D26 | A live cut shortens the score by a different amount than the duration and lyric filters predict | site/src/explainers/score/cut.ts:15 (cutEvents)       |     8 |     5 | medium   |
| D27 | The lead ball lands on an unsung syllable during a cut fade                                     | site/src/explainers/score/stage.ts:94 (stage)         |     8 |     4 | low      |
| D28 | The score clears its reverb while the final chorus is still ringing                             | site/src/explainers/score/song.ts:229 (songMs)        |     8 |     1 | low      |
| D29 | Freezing the mix leaves the current syllable playing on the audio clock                         | site/src/explainers/score/sing.ts:114 (choir)         |     8 |     2 | medium   |
| D30 | A delayed frame after a cut can leave the cut note sounding                                     | site/src/explainers/score/sing.ts:126 (choir)         |     9 |     2 | medium   |
| D31 | Audio releases depend on a separate browser timer instead of the mix's clock                    | site/src/explainers/score/sing.ts:92 (choir / stopAt) |     9 |     2 | medium   |
| D32 | Enabling sound mid-line leaves its backing chord silent for the rest of the line                | site/src/explainers/score/sing.ts:132 (choir)         |    10 |     2 | medium   |
| D33 | A cut's audio fade runs at the wrong speed when the panel changes playback rate                 | site/src/explainers/score/sing.ts:96 (stopAt)         |    10 |     1 | low      |
