# site.src.live.guides.scrubbing: saturation

Repeated blind reviews of the area `site.src.live.guides.scrubbing` (1 file, 108 lines) at the frozen commit
`dfe23a331c`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (19.2%). The next defect should cost about $0.14. `skulkr scour report site.src.live.guides.scrubbing` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   5 |        5 |   5 |   0 |          – |      – |        – | $0.13 |    $0.03 |     1.3 |
|   2 | codex  |        3 |   2 |        7 |   6 |   1 |       10.8 |    3.8 |    56.3% | $0.10 |    $0.03 |     1.0 |
|   3 | codex  |        3 |   0 |        7 |   4 |   2 |        9.7 |    2.7 |    24.2% | $0.11 |    $0.05 |     1.0 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |        9 |       11.2 |    2.2 |    19.2% |       – |
| all sources | Chao2     |         6 |        9 |        3.0 |    2.2 |    19.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                | where                                                                 | first | codex | severity |
|-----|-----------------------------------------------------------------------|-----------------------------------------------------------------------|------:|------:|----------|
| D1  | Scrubbing back exposes expired history on the next drag               | site/src/live/guides/scrubbing.ts:88 (frame callback)                 |     – |     0 | high     |
| D2  | The scrubber offers times before the mix was created.                 | site/src/live/guides/scrubbing.ts:88 (demo frame callback)            |     – |     0 | high     |
| D3  | Keyboard scrubbing snaps back to the live edge between keystrokes     | site/src/live/guides/scrubbing.ts:80 (seek and release handlers)      |     1 |     2 | medium   |
| D4  | Scrubbing a paused demo moves the mix without updating the dots       | site/src/live/guides/scrubbing.ts:85 (frame callback)                 |     1 |     3 | medium   |
| D5  | Stopping the demo leaves its controls on a reused root                | site/src/live/guides/scrubbing.ts:57 (demo setup)                     |     1 |     2 | low      |
| D6  | A hop clicked before the first frame can expire before it appears     | site/src/live/guides/scrubbing.ts:64 (dot click handler)              |     1 |     1 | low      |
| D7  | An interrupted drag can leave playback held after focus returns       | site/src/live/guides/scrubbing.ts:82 (scrubber release listeners)     |     1 |     1 | low      |
| D8  | Releasing the scrubber at its starting value can leave playback held. | site/src/live/guides/scrubbing.ts:80 (scrubber listener registration) |     2 |     1 | medium   |
| D9  | Keyboard scrubbing cannot advance through recorded hops.              | site/src/live/guides/scrubbing.ts:88 (demo frame callback)            |     2 |     1 | medium   |
