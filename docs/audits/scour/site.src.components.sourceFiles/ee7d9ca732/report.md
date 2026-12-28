# site.src.components.sourceFiles: saturation

Repeated blind reviews of the area `site.src.components.sourceFiles` (7 files, 642 lines) at the frozen commit
`ee7d9ca732`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D54 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.13. `skulkr ledger report site.src.components.sourceFiles` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        5 |   3 |        5 |   5 |   0 |          – |      – |        – | $0.29 |    $0.06 |     2.0 |
|   2 | codex  |        4 |   1 |        6 |   4 |   2 |        8.0 |    2.0 |    25.0% | $0.29 |    $0.10 |     2.2 |
|   3 | codex  |        6 |   1 |       10 |   7 |   3 |       15.4 |    5.4 |    37.7% | $0.24 |    $0.08 |     1.8 |
|   4 | codex  |        5 |   4 |       15 |  12 |   3 |       33.0 |   18.0 |    57.1% | $0.19 |    $0.07 |     1.2 |
|   5 | codex  |        7 |   4 |       19 |  13 |   6 |       30.3 |   11.3 |    42.3% | $0.33 |    $0.07 |     2.0 |
|   6 | codex  |        5 |   2 |       21 |  14 |   5 |       37.3 |   16.3 |    40.8% | $0.27 |    $0.08 |     1.5 |
|   7 | codex  |        6 |   2 |       23 |  13 |   8 |       32.1 |    9.1 |    30.0% | $0.32 |    $0.08 |     1.9 |
|   8 | codex  |        6 |   3 |       26 |  15 |   8 |       38.3 |   12.3 |    31.0% | $0.28 |    $0.09 |     1.7 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       16 |       21.1 |    5.1 |    21.0% |       – |
| all sources | Chao2     |        26 |       66 |        8.0 |   23.6 |    16.6% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                            | where                                                                        | first | codex | severity |
|-----|---------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------|------:|------:|----------|
| D1  | Repeated copies clear the latest feedback early                                                                                                   | site/src/components/CopyCode.astro:16 (copy)                                 |     – |     0 | low      |
| D2  | CRLF listings expose declarations meant only for the type checker                                                                                 | site/src/components/Listing.astro:23 (component frontmatter)                 |     – |     0 | low      |
| D3  | Switching windows discards keyboard focus on live playback controls                                                                               | site/src/components/Live.tsx:72 (Live)                                       |     – |     0 | low      |
| D4  | An older demo import can replace the current demo                                                                                                 | site/src/components/Live.tsx:31 (Live)                                       |     – |     0 | medium   |
| D5  | A failed demo import leaves a blank stage with working-looking controls                                                                           | site/src/components/Live.tsx:31 (Live)                                       |     3 |     1 | medium   |
| D6  | A failed debug panel import rejects without user feedback                                                                                         | site/src/components/DebugPanel.astro:33 (panel bootstrap)                    |     – |     0 | low      |
| D7  | Source discovery mistakes prose for imports and skips valid imports                                                                               | site/src/components/Source.astro:34 (component frontmatter)                  |     – |     0 | medium   |
| D8  | Source discovery rejects TSX directory entry points                                                                                               | site/src/components/Source.astro:25 (resolve)                                |     – |     0 | low      |
| D9  | The copy button covers the first line of long code blocks                                                                                         | site/src/components/CopyCode.astro:51 (code-block copy styles)               |     – |     0 | low      |
| D10 | The install button reports clipboard failure only through generated content                                                                       | site/src/components/CopyCode.astro:19 (data-copy click handler)              |     – |     0 | low      |
| D11 | Running the frame-loop demo again while paused skips its opening trip                                                                             | site/src/components/Live.tsx:87 (Live)                                       |     – |     0 | medium   |
| D12 | Changing the system motion preference leaves mounted demos autoplaying                                                                            | site/src/components/Live.tsx:19 (Live)                                       |     – |     0 | medium   |
| D13 | The focus hint incorrectly promises to resume a manually paused demo.                                                                             | site/src/components/Live.tsx:71 (Live)                                       |     – |     0 | low      |
| D14 | Changing the demo file can leave the previous demo running.                                                                                       | site/src/components/Live.tsx:36 (Live)                                       |     – |     0 | low      |
| D15 | Stopping a scrolled-off demo removes its height from the page.                                                                                    | site/src/components/Live.tsx:54 (Live)                                       |     – |     0 | medium   |
| D16 | The pager leads to a final page with no Previous link                                                                                             | site/src/components/Pager.astro:10 (Pager)                                   |     – |     0 | low      |
| D17 | Live can act on a stale visibility entry when the observer batches updates                                                                        | site/src/components/Live.tsx:42 (Live)                                       |     – |     0 | low      |
| D18 | Keyboard users lose focus when starting a reduced-motion demo                                                                                     | site/src/components/Live.tsx:98 (Live)                                       |     – |     0 | low      |
| D19 | Clicking Run again while a demo is paused leaves it paused.                                                                                       | site/src/components/Live.tsx:92 (Live)                                       |     – |     0 | medium   |
| D20 | Listings hide declarations and imports their displayed code still needs                                                                           | site/src/components/Listing.astro:24 (Listing)                               |     – |     0 | medium   |
| D21 | A synchronous demo startup error escapes the live example                                                                                         | site/src/components/Live.tsx:75 (Live)                                       |     – |     0 | medium   |
| D22 | A live demo that fails to start still claims to be playing                                                                                        | site/src/components/Live.tsx:104 (Live)                                      |     4 |     2 | low      |
| D23 | Source fails to render for a JavaScript-spelled import of a TypeScript file                                                                       | site/src/components/sourceFiles.ts:28 (resolve)                              |     – |     0 | medium   |
| D24 | Source rejects directory imports that end in a slash                                                                                              | site/src/components/sourceFiles.ts:24 (resolve)                              |     – |     0 | low      |
| D25 | Code-block clipboard feedback can go unannounced                                                                                                  | site/src/components/CopyCode.astro:51 (copyOnClick callback for code blocks) |     – |     0 | medium   |
| D26 | Pausing the live demo leaves the mix rate unchanged.                                                                                              | site/src/components/Live.tsx:66 (Live)                                       |     – |     0 | medium   |
| D27 | Source listings omit lazily imported explainer files.                                                                                             | site/src/components/sourceFiles.ts:10 (dependencies)                         |     – |     0 | low      |
| D28 | Source listings omit dependencies referenced through TypeScript import types.                                                                     | site/src/components/sourceFiles.ts:10 (dependencies)                         |     – |     0 | low      |
| D29 | The install button's copy confirmation can appear outside the viewport.                                                                           | site/src/components/CopyCode.astro:96 (inline copy status styling)           |     – |     0 | low      |
| D30 | Code-block copy buttons are invisible to touch users on hybrid devices.                                                                           | site/src/components/CopyCode.astro:116 (copy button visibility)              |     – |     0 | low      |
| D31 | A replacement demo inherits permission to animate under reduced motion.                                                                           | site/src/components/Live.tsx:27 (Live)                                       |     – |     0 | low      |
| D32 | With reduced motion enabled, a demo startup error is dropped and never shown to the user                                                          | site/src/components/Live.tsx:96 (Live run effect)                            |     – |     0 | medium   |
| D33 | If one demo file is paused, the demo that replaces it starts paused too because the pause state is not reset on file change                       | site/src/components/Live.tsx:40 (Live)                                       |     – |     0 | low      |
| D34 | API code blocks get no Copy button                                                                                                                | site/src/components/CopyCode.astro:49 (code block setup)                     |     1 |     1 | low      |
| D35 | While a new clipboard request is pending, the previous copy's success message stays on screen                                                     | site/src/components/CopyCode.astro:16 (copyOnClick)                          |     – |     0 | low      |
| D36 | Turning on reduced motion clears a startup error already on screen                                                                                | site/src/components/Live.tsx:98 (Live)                                       |     1 |     2 | medium   |
| D37 | A GPU demo that recovers on its own stays marked as failed                                                                                        | site/src/components/Live.tsx:94 (Live)                                       |     – |     0 | medium   |
| D38 | The debug panel installs history only after the logo mix exists, so that mix has no history                                                       | site/src/components/DebugPanel.astro:32 (panel startup)                      |     – |     0 | medium   |
| D39 | Returning through browser history can restore the old debug-panel setting                                                                         | site/src/components/DebugPanel.astro:6 (panel setup)                         |     3 |     1 | low      |
| D40 | Pager disappears on static hosts that serve a route without a trailing slash                                                                      | site/src/components/Pager.astro:8 (current-page lookup)                      |     – |     0 | low      |
| D41 | An explicit directory import can resolve to and show the wrong source file                                                                        | site/src/components/sourceFiles.ts:36 (resolve)                              |     – |     0 | low      |
| D42 | A relative stylesheet import breaks the explainer page's Source section                                                                           | site/src/components/Source.astro:11 (source glob)                            |     – |     0 | low      |
| D43 | Query-suffixed imports of local TypeScript files fail to resolve and break the source panel                                                       | site/src/components/sourceFiles.ts:34 (resolve)                              |     – |     0 | medium   |
| D44 | Relative imports written as a bare '.' or '..' are not recognized as dependencies, so Source omits those files                                    | site/src/components/sourceFiles.ts:10 (dependencies)                         |     – |     0 | low      |
| D45 | When Play fails after a keyboard press, focus is dropped instead of moving to a recovery control                                                  | site/src/components/Live.tsx:138 (Live)                                      |     3 |     1 | low      |
| D46 | A relative directory import of the explainer root resolves to no file because the root's index is not found                                       | site/src/components/sourceFiles.ts:37 (resolve)                              |     – |     0 | low      |
| D47 | A supported brand asset import can make an explainer page fail to build.                                                                          | site/src/components/Source.astro:13 (raw source glob)                        |     1 |     2 | medium   |
| D48 | A JSX specifier can make Source display a different module from the one the explainer imports.                                                    | site/src/components/sourceFiles.ts:72 (resolve)                              |     1 |     1 | low      |
| D49 | Source describes brand and playground dependencies as site files.                                                                                 | site/src/components/Source.astro:43 (dependency note)                        |     1 |     2 | low      |
| D50 | Extensionless imports of JavaScript brand files break Source rendering.                                                                           | site/src/components/sourceFiles.ts:75 (resolve)                              |     2 |     1 | low      |
| D51 | Nested stylesheet imports are missing from the Source drawer                                                                                      | site/src/components/sourceFiles.ts:92 (sourceFiles)                          |     3 |     1 | low      |
| D52 | Source can show a TypeScript sibling in place of an explicitly imported JavaScript file                                                           | site/src/components/sourceFiles.ts:78 (resolve)                              |     4 |     3 | medium   |
| D53 | Source misses valid CSS imports with comments beside the import keyword                                                                           | site/src/components/sourceFiles.ts:92 (cssDependencies)                      |     4 |     2 | low      |
| D54 | Source mistakes CSS string contents for stylesheet imports                                                                                        | site/src/components/sourceFiles.ts:94 (cssDependencies)                      |     4 |     5 | low      |
| D55 | A local JSON import can prevent an explainer page from rendering                                                                                  | site/src/components/Source.astro:14 (text)                                   |     4 |     1 | medium   |
| D56 | Uppercase CSS import rules are not recognized, so the stylesheets they import are missing from the source viewer                                  | site/src/components/sourceFiles.ts:94 (cssDependencies)                      |     5 |     3 | low      |
| D57 | Copy buttons are missing from fenced API documentation examples                                                                                   | site/src/components/CopyCode.astro:50 (code block initialization)            |     5 |     2 | low      |
| D58 | Back navigation can show the debug panel on a URL that explicitly turns it off                                                                    | site/src/components/DebugPanel.astro:64 (pageshow listener)                  |     5 |     2 | low      |
| D59 | Raw text imports are followed as executable dependency graphs, so Source treats a file imported only as text as a module whose imports it follows | site/src/components/sourceFiles.ts:68 (resolve)                              |     5 |     1 | low      |
| D60 | A package stylesheet import is treated as a missing explainer file                                                                                | site/src/components/sourceFiles.ts:98 (cssDependencies)                      |     6 |     2 | low      |
| D61 | GitHub links can open a different revision from the source displayed on the page                                                                  | site/src/components/Source.astro:30 (source links)                           |     6 |     1 | low      |
| D62 | Source accepts engine subpath imports that the explainer rules prohibit                                                                           | site/src/components/sourceFiles.ts:41 (dependencies)                         |     7 |     1 | low      |
| D63 | A transient demo-module download failure leaves the demo disabled until a page reload                                                             | site/src/components/Live.tsx:64 (Live)                                       |     7 |     1 | low      |
| D64 | The React demo can collapse its stage while restarting after a scroll                                                                             | site/src/components/Live.tsx:98 (Live run effect)                            |     8 |     1 | low      |
| D65 | Direct requests for the built index file lose the reading-order links                                                                             | site/src/components/Pager.astro:8 (reading-order lookup)                     |     8 |     1 | low      |
| D66 | An extensionless type import can break the Source block even though it typechecks                                                                 | site/src/components/sourceFiles.ts:76 (resolve)                              |     8 |     1 | medium   |
