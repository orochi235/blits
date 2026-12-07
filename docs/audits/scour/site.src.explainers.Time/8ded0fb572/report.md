# site.src.explainers.Time: saturation

Repeated blind reviews of the area `site.src.explainers.Time` (3 files, 950 lines) at the frozen commit
`8ded0fb572`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (18.2%). The next defect should cost about $0.11. `skulkr scour report site.src.explainers.Time` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.19 |    $0.02 |     1.7 |
|   2 | codex  |       14 |   8 |       19 |  13 |   6 |       26.0 |    7.0 |    27.0% | $0.30 |    $0.03 |     2.7 |
|   3 | codex  |       12 |   3 |       22 |  11 |   7 |       27.8 |    5.8 |    18.2% | $0.32 |    $0.04 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       22 |       27.8 |    5.8 |    18.2% |       – |
| all sources | Chao2     |         3 |       22 |        3.0 |    5.8 |    18.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                 | where                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | A negative voice seek puts the patch's phase markers outside their plots               | site/src/explainers/Patch.tsx:266 (Patch draw)  |     1 |     1 | medium   |
| D2  | Step easing is drawn as continuous motion across its jumps                             | site/src/explainers/Patch.tsx:167 (plot)        |     1 |     1 | low      |
| D3  | The puck trails show motion even when the voice has never moved                        | site/src/explainers/Patch.tsx:275 (Patch draw)  |     1 |     3 | low      |
| D4  | The maximum spring cap is treated as uncapped even though the probe gap can exceed it  | site/src/explainers/State.tsx:69 (scene)        |     1 |     2 | low      |
| D5  | The two spring readouts overlap on a phone                                             | site/src/explainers/State.tsx:195 (State draw)  |     1 |     2 | medium   |
| D6  | The longest catch-up setting can repeat without ever catching up                       | site/src/explainers/Time.tsx:55 (catching)      |     1 |     2 | medium   |
| D7  | Hiding at the start makes both tab runs discard the hidden interval                    | site/src/explainers/Time.tsx:261 (hideScene)    |     1 |     3 | medium   |
| D8  | Later hide settings silently shorten the configured interval                           | site/src/explainers/Time.tsx:234 (hiddenOf)     |     1 |     3 | medium   |
| D9  | Scrubbing back over the tab return can lose the rebase                                 | site/src/explainers/Time.tsx:262 (hideScene)    |     1 |     2 | medium   |
| D10 | The tab comparison runs two independent clocks despite promising one                   | site/src/explainers/Time.tsx:336 (HideTab)      |     1 |     3 | medium   |
| D11 | The three counter readouts overlap on a phone                                          | site/src/explainers/Time.tsx:182 (CatchUp draw) |     1 |     1 | medium   |
| D12 | Patch plot markers retain the solo voices' values after a handle seek.                 | site/src/explainers/Patch.tsx:306 (Patch)       |     2 |     2 | medium   |
| D13 | The Patch easing marker resets at the midpoint where the sampled segment ends.         | site/src/explainers/Patch.tsx:320 (Patch)       |     2 |     1 | low      |
| D14 | The spring's frozen-status text overlays the steady rail on phones.                    | site/src/explainers/State.tsx:151 (rails)       |     2 |     1 | low      |
| D15 | A hidden interval starting at zero makes the sweeper label an unstarted sweep as over. | site/src/explainers/Time.tsx:298 (sweeper)      |     2 |     1 | low      |
| D16 | The stopwatch's unprobed label overlaps the value chart on phones.                     | site/src/explainers/Time.tsx:146 (dials)        |     2 |     2 | low      |
| D17 | The hidden status overlaps the run name in the comparison on phones.                   | site/src/explainers/Time.tsx:302 (sweeper)      |     2 |     1 | low      |
| D18 | The shared explainer transport advances a separate playhead in JavaScript.             | site/src/explainers/Patch.tsx:252 (Patch)       |     2 |     2 | medium   |
| D19 | The spring's moving target is missing from the mix.                                    | site/src/explainers/State.tsx:187 (State)       |     2 |     1 | low      |
| D20 | The jump-start easing chart incorrectly starts at zero.                                | site/src/explainers/Patch.tsx:318 (Patch draw)  |     3 |     1 | medium   |
| D21 | Patch's displayed solo plots read from unnamed mixes.                                  | site/src/explainers/Patch.tsx:107 (scene)       |     3 |     1 | low      |
| D22 | The first sweep's title is clipped at the top of the phone canvas.                     | site/src/explainers/Time.tsx:289 (sweeper)      |     3 |     1 | low      |
