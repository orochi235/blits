# site.src.snippets.guides.scrubbing: saturation

Repeated blind reviews of the area `site.src.snippets.guides.scrubbing` (3 files, 101 lines) at the frozen commit
`15b8b28999`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.40, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.71). The next defect should cost about $0.22. `skulkr ledger report site.src.snippets.guides.scrubbing` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.11 |    $0.02 |     0.7 |
|   2 | codex  |        6 |   1 |        6 |   1 |   5 |        6.0 |    0.1 |     0.8% | $0.16 |    $0.04 |     1.1 |
|   3 | codex  |        6 |   1 |        7 |   2 |   0 |        7.7 |    0.7 |     5.9% | $0.11 |    $0.05 |     1.0 |
|   4 | codex  |        5 |   5 |       10 |   5 |   0 |       17.5 |    7.5 |    21.4% | $0.27 |    $0.07 |     1.2 |
|   5 | codex  |        5 |   2 |       12 |   6 |   1 |       18.0 |    6.0 |    24.1% | $0.27 |    $0.08 |     1.3 |
|   6 | codex  |        2 |   0 |       12 |   5 |   1 |       16.2 |    4.2 |    18.5% | $0.31 |    $0.10 |     0.9 |
|   7 | codex  |        4 |   4 |       16 |   9 |   1 |       31.4 |   15.4 |    29.9% | $0.17 |    $0.09 |     1.2 |
|   8 | codex  |        3 |   1 |       17 |   8 |   3 |       26.3 |    9.3 |    22.6% | $0.16 |    $0.09 |     1.2 |
|   9 | codex  |        3 |   0 |       17 |   7 |   2 |       27.9 |   10.9 |    18.7% | $0.14 |    $0.10 |     1.1 |
|  10 | codex  |        3 |   0 |       17 |   6 |   2 |       25.1 |    8.1 |    14.3% | $0.17 |    $0.11 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         4 |        5 |        5.0 |    0.0 |     4.3% |       – |
| all sources | Chao2     |        10 |       17 |       10.0 |    8.1 |    14.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                                  | where                                                                  | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | Reading ahead from the snippet's fresh mix projects at NaN                                                                                              | site/src/snippets/guides/scrubbing/project.ts:14 (module scope)        |     1 |     3 | medium   |
| D2  | The scrubber can offer history that has already been discarded                                                                                          | site/src/snippets/guides/scrubbing/seek.ts:24 (frame)                  |     1 |     3 | medium   |
| D3  | The scrubber accepts input before seeking is initialized                                                                                                | site/src/snippets/guides/scrubbing/seek.ts:32 (input listener)         |     1 |     3 | low      |
| D4  | A default range input quantizes fractional mix times                                                                                                    | site/src/snippets/guides/scrubbing/seek.ts:26 (frame)                  |     1 |     3 | medium   |
| D5  | The back button throws when less than two seconds can be rewound                                                                                        | site/src/snippets/guides/scrubbing/transport.ts:43 (click listener)    |     1 |     3 | medium   |
| D6  | Transport cues can finish before the first displayed frame                                                                                              | site/src/snippets/guides/scrubbing/transport.ts:31 (top level)         |     2 |     1 | medium   |
| D7  | The forecast example never gives the card any motion to project.                                                                                        | site/src/snippets/guides/scrubbing/project.ts:9 (top-level mix setup)  |     3 |     1 | medium   |
| D8  | The projection example's mix has no history, so the debug panel cannot seek it                                                                          | site/src/snippets/guides/scrubbing/project.ts:14 (mix setup)           |     4 |     3 | low      |
| D9  | The scrubber keeps syncing the mix while the thumb is held, so its history keeps aging under the drag                                                   | site/src/snippets/guides/scrubbing/seek.ts:27 (frame)                  |     4 |     1 | medium   |
| D10 | A stationary pointer click calls endDrag and ends an active keyboard scrub even though focus never changed                                              | site/src/snippets/guides/scrubbing/seek.ts:54 (endDrag)                |     4 |     1 | low      |
| D11 | Removing the scrubber leaves its frame loop and window listeners running                                                                                | site/src/snippets/guides/scrubbing/seek.ts:35 (frame)                  |     4 |     3 | medium   |
| D12 | Removing the transport view leaves both mixes syncing forever                                                                                           | site/src/snippets/guides/scrubbing/transport.ts:46 (frame)             |     4 |     3 | medium   |
| D13 | After the tab is hidden and shown again, both transport mixes jump forward through the whole hidden interval because the clock is not rebased on resume | site/src/snippets/guides/scrubbing/transport.ts:47 (frame)             |     5 |     2 | medium   |
| D14 | After a tab switch, the scrubber's first sync jumps across the hidden interval and uses up the history window it kept before                            | site/src/snippets/guides/scrubbing/seek.ts:29 (frame)                  |     5 |     1 | medium   |
| D15 | Releasing the slider temporarily strands the recorded future                                                                                            | site/src/snippets/guides/scrubbing/seek.ts:36 (frame)                  |     7 |     3 | medium   |
| D16 | The scrubber draws directly from the input handler instead of leaving drawing to the paint step                                                         | site/src/snippets/guides/scrubbing/seek.ts:54 (scrubber input handler) |     7 |     2 | medium   |
| D17 | The scrubber's standalone frame loop bypasses focus settling, so the mix does not settle to rest when focus is lost                                     | site/src/snippets/guides/scrubbing/seek.ts:28 (frame)                  |     7 |     4 | medium   |
| D18 | The transport's standalone frame loop bypasses focus settling, so its mixes do not settle to rest when focus is lost                                    | site/src/snippets/guides/scrubbing/transport.ts:53 (frame)             |     7 |     4 | medium   |
| D19 | The scrubber keeps playing when the first keyboard seek is End                                                                                          | site/src/snippets/guides/scrubbing/seek.ts:49 (input listener)         |     8 |     1 | low      |
