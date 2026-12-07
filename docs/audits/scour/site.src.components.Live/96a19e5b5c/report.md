# site.src.components.Live: saturation

Repeated blind reviews of the area `site.src.components.Live` (6 files, 422 lines) at the frozen commit
`96a19e5b5c`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (10.1%). The next defect should cost about $0.13. `skulkr scour report site.src.components.Live` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  12 |       12 |  12 |   0 |          – |      – |        – | $0.17 |    $0.01 |     1.4 |
|   2 | codex  |       13 |   4 |       16 |   8 |   8 |       18.0 |    2.0 |    11.1% | $0.18 |    $0.02 |     1.7 |
|   3 | codex  |       11 |   1 |       17 |   8 |   1 |       26.3 |    9.3 |    20.9% | $0.16 |    $0.03 |     1.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         6 |       19 |       29.2 |   10.2 |    10.1% |       – |
| all sources | Chao2     |         6 |       19 |        3.0 |   10.2 |    10.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                      | where                                                           | first | codex | severity |
|-----|-----------------------------------------------------------------------------|-----------------------------------------------------------------|------:|------:|----------|
| D1  | Repeated copies clear the latest feedback early                             | site/src/components/CopyCode.astro:16 (copy)                    |     1 |     3 | low      |
| D2  | CRLF listings expose declarations meant only for the type checker           | site/src/components/Listing.astro:23 (component frontmatter)    |     1 |     3 | low      |
| D3  | Switching windows discards keyboard focus on live playback controls         | site/src/components/Live.tsx:72 (Live)                          |     – |     0 | low      |
| D4  | An older demo import can replace the current demo                           | site/src/components/Live.tsx:31 (Live)                          |     1 |     3 | medium   |
| D5  | A failed demo import leaves a blank stage with working-looking controls     | site/src/components/Live.tsx:31 (Live)                          |     1 |     3 | medium   |
| D6  | A failed debug panel import rejects without user feedback                   | site/src/components/DebugPanel.astro:33 (panel bootstrap)       |     2 |     2 | low      |
| D7  | Source discovery mistakes prose for imports and skips valid imports         | site/src/components/Source.astro:34 (component frontmatter)     |     1 |     3 | medium   |
| D8  | Source discovery rejects TSX directory entry points                         | site/src/components/Source.astro:25 (resolve)                   |     1 |     3 | low      |
| D9  | The copy button covers the first line of long code blocks                   | site/src/components/CopyCode.astro:51 (code-block copy styles)  |     – |     0 | low      |
| D10 | The install button reports clipboard failure only through generated content | site/src/components/CopyCode.astro:19 (data-copy click handler) |     1 |     1 | low      |
| D11 | Running the frame-loop demo again while paused skips its opening trip       | site/src/components/Live.tsx:87 (Live)                          |     1 |     1 | medium   |
| D12 | Changing the system motion preference leaves mounted demos autoplaying      | site/src/components/Live.tsx:19 (Live)                          |     1 |     3 | medium   |
| D13 | The focus hint incorrectly promises to resume a manually paused demo.       | site/src/components/Live.tsx:71 (Live)                          |     1 |     3 | low      |
| D14 | Changing the demo file can leave the previous demo running.                 | site/src/components/Live.tsx:36 (Live)                          |     1 |     1 | low      |
| D15 | Stopping a scrolled-off demo removes its height from the page.              | site/src/components/Live.tsx:54 (Live)                          |     1 |     1 | medium   |
| D16 | The pager leads to a final page with no Previous link                       | site/src/components/Pager.astro:10 (Pager)                      |     2 |     1 | low      |
| D17 | Live can act on a stale visibility entry when the observer batches updates  | site/src/components/Live.tsx:42 (Live)                          |     2 |     1 | low      |
| D18 | Keyboard users lose focus when starting a reduced-motion demo               | site/src/components/Live.tsx:98 (Live)                          |     2 |     1 | low      |
| D19 | Clicking Run again while a demo is paused leaves it paused.                 | site/src/components/Live.tsx:92 (Live)                          |     3 |     1 | medium   |
