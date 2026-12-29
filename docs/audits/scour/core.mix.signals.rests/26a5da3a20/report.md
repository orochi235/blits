# core.mix.signals.rests: saturation

Repeated blind reviews of the area `core.mix.signals.rests` (3 files, 713 lines) at the frozen commit
`26a5da3a20`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.43, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.43. `skulkr ledger report core.mix.signals.rests` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   2 |        8 |   8 |   0 |          – |      – |        – | $0.54 |    $0.07 |     3.8 |
|   2 | codex  |        8 |   4 |       12 |   8 |   4 |       16.0 |    4.0 |    25.0% | $0.78 |    $0.11 |     4.9 |
|   3 | codex  |        4 |   1 |       14 |   8 |   6 |       17.6 |    3.6 |    22.9% | $0.41 |    $0.12 |     2.6 |
|   4 | codex  |        7 |   2 |       16 |   9 |   3 |       26.1 |   10.1 |    27.3% | $0.70 |    $0.15 |     4.3 |
|   5 | codex  |        8 |   0 |       17 |   9 |   2 |       33.2 |   16.2 |    23.1% | $0.42 |    $0.17 |     2.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        16 |       33 |       50.6 |   17.6 |    17.6% |       – |
| all sources | Chao2     |        16 |       33 |        5.0 |   17.6 |    17.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                           | where                                                    | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Another mix's reads can make a moving follower look steady                                                                       | src/engine/mix/signals/signals.ts:45 (steadyAt)          |     – |     0 | medium   |
| D2  | A scale easing can move a clamped endpoint or erase NaN                                                                          | src/engine/mix/signals/signals.ts:267 (scale)            |     – |     0 | medium   |
| D3  | An accepted finite scale range can overflow and lose its upper half                                                              | src/engine/mix/signals/signals.ts:262 (scale)            |     – |     0 | low      |
| D4  | Collected mixes leave entries in the global input sleeper set                                                                    | src/engine/mix/signals/signals.ts:71 (sleepers)          |     – |     0 | low      |
| D5  | An unrelated level change wakes every sleeping mix with a signal weight.                                                         | src/engine/mix/signals/signals.ts:153 (touch)            |     – |     0 | medium   |
| D6  | A follower that has returned to its input keeps a paused mix awake                                                               | src/engine/mix/signals/signals.ts:77 (steadyAt)          |     – |     0 | medium   |
| D7  | The first atRest call can contradict the pose already given by probe                                                             | src/engine/mix/signals/rests.ts:13 (atRest)              |     – |     0 | medium   |
| D8  | A paused mix can stay non-inert after an input change has been sampled                                                           | src/engine/mix/signals/rests.ts:64 (steadyWeight)        |     – |     0 | medium   |
| D9  | atRest can replace a probe's answer with a newer lane fill                                                                       | src/engine/mix/signals/rests.ts:15 (atRest)              |     – |     0 | medium   |
| D10 | A frozen voice lets the ticker sleep through a scheduled fade                                                                    | src/engine/mix/signals/rests.ts:77 (still)               |     – |     0 | medium   |
| D11 | A nested atRest call can overwrite an outer subject's partial pose.                                                              | src/engine/mix/signals/rests.ts:25 (atRest)              |     – |     0 | medium   |
| D12 | A cached atRest-only result outlives an input change reported in the same frame                                                  | src/engine/mix/signals/rests.ts:34 (restsNow)            |     – |     0 | medium   |
| D13 | A met motion subject can count as landed before its stagger starts                                                               | src/engine/mix/signals/rests.ts:120 (landed)             |     – |     0 | medium   |
| D14 | A pose pulled later in the same frame does not refresh the cached atRest answer, so atRest keeps answering for the previous pose | src/engine/mix/signals/rests.ts:34 (restsNow)            |     – |     0 | medium   |
| D15 | Peak returns zero when every input is negative                                                                                   | src/engine/mix/signals/signals.ts:151 (peak)             |     5 |     1 | medium   |
| D16 | A wrapper's touch misses an underlying input's first report                                                                      | src/engine/mix/signals/signals.ts:213 (input)            |     1 |     4 | medium   |
| D17 | A multi-input report runs wake callbacks before publishing all its changes                                                       | src/engine/mix/signals/sleepers.ts:51 (report)           |     1 |     3 | medium   |
| D18 | Overlapping owner and child ramps can be mistaken for a stationary clock                                                         | src/engine/mix/signals/rests.ts:171 (runs)               |     1 |     1 | medium   |
| D19 | A known wait can hide an indeterminate landing time                                                                              | src/engine/mix/signals/rests.ts:244 (landsIn)            |     – |     0 | low      |
| D20 | A mix can declare itself inert while its transport is rewinding                                                                  | src/engine/mix/signals/rests.ts:107 (restful)            |     – |     0 | medium   |
| D21 | Rest stamps retain primitive subject IDs after their frames expire                                                               | src/engine/mix/signals/rests.ts:94 (stampRested)         |     – |     0 | low      |
| D22 | A wake can still reach a mix removed from the waiting set during dispatch                                                        | src/engine/mix/signals/sleepers.ts:56 (report)           |     3 |     1 | low      |
| D23 | A projection can spend the entire sleep advancing a follower                                                                     | src/engine/mix/signals/signals.ts:62 (notesOf)           |     – |     0 | medium   |
| D24 | A scale with a callback curve can put a changing weight to sleep                                                                 | src/engine/mix/signals/signals.ts:307 (scale)            |     – |     0 | medium   |
| D25 | Touching a wrapper can traverse exponentially many shared dependencies                                                           | src/engine/mix/signals/signals.ts:110 (reporters)        |     – |     0 | low      |
| D26 | Reusing an input callback to wrap itself creates a recursive dependency                                                          | src/engine/mix/signals/signals.ts:212 (input)            |     – |     0 | low      |
| D27 | An atRest call inside a motion callback can discard the outer motion's history                                                   | src/engine/mix/signals/rests.ts:31 (atRest)              |     – |     0 | medium   |
| D28 | A frozen child can put the mix to sleep at the midpoint of a ramp reversal                                                       | src/engine/mix/signals/rests.ts:166 (runs)               |     – |     0 | medium   |
| D29 | A nested probe can replace the rest stamp for the host's last pose                                                               | src/engine/mix/signals/rests.ts:90 (stampRested)         |     1 |     1 | medium   |
| D30 | A frozen voice can put the mix to sleep while its rise changes the pose                                                          | src/engine/mix/signals/rests.ts:142 (still)              |     1 |     4 | medium   |
| D31 | A resumed fade-in can still be climbing when the mix reports inert                                                               | src/engine/mix/signals/rests.ts:152 (still)              |     1 |     4 | medium   |
| D32 | A handle's landing query can use another voice's clock                                                                           | src/engine/mix/signals/rests.ts:186 (landed)             |     – |     0 | medium   |
| D33 | A known subject's pending motion change loses priority to an unread subject's wait                                               | src/engine/mix/signals/rests.ts:304 (landsIn)            |     1 |     4 | medium   |
| D34 | A GPU-only tween can report landed before its first dispatch                                                                     | src/engine/mix/signals/rests.ts:266 (onlyFolded)         |     1 |     1 | medium   |
| D35 | An unread stagger that has already landed can erase another subject's landing estimate                                           | src/engine/mix/signals/rests.ts:288 (landsIn)            |     2 |     3 | medium   |
| D36 | Checking for input changes revisits shared signal dependencies once per path                                                     | src/engine/mix/signals/signals.ts:15 (inputChangedSince) |     2 |     1 | medium   |
| D37 | A finite arc can let the mix sleep before its landed active motion is removed                                                    | src/engine/mix/signals/rests.ts:156 (still)              |     2 |     1 | medium   |
| D38 | Landed staggered object subjects stay strongly retained after the host releases them                                             | src/engine/mix/signals/rests.ts:225 (landed)             |     2 |     1 | medium   |
| D39 | A nested input notification can erase a newer change stamp                                                                       | src/engine/mix/signals/sleepers.ts:52 (report)           |     3 |     2 | medium   |
| D40 | A spring can put its ticker to sleep before moving out of tolerance                                                              | src/engine/mix/signals/rests.ts:159 (still)              |     4 |     2 | medium   |
| D41 | A recorded negative mix rate can leave a frozen voice asleep at its end                                                          | src/engine/mix/signals/rests.ts:181 (leavesEdge)         |     4 |     1 | medium   |
