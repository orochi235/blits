# site.src.live.examples.threshold-wipe: saturation

Repeated blind reviews of the area `site.src.live.examples.threshold-wipe` (8 files, 970 lines) at the frozen commit
`15b8b28999`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.10. `skulkr scour report site.src.live.examples.threshold-wipe` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.28 |    $0.03 |     2.5 |
|   2 | codex  |       10 |   4 |       15 |   9 |   6 |       18.4 |    3.4 |    18.4% | $0.39 |    $0.04 |     2.3 |
|   3 | codex  |       15 |   7 |       22 |  13 |   4 |       36.1 |   14.1 |    27.6% | $0.40 |    $0.05 |     3.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       22 |       36.1 |   14.1 |    27.6% |       – |
| all sources | Chao2     |         3 |       22 |        3.0 |   14.1 |    27.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                         | where                                                              | first | codex | severity |
|-----|--------------------------------------------------------------------------------|--------------------------------------------------------------------|------:|------:|----------|
| D1  | Sequence maintains a separate frame-time origin                                | site/src/live/examples/sequence.ts:86 (demo frame callback)        |     1 |     2 | low      |
| D2  | The sequence slider can seek before retained history and throw                 | site/src/live/examples/sequence.ts:77 (scrub input handler)        |     1 |     2 | medium   |
| D3  | Burst accepts an unbounded queue of clicks while the debug clock is paused     | site/src/live/examples/burst.ts:88 (canvas click handler)          |     1 |     1 | low      |
| D4  | A hovering card moves its own hit target away from the pointer                 | site/src/live/examples/glow.ts:53 (demo frame callback)            |     1 |     3 | medium   |
| D5  | The reveal stops repeating when a pass is retired before coast                 | site/src/live/examples/reveal.ts:59 (play)                         |     1 |     3 | medium   |
| D6  | The reveal does not rearm a replayed pass after a seek                         | site/src/live/examples/reveal.ts:59 (play)                         |     1 |     2 | medium   |
| D7  | The reveal can finish before a delayed first frame observes its letters        | site/src/live/examples/reveal.ts:48 (play)                         |     1 |     1 | low      |
| D8  | Switching wipe modes leaves every previous mix running                         | site/src/live/examples/threshold-wipe.ts:190 (choose)              |     1 |     3 | high     |
| D9  | Seeking before a wipe mode change leaves the canvas on the newest mode         | site/src/live/examples/threshold-wipe.ts:188 (choose)              |     1 |     3 | medium   |
| D10 | The wipe slider jumps to the opposite end when scrubbed to maximum             | site/src/live/examples/threshold-wipe.ts:235 (demo frame callback) |     1 |     3 | medium   |
| D11 | Wipe setup throws if a CPU canvas context is unavailable                       | site/src/live/examples/threshold-wipe.ts:213 (start)               |     1 |     1 | low      |
| D12 | Rapid loop switches fade the dots toward transparent                           | site/src/live/examples/crossfade.ts:78 (switch click handler)      |     2 |     2 | medium   |
| D13 | Rapid brand changes briefly bring back the original indigo theme               | site/src/live/examples/retheme.ts:143 (pick)                       |     2 |     1 | medium   |
| D14 | Retheme treats constant OKLab lightness as constant text contrast              | site/src/live/examples/retheme.ts:16 (THEME comment)               |     2 |     1 | low      |
| D15 | The wipe accepts slider input before the sweep can handle it                   | site/src/live/examples/threshold-wipe.ts:117 (demo setup)          |     2 |     1 | low      |
| D16 | A burst clicked before the first sync is never pruned.                         | site/src/live/examples/burst.ts:88 (canvas click handler)          |     3 |     1 | low      |
| D17 | Repeated branching at one mix time accumulates discarded bursts.               | site/src/live/examples/burst.ts:101 (demo frame)                   |     3 |     1 | low      |
| D18 | Retheme promises constant chroma for colors that cannot retain it in sRGB.     | site/src/live/examples/retheme.ts:15 (THEME)                       |     3 |     1 | low      |
| D19 | The reveal stays visible when focus is lost during its frozen hold.            | site/src/live/examples/reveal.ts:65 (demo frame registration)      |     3 |     1 | medium   |
| D20 | The sequence slider moves without updating the bars while the stage is paused. | site/src/live/examples/sequence.ts:75 (scrub input handler)        |     3 |     1 | medium   |
| D21 | The wipe starts partway through its sweep based on page uptime.                | site/src/live/examples/threshold-wipe.ts:198 (choose)              |     3 |     1 | low      |
| D22 | Keyboard scrubbing skips the sequence endpoint.                                | site/src/live/examples/sequence.ts:103 (demo frame)                |     3 |     1 | medium   |
