# site.src.components.Source: saturation

Repeated blind reviews of the area `site.src.components.Source` (7 files, 520 lines) at the frozen commit
`72261d8dcc`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Stopped: D36 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.26. `skulkr scour report site.src.components.Source` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   6 |        8 |   8 |   0 |          – |      – |        – | $0.18 |    $0.02 |     2.0 |
|   2 | codex  |        5 |   3 |       11 |   9 |   2 |       21.1 |   10.1 |    47.9% | $0.13 |    $0.03 |     1.3 |
|   3 | codex  |        8 |   3 |       14 |   8 |   4 |       19.3 |    5.3 |    24.2% | $0.25 |    $0.04 |     2.0 |
|   4 | codex  |        2 |   2 |       16 |  10 |   4 |       25.4 |    9.4 |    32.9% | $0.38 |    $0.06 |     1.7 |
|   5 | codex  |        6 |   5 |       22 |  16 |   4 |       47.6 |   25.6 |    47.4% | $0.41 |    $0.06 |     1.8 |
|   6 | codex  |        5 |   4 |       26 |  19 |   5 |       56.1 |   30.1 |    49.1% | $0.34 |    $0.07 |     1.5 |
|   7 | codex  |        4 |   1 |       27 |  18 |   6 |       50.1 |   23.1 |    41.5% | $0.35 |    $0.08 |     1.8 |
|   8 | codex  |        3 |   0 |       27 |  16 |   7 |       43.0 |   16.0 |    33.9% | $0.33 |    $0.09 |     1.6 |
|   9 | codex  |        4 |   1 |       28 |  17 |   5 |       53.7 |   25.7 |    34.4% | $0.33 |    $0.10 |     1.6 |
|  10 | codex  |        3 |   0 |       28 |  16 |   6 |       47.2 |   19.2 |    30.1% | $0.34 |    $0.11 |     1.4 |
|  11 | codex  |        3 |   1 |       29 |  16 |   7 |       45.6 |   16.6 |    28.3% | $0.31 |    $0.12 |     1.4 |
|  12 | codex  |        5 |   1 |       30 |  15 |   9 |       41.5 |   11.5 |    23.7% | $0.34 |    $0.12 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         9 |       16 |       20.4 |    4.4 |    17.0% |       – |
| all sources | Chao2     |        15 |       44 |       12.0 |   15.3 |    19.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                      | where                                                                        | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Repeated copies clear the latest feedback early                                                                             | site/src/components/CopyCode.astro:16 (copy)                                 |     – |     0 | low      |
| D2  | CRLF listings expose declarations meant only for the type checker                                                           | site/src/components/Listing.astro:23 (component frontmatter)                 |     – |     0 | low      |
| D3  | Switching windows discards keyboard focus on live playback controls                                                         | site/src/components/Live.tsx:72 (Live)                                       |     – |     0 | low      |
| D4  | An older demo import can replace the current demo                                                                           | site/src/components/Live.tsx:31 (Live)                                       |     – |     0 | medium   |
| D5  | A failed demo import leaves a blank stage with working-looking controls                                                     | site/src/components/Live.tsx:31 (Live)                                       |     5 |     1 | medium   |
| D6  | A failed debug panel import rejects without user feedback                                                                   | site/src/components/DebugPanel.astro:33 (panel bootstrap)                    |     – |     0 | low      |
| D7  | Source discovery mistakes prose for imports and skips valid imports                                                         | site/src/components/Source.astro:34 (component frontmatter)                  |     1 |     1 | medium   |
| D8  | Source discovery rejects TSX directory entry points                                                                         | site/src/components/Source.astro:25 (resolve)                                |     – |     0 | low      |
| D9  | The copy button covers the first line of long code blocks                                                                   | site/src/components/CopyCode.astro:51 (code-block copy styles)               |     – |     0 | low      |
| D10 | The install button reports clipboard failure only through generated content                                                 | site/src/components/CopyCode.astro:19 (data-copy click handler)              |     – |     0 | low      |
| D11 | Running the frame-loop demo again while paused skips its opening trip                                                       | site/src/components/Live.tsx:87 (Live)                                       |     1 |     1 | medium   |
| D12 | Changing the system motion preference leaves mounted demos autoplaying                                                      | site/src/components/Live.tsx:19 (Live)                                       |     – |     0 | medium   |
| D13 | The focus hint incorrectly promises to resume a manually paused demo.                                                       | site/src/components/Live.tsx:71 (Live)                                       |     – |     0 | low      |
| D14 | Changing the demo file can leave the previous demo running.                                                                 | site/src/components/Live.tsx:36 (Live)                                       |     – |     0 | low      |
| D15 | Stopping a scrolled-off demo removes its height from the page.                                                              | site/src/components/Live.tsx:54 (Live)                                       |     – |     0 | medium   |
| D16 | The pager leads to a final page with no Previous link                                                                       | site/src/components/Pager.astro:10 (Pager)                                   |     – |     0 | low      |
| D17 | Live can act on a stale visibility entry when the observer batches updates                                                  | site/src/components/Live.tsx:42 (Live)                                       |     – |     0 | low      |
| D18 | Keyboard users lose focus when starting a reduced-motion demo                                                               | site/src/components/Live.tsx:98 (Live)                                       |     – |     0 | low      |
| D19 | Clicking Run again while a demo is paused leaves it paused.                                                                 | site/src/components/Live.tsx:92 (Live)                                       |     – |     0 | medium   |
| D20 | Listings hide declarations and imports their displayed code still needs                                                     | site/src/components/Listing.astro:24 (Listing)                               |     1 |     1 | medium   |
| D21 | A synchronous demo startup error escapes the live example                                                                   | site/src/components/Live.tsx:75 (Live)                                       |     1 |     2 | medium   |
| D22 | A live demo that fails to start still claims to be playing                                                                  | site/src/components/Live.tsx:104 (Live)                                      |     1 |     1 | low      |
| D23 | Source fails to render for a JavaScript-spelled import of a TypeScript file                                                 | site/src/components/sourceFiles.ts:28 (resolve)                              |     1 |     3 | medium   |
| D24 | Source rejects directory imports that end in a slash                                                                        | site/src/components/sourceFiles.ts:24 (resolve)                              |     1 |     2 | low      |
| D25 | Code-block clipboard feedback can go unannounced                                                                            | site/src/components/CopyCode.astro:51 (copyOnClick callback for code blocks) |     1 |     3 | medium   |
| D26 | Pausing the live demo leaves the mix rate unchanged.                                                                        | site/src/components/Live.tsx:66 (Live)                                       |     2 |     1 | medium   |
| D27 | Source listings omit lazily imported explainer files.                                                                       | site/src/components/sourceFiles.ts:10 (dependencies)                         |     2 |     2 | low      |
| D28 | Source listings omit dependencies referenced through TypeScript import types.                                               | site/src/components/sourceFiles.ts:10 (dependencies)                         |     2 |     2 | low      |
| D29 | The install button's copy confirmation can appear outside the viewport.                                                     | site/src/components/CopyCode.astro:96 (inline copy status styling)           |     3 |     1 | low      |
| D30 | Code-block copy buttons are invisible to touch users on hybrid devices.                                                     | site/src/components/CopyCode.astro:116 (copy button visibility)              |     3 |     1 | low      |
| D31 | A replacement demo inherits permission to animate under reduced motion.                                                     | site/src/components/Live.tsx:27 (Live)                                       |     3 |     1 | low      |
| D32 | With reduced motion enabled, a demo startup error is dropped and never shown to the user                                    | site/src/components/Live.tsx:96 (Live run effect)                            |     4 |     1 | medium   |
| D33 | If one demo file is paused, the demo that replaces it starts paused too because the pause state is not reset on file change | site/src/components/Live.tsx:40 (Live)                                       |     4 |     4 | low      |
| D34 | API code blocks get no Copy button                                                                                          | site/src/components/CopyCode.astro:49 (code block setup)                     |     5 |     2 | low      |
| D35 | While a new clipboard request is pending, the previous copy's success message stays on screen                               | site/src/components/CopyCode.astro:16 (copyOnClick)                          |     5 |     1 | low      |
| D36 | Turning on reduced motion clears a startup error already on screen                                                          | site/src/components/Live.tsx:98 (Live)                                       |     5 |     5 | medium   |
| D37 | A GPU demo that recovers on its own stays marked as failed                                                                  | site/src/components/Live.tsx:94 (Live)                                       |     5 |     5 | medium   |
| D38 | The debug panel installs history only after the logo mix exists, so that mix has no history                                 | site/src/components/DebugPanel.astro:32 (panel startup)                      |     5 |     1 | medium   |
| D39 | Returning through browser history can restore the old debug-panel setting                                                   | site/src/components/DebugPanel.astro:6 (panel setup)                         |     6 |     4 | low      |
| D40 | Pager disappears on static hosts that serve a route without a trailing slash                                                | site/src/components/Pager.astro:8 (current-page lookup)                      |     6 |     1 | low      |
| D41 | An explicit directory import can resolve to and show the wrong source file                                                  | site/src/components/sourceFiles.ts:36 (resolve)                              |     6 |     2 | low      |
| D42 | A relative stylesheet import breaks the explainer page's Source section                                                     | site/src/components/Source.astro:11 (source glob)                            |     6 |     2 | low      |
| D43 | Query-suffixed imports of local TypeScript files fail to resolve and break the source panel                                 | site/src/components/sourceFiles.ts:34 (resolve)                              |     7 |     2 | medium   |
| D44 | Relative imports written as a bare '.' or '..' are not recognized as dependencies, so Source omits those files              | site/src/components/sourceFiles.ts:10 (dependencies)                         |     9 |     2 | low      |
| D45 | When Play fails after a keyboard press, focus is dropped instead of moving to a recovery control                            | site/src/components/Live.tsx:138 (Live)                                      |    11 |     1 | low      |
| D46 | A relative directory import of the explainer root resolves to no file because the root's index is not found                 | site/src/components/sourceFiles.ts:37 (resolve)                              |    12 |     1 | low      |
