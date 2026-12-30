# core.mix.signals.signals: saturation

Repeated blind reviews of the area `core.mix.signals.signals` (3 files, 843 lines) at the frozen commit
`8b547b47a7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: the next defect would cost about $0.45, over the limit of $0.44 (4× the $0.11 going rate). The next defect should cost about $0.45. `skulkr ledger report core.mix.signals.signals` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.44 |    $0.11 |     2.6 |
|   2 | codex  |        3 |   3 |        7 |   7 |   0 |       17.5 |   10.5 |    75.0% | $0.44 |    $0.13 |     2.7 |
|   3 | codex  |        3 |   0 |        7 |   4 |   3 |        8.8 |    1.8 |    22.9% | $0.44 |    $0.19 |     2.7 |
|   4 | codex  |        4 |   2 |        9 |   5 |   3 |       12.1 |    3.1 |    25.5% | $0.63 |    $0.22 |     3.6 |
|   5 | codex  |        3 |   1 |       10 |   5 |   4 |       12.5 |    2.5 |    21.0% | $0.52 |    $0.25 |     2.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        21 |       43 |       62.0 |   19.0 |    19.4% |       – |
| all sources | Chao2     |        21 |       43 |        5.0 |   19.0 |    19.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                  | where                                                    | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------|------:|------:|----------|
| D1  | Another mix's reads can make a moving follower look steady                                                                              | src/engine/mix/signals/signals.ts:45 (steadyAt)          |     – |     0 | medium   |
| D2  | A scale easing can move a clamped endpoint or erase NaN                                                                                 | src/engine/mix/signals/signals.ts:267 (scale)            |     – |     0 | medium   |
| D3  | An accepted finite scale range can overflow and lose its upper half                                                                     | src/engine/mix/signals/signals.ts:262 (scale)            |     – |     0 | low      |
| D4  | Collected mixes leave entries in the global input sleeper set                                                                           | src/engine/mix/signals/signals.ts:71 (sleepers)          |     – |     0 | low      |
| D5  | An unrelated level change wakes every sleeping mix with a signal weight.                                                                | src/engine/mix/signals/signals.ts:153 (touch)            |     – |     0 | medium   |
| D6  | A follower that has returned to its input keeps a paused mix awake                                                                      | src/engine/mix/signals/signals.ts:77 (steadyAt)          |     – |     0 | medium   |
| D7  | The first atRest call can contradict the pose already given by probe                                                                    | src/engine/mix/signals/rests.ts:13 (atRest)              |     – |     0 | medium   |
| D8  | A paused mix can stay non-inert after an input change has been sampled                                                                  | src/engine/mix/signals/rests.ts:64 (steadyWeight)        |     – |     0 | medium   |
| D9  | atRest can replace a probe's answer with a newer lane fill                                                                              | src/engine/mix/signals/rests.ts:15 (atRest)              |     – |     0 | medium   |
| D10 | A frozen voice lets the ticker sleep through a scheduled fade                                                                           | src/engine/mix/signals/rests.ts:77 (still)               |     – |     0 | medium   |
| D11 | A nested atRest call can overwrite an outer subject's partial pose.                                                                     | src/engine/mix/signals/rests.ts:25 (atRest)              |     – |     0 | medium   |
| D12 | A cached atRest-only result outlives an input change reported in the same frame                                                         | src/engine/mix/signals/rests.ts:34 (restsNow)            |     – |     0 | medium   |
| D13 | A met motion subject can count as landed before its stagger starts                                                                      | src/engine/mix/signals/rests.ts:120 (landed)             |     – |     0 | medium   |
| D14 | A pose pulled later in the same frame does not refresh the cached atRest answer, so atRest keeps answering for the previous pose        | src/engine/mix/signals/rests.ts:34 (restsNow)            |     – |     0 | medium   |
| D15 | Peak returns zero when every input is negative                                                                                          | src/engine/mix/signals/signals.ts:151 (peak)             |     – |     0 | medium   |
| D16 | A wrapper's touch misses an underlying input's first report                                                                             | src/engine/mix/signals/signals.ts:213 (input)            |     – |     0 | medium   |
| D17 | A multi-input report runs wake callbacks before publishing all its changes                                                              | src/engine/mix/signals/sleepers.ts:51 (report)           |     – |     0 | medium   |
| D18 | Overlapping owner and child ramps can be mistaken for a stationary clock                                                                | src/engine/mix/signals/rests.ts:171 (runs)               |     – |     0 | medium   |
| D19 | A known wait can hide an indeterminate landing time                                                                                     | src/engine/mix/signals/rests.ts:244 (landsIn)            |     – |     0 | low      |
| D20 | A mix can declare itself inert while its transport is rewinding                                                                         | src/engine/mix/signals/rests.ts:107 (restful)            |     – |     0 | medium   |
| D21 | Rest stamps retain primitive subject IDs after their frames expire                                                                      | src/engine/mix/signals/rests.ts:94 (stampRested)         |     – |     0 | low      |
| D22 | A wake can still reach a mix removed from the waiting set during dispatch                                                               | src/engine/mix/signals/sleepers.ts:56 (report)           |     – |     0 | low      |
| D23 | A projection can spend the entire sleep advancing a follower                                                                            | src/engine/mix/signals/signals.ts:62 (notesOf)           |     – |     0 | medium   |
| D24 | A scale with a callback curve can put a changing weight to sleep                                                                        | src/engine/mix/signals/signals.ts:307 (scale)            |     – |     0 | medium   |
| D25 | Touching a wrapper can traverse exponentially many shared dependencies                                                                  | src/engine/mix/signals/signals.ts:110 (reporters)        |     – |     0 | low      |
| D26 | Reusing an input callback to wrap itself creates a recursive dependency                                                                 | src/engine/mix/signals/signals.ts:212 (input)            |     – |     0 | low      |
| D27 | An atRest call inside a motion callback can discard the outer motion's history                                                          | src/engine/mix/signals/rests.ts:31 (atRest)              |     – |     0 | medium   |
| D28 | A frozen child can put the mix to sleep at the midpoint of a ramp reversal                                                              | src/engine/mix/signals/rests.ts:166 (runs)               |     – |     0 | medium   |
| D29 | A nested probe can replace the rest stamp for the host's last pose                                                                      | src/engine/mix/signals/rests.ts:90 (stampRested)         |     – |     0 | medium   |
| D30 | A frozen voice can put the mix to sleep while its rise changes the pose                                                                 | src/engine/mix/signals/rests.ts:142 (still)              |     – |     0 | medium   |
| D31 | A resumed fade-in can still be climbing when the mix reports inert                                                                      | src/engine/mix/signals/rests.ts:152 (still)              |     – |     0 | medium   |
| D32 | A handle's landing query can use another voice's clock                                                                                  | src/engine/mix/signals/rests.ts:186 (landed)             |     – |     0 | medium   |
| D33 | A known subject's pending motion change loses priority to an unread subject's wait                                                      | src/engine/mix/signals/rests.ts:304 (landsIn)            |     – |     0 | medium   |
| D34 | A GPU-only tween can report landed before its first dispatch                                                                            | src/engine/mix/signals/rests.ts:266 (onlyFolded)         |     – |     0 | medium   |
| D35 | An unread stagger that has already landed can erase another subject's landing estimate                                                  | src/engine/mix/signals/rests.ts:288 (landsIn)            |     – |     0 | medium   |
| D36 | Checking for input changes revisits shared signal dependencies once per path                                                            | src/engine/mix/signals/signals.ts:15 (inputChangedSince) |     – |     0 | medium   |
| D37 | A finite arc can let the mix sleep before its landed active motion is removed                                                           | src/engine/mix/signals/rests.ts:156 (still)              |     – |     0 | medium   |
| D38 | Landed staggered object subjects stay strongly retained after the host releases them                                                    | src/engine/mix/signals/rests.ts:225 (landed)             |     – |     0 | medium   |
| D39 | A nested input notification can erase a newer change stamp                                                                              | src/engine/mix/signals/sleepers.ts:52 (report)           |     – |     0 | medium   |
| D40 | A spring can put its ticker to sleep before moving out of tolerance                                                                     | src/engine/mix/signals/rests.ts:159 (still)              |     – |     0 | medium   |
| D41 | A recorded negative mix rate can leave a frozen voice asleep at its end                                                                 | src/engine/mix/signals/rests.ts:181 (leavesEdge)         |     – |     0 | medium   |
| D42 | Reading a subject weighted by a peak graph with shared inputs evaluates the shared nodes once per path, so the cost grows exponentially | src/engine/mix/signals/signals.ts:226 (peak)             |     1 |     4 | medium   |
| D43 | A solo share supplies a different clock to the selector than a blend does                                                               | src/engine/mix/signals/signals.ts:253 (share)            |     1 |     2 | medium   |
| D44 | landsIn builds the same unread subject's stretch twice                                                                                  | src/engine/mix/signals/rests.ts:308 (landsIn)            |     1 |     2 | medium   |
| D45 | A long-lived input can keep a discarded crowd's sleeper records indefinitely                                                            | src/engine/mix/signals/sleepers.ts:22 (awaitInputs)      |     1 |     2 | low      |
| D46 | A derived input cannot become a steady weight after it reports                                                                          | src/engine/mix/signals/signals.ts:292 (input)            |     2 |     1 | medium   |
| D47 | Reusing a dependency array changes which inputs an existing signal observes                                                             | src/engine/mix/signals/signals.ts:215 (marked)           |     2 |     1 | medium   |
| D48 | A landed child can put the ticker to sleep while its owner rewinds toward the child's ramp                                              | src/engine/mix/signals/rests.ts:207 (runs)               |     2 |     1 | medium   |
| D49 | A voice seek can let a mix sleep before a committed retarget plays again                                                                | src/engine/mix/signals/rests.ts:174 (still)              |     4 |     2 | medium   |
| D50 | A paused tween keeps the ticker running at an unchanged pose                                                                            | src/engine/mix/signals/rests.ts:174 (still)              |     4 |     1 | medium   |
| D51 | A subject numbered by another voice loses its pre-dispatch GPU landing estimate                                                         | src/engine/mix/signals/rests.ts:266 (landed)             |     5 |     1 | medium   |
