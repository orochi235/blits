# site.src.live.guides.redraw: saturation

Repeated blind reviews of the area `site.src.live.guides.redraw` (5 files, 881 lines) at the frozen commit
`1f95fb5bf0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.37, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.13. `skulkr scour report site.src.live.guides.redraw` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.34 |    $0.07 |     3.3 |
|   2 | codex  |        4 |   1 |        6 |   3 |   3 |        6.8 |    0.8 |    11.1% | $0.35 |    $0.11 |     3.6 |
|   3 | codex  |        5 |   3 |        9 |   6 |   1 |       14.0 |    5.0 |    36.7% | $0.25 |    $0.10 |     2.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |        9 |       14.0 |    5.0 |    36.7% |       – |
| all sources | Chao2     |         3 |        9 |        3.0 |    5.0 |    36.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                        | where                                                                  | first | codex | severity |
|-----|-------------------------------------------------------------------------------|------------------------------------------------------------------------|------:|------:|----------|
| D1  | Catch up advances the demo from a host-maintained clock                       | site/src/live/guides/frame-loop.ts:140 (endHiddenPlay and catchHidden) |     1 |     3 | medium   |
| D2  | Selecting Catch up after returning can apply an already discarded gap         | site/src/live/guides/frame-loop.ts:146 (catchHidden)                   |     1 |     3 | medium   |
| D3  | The typing effect exposes partial words to assistive technology               | site/src/live/guides/in-order.ts:43 (typed)                            |     1 |     1 | low      |
| D4  | A card's hover target moves beyond the stationary button                      | site/src/live/guides/react-stage.tsx:174 (Card)                        |     1 |     1 | low      |
| D5  | A later change can be discarded by a draw earlier in the same browser frame   | site/src/live/guides/redraw.ts:14 (request)                            |     1 |     2 | medium   |
| D6  | The hover effect can reappear after the pointer leaves during the focus fade. | site/src/live/guides/react-stage.tsx:197 (Card onPointerLeave)         |     2 |     1 | medium   |
| D7  | Pick up can retain catch-up time committed during the same hide               | site/src/live/guides/frame-loop.ts:184 (stopped)                       |     3 |     1 | low      |
| D8  | The report scrubber snaps back while the debug panel holds its mix            | site/src/live/guides/in-order.ts:185 (onInput)                         |     3 |     1 | low      |
| D9  | Rewinding a paused mix keeps the guide drawing indefinitely                   | site/src/live/guides/frame-loop.ts:89 (idle)                           |     3 |     1 | medium   |
