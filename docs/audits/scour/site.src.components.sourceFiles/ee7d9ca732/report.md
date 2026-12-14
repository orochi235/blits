# site.src.components.sourceFiles: saturation

Repeated blind reviews of the area `site.src.components.sourceFiles` (7 files, 642 lines) at the frozen commit
`ee7d9ca732`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.20. `skulkr scour report site.src.components.sourceFiles` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   3 |        5 |   5 |   0 |          – |      – |        – | $0.29 |    $0.06 |     2.0 |
|   2 | codex  |        4 |   1 |        6 |   3 |   3 |        6.8 |    0.8 |    11.1% | $0.29 |    $0.10 |     2.2 |
|   3 | codex  |        6 |   1 |       10 |   6 |   3 |       14.0 |    4.0 |    26.7% | $0.24 |    $0.08 |     1.8 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        15 |       35 |       45.0 |   10.0 |    20.1% |       – |
| all sources | Chao2     |        15 |       35 |        3.0 |   10.0 |    20.1% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                      | where                                                                        | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Repeated copies clear the latest feedback early                                                                             | site/src/components/CopyCode.astro:16 (copy)                                 |     – |     0 | low      |
| D2  | CRLF listings expose declarations meant only for the type checker                                                           | site/src/components/Listing.astro:23 (component frontmatter)                 |     – |     0 | low      |
| D3  | Switching windows discards keyboard focus on live playback controls                                                         | site/src/components/Live.tsx:72 (Live)                                       |     – |     0 | low      |
| D4  | An older demo import can replace the current demo                                                                           | site/src/components/Live.tsx:31 (Live)                                       |     – |     0 | medium   |
| D5  | A failed demo import leaves a blank stage with working-looking controls                                                     | site/src/components/Live.tsx:31 (Live)                                       |     3 |     1 | medium   |
| D6  | A failed debug panel import rejects without user feedback                                                                   | site/src/components/DebugPanel.astro:33 (panel bootstrap)                    |     – |     0 | low      |
| D7  | Source discovery mistakes prose for imports and skips valid imports                                                         | site/src/components/Source.astro:34 (component frontmatter)                  |     – |     0 | medium   |
| D8  | Source discovery rejects TSX directory entry points                                                                         | site/src/components/Source.astro:25 (resolve)                                |     – |     0 | low      |
| D9  | The copy button covers the first line of long code blocks                                                                   | site/src/components/CopyCode.astro:51 (code-block copy styles)               |     – |     0 | low      |
| D10 | The install button reports clipboard failure only through generated content                                                 | site/src/components/CopyCode.astro:19 (data-copy click handler)              |     – |     0 | low      |
| D11 | Running the frame-loop demo again while paused skips its opening trip                                                       | site/src/components/Live.tsx:87 (Live)                                       |     – |     0 | medium   |
| D12 | Changing the system motion preference leaves mounted demos autoplaying                                                      | site/src/components/Live.tsx:19 (Live)                                       |     – |     0 | medium   |
| D13 | The focus hint incorrectly promises to resume a manually paused demo.                                                       | site/src/components/Live.tsx:71 (Live)                                       |     – |     0 | low      |
| D14 | Changing the demo file can leave the previous demo running.                                                                 | site/src/components/Live.tsx:36 (Live)                                       |     – |     0 | low      |
| D15 | Stopping a scrolled-off demo removes its height from the page.                                                              | site/src/components/Live.tsx:54 (Live)                                       |     – |     0 | medium   |
| D16 | The pager leads to a final page with no Previous link                                                                       | site/src/components/Pager.astro:10 (Pager)                                   |     – |     0 | low      |
| D17 | Live can act on a stale visibility entry when the observer batches updates                                                  | site/src/components/Live.tsx:42 (Live)                                       |     – |     0 | low      |
| D18 | Keyboard users lose focus when starting a reduced-motion demo                                                               | site/src/components/Live.tsx:98 (Live)                                       |     – |     0 | low      |
| D19 | Clicking Run again while a demo is paused leaves it paused.                                                                 | site/src/components/Live.tsx:92 (Live)                                       |     – |     0 | medium   |
| D20 | Listings hide declarations and imports their displayed code still needs                                                     | site/src/components/Listing.astro:24 (Listing)                               |     – |     0 | medium   |
| D21 | A synchronous demo startup error escapes the live example                                                                   | site/src/components/Live.tsx:75 (Live)                                       |     – |     0 | medium   |
| D22 | A live demo that fails to start still claims to be playing                                                                  | site/src/components/Live.tsx:104 (Live)                                      |     – |     0 | low      |
| D23 | Source fails to render for a JavaScript-spelled import of a TypeScript file                                                 | site/src/components/sourceFiles.ts:28 (resolve)                              |     – |     0 | medium   |
| D24 | Source rejects directory imports that end in a slash                                                                        | site/src/components/sourceFiles.ts:24 (resolve)                              |     – |     0 | low      |
| D25 | Code-block clipboard feedback can go unannounced                                                                            | site/src/components/CopyCode.astro:51 (copyOnClick callback for code blocks) |     – |     0 | medium   |
| D26 | Pausing the live demo leaves the mix rate unchanged.                                                                        | site/src/components/Live.tsx:66 (Live)                                       |     – |     0 | medium   |
| D27 | Source listings omit lazily imported explainer files.                                                                       | site/src/components/sourceFiles.ts:10 (dependencies)                         |     – |     0 | low      |
| D28 | Source listings omit dependencies referenced through TypeScript import types.                                               | site/src/components/sourceFiles.ts:10 (dependencies)                         |     – |     0 | low      |
| D29 | The install button's copy confirmation can appear outside the viewport.                                                     | site/src/components/CopyCode.astro:96 (inline copy status styling)           |     – |     0 | low      |
| D30 | Code-block copy buttons are invisible to touch users on hybrid devices.                                                     | site/src/components/CopyCode.astro:116 (copy button visibility)              |     – |     0 | low      |
| D31 | A replacement demo inherits permission to animate under reduced motion.                                                     | site/src/components/Live.tsx:27 (Live)                                       |     – |     0 | low      |
| D32 | With reduced motion enabled, a demo startup error is dropped and never shown to the user                                    | site/src/components/Live.tsx:96 (Live run effect)                            |     – |     0 | medium   |
| D33 | If one demo file is paused, the demo that replaces it starts paused too because the pause state is not reset on file change | site/src/components/Live.tsx:40 (Live)                                       |     – |     0 | low      |
| D34 | API code blocks get no Copy button                                                                                          | site/src/components/CopyCode.astro:49 (code block setup)                     |     1 |     3 | low      |
| D35 | While a new clipboard request is pending, the previous copy's success message stays on screen                               | site/src/components/CopyCode.astro:16 (copyOnClick)                          |     – |     0 | low      |
| D36 | Turning on reduced motion clears a startup error already on screen                                                          | site/src/components/Live.tsx:98 (Live)                                       |     1 |     2 | medium   |
| D37 | A GPU demo that recovers on its own stays marked as failed                                                                  | site/src/components/Live.tsx:94 (Live)                                       |     – |     0 | medium   |
| D38 | The debug panel installs history only after the logo mix exists, so that mix has no history                                 | site/src/components/DebugPanel.astro:32 (panel startup)                      |     – |     0 | medium   |
| D39 | Returning through browser history can restore the old debug-panel setting                                                   | site/src/components/DebugPanel.astro:6 (panel setup)                         |     3 |     1 | low      |
| D40 | Pager disappears on static hosts that serve a route without a trailing slash                                                | site/src/components/Pager.astro:8 (current-page lookup)                      |     – |     0 | low      |
| D41 | An explicit directory import can resolve to and show the wrong source file                                                  | site/src/components/sourceFiles.ts:36 (resolve)                              |     – |     0 | low      |
| D42 | A relative stylesheet import breaks the explainer page's Source section                                                     | site/src/components/Source.astro:11 (source glob)                            |     – |     0 | low      |
| D43 | Query-suffixed imports of local TypeScript files fail to resolve and break the source panel                                 | site/src/components/sourceFiles.ts:34 (resolve)                              |     – |     0 | medium   |
| D44 | Relative imports written as a bare '.' or '..' are not recognized as dependencies, so Source omits those files              | site/src/components/sourceFiles.ts:10 (dependencies)                         |     – |     0 | low      |
| D45 | When Play fails after a keyboard press, focus is dropped instead of moving to a recovery control                            | site/src/components/Live.tsx:138 (Live)                                      |     3 |     1 | low      |
| D46 | A relative directory import of the explainer root resolves to no file because the root's index is not found                 | site/src/components/sourceFiles.ts:37 (resolve)                              |     – |     0 | low      |
| D47 | A supported brand asset import can make an explainer page fail to build.                                                    | site/src/components/Source.astro:13 (raw source glob)                        |     1 |     2 | medium   |
| D48 | A JSX specifier can make Source display a different module from the one the explainer imports.                              | site/src/components/sourceFiles.ts:72 (resolve)                              |     1 |     1 | low      |
| D49 | Source describes brand and playground dependencies as site files.                                                           | site/src/components/Source.astro:43 (dependency note)                        |     1 |     2 | low      |
| D50 | Extensionless imports of JavaScript brand files break Source rendering.                                                     | site/src/components/sourceFiles.ts:75 (resolve)                              |     2 |     1 | low      |
| D51 | Nested stylesheet imports are missing from the Source drawer                                                                | site/src/components/sourceFiles.ts:92 (sourceFiles)                          |     3 |     1 | low      |
