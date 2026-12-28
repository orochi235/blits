# apps.devtools: saturation

Repeated blind reviews of the area `apps.devtools` (12 files, 542 lines) at the frozen commit
`44b8f7d83e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.41, or 40 occasions have run.
Stopped: D36 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.28. `skulkr ledger report apps.devtools` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        6 |   0 |        6 |   6 |   0 |          – |      – |        – | $0.19 |    $0.03 |     1.0 |
|   2 | codex  |        6 |   1 |        9 |   7 |   2 |       15.1 |    6.1 |    40.5% | $0.12 |    $0.03 |     1.3 |
|   3 | codex  |        8 |   1 |       11 |   6 |   3 |       15.0 |    4.0 |    22.2% | $0.18 |    $0.04 |     1.3 |
|   4 | codex  |        6 |   5 |       16 |  11 |   3 |       31.1 |   15.1 |    40.5% | $0.22 |    $0.04 |     1.9 |
|   5 | codex  |        4 |   2 |       18 |  11 |   5 |       27.7 |    9.7 |    33.2% | $0.23 |    $0.05 |     1.5 |
|   6 | codex  |        4 |   0 |       18 |   9 |   5 |       24.8 |    6.8 |    23.8% | $0.18 |    $0.06 |     1.3 |
|   7 | codex  |        5 |   1 |       19 |   9 |   5 |       25.9 |    6.9 |    21.1% | $0.20 |    $0.07 |     1.3 |
|   8 | codex  |        4 |   0 |       19 |   8 |   6 |       23.7 |    4.7 |    16.5% | $0.21 |    $0.08 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |        8.5 |    0.5 |     5.2% |       – |
| all sources | Chao2     |        11 |       22 |        8.0 |    2.7 |     8.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                               | where                                                        | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------|------:|------:|----------|
| D1  | A superseded handshake keeps its page port and agent alive                                                                           | apps/devtools/src/pair.ts:155 (pair)                         |     2 |     2 | medium   |
| D2  | A cancelled history reload strands the button and changes the stored preference                                                      | apps/devtools/src/pair.ts:45 (mark)                          |     1 |     3 | medium   |
| D3  | History requests can act on stale status during worker reconnection                                                                  | apps/devtools/src/link.ts:27 (link)                          |     – |     0 | medium   |
| D4  | A late history failure can clear the next document's pending change                                                                  | apps/devtools/src/pair.ts:184 (pair)                         |     1 |     1 | medium   |
| D5  | History status can disagree with the restored page's mix history                                                                     | apps/devtools/src/pair.ts:105 (pair)                         |     – |     0 | low      |
| D6  | A failed initial snapshot leaves a page watcher and timer running                                                                    | apps/devtools/src/page.ts:32 (start)                         |     1 |     2 | low      |
| D7  | The history button promises coverage that mixes with their own settings do not receive                                               | apps/devtools/src/panel.tsx:43 (App)                         |     – |     0 | low      |
| D8  | The panel waits indefinitely if the page port never answers the handshake.                                                           | apps/devtools/src/pair.ts:164 (attach)                       |     1 |     3 | medium   |
| D9  | If sending the handshake fails, attachment cleanup is skipped.                                                                       | apps/devtools/src/pair.ts:170 (attach)                       |     2 |     2 | low      |
| D10 | Replacing a live connection can leave the previous agent's state visible in the panel.                                               | apps/devtools/src/panel.tsx:33 (App)                         |     1 |     1 | medium   |
| D11 | Finishing a slow page load resets an already attached panel                                                                          | apps/devtools/src/pair.ts:192 (pair)                         |     3 |     1 | medium   |
| D12 | Closing an old connection can dispose the replacement agent                                                                          | apps/devtools/src/pair.ts:76 (pair/attach)                   |     – |     0 | medium   |
| D13 | An older attach can replace the live agent during a newer attach                                                                     | apps/devtools/src/pair.ts:55 (pair/attach)                   |     – |     0 | medium   |
| D14 | A failed tab connection bypasses attachment cleanup                                                                                  | apps/devtools/src/pair.ts:82 (pair/attach)                   |     – |     0 | medium   |
| D15 | Two viewers of the same tab share and disrupt one agent                                                                              | apps/devtools/src/relay.ts:13 (runtime onConnect)            |     1 |     2 | medium   |
| D16 | The initial attach status can arrive before React listens                                                                            | apps/devtools/src/panel.tsx:22 (App)                         |     – |     0 | medium   |
| D17 | The panel keeps the previous page's controls after an unreachable navigation                                                         | apps/devtools/src/panel.tsx:31 (App)                         |     – |     0 | medium   |
| D18 | The history indicator accepts values that startup ignores                                                                            | apps/devtools/src/pair.ts:62 (pair/attach)                   |     – |     0 | low      |
| D19 | Failed agent startup can leave watch hooks in the inspected page                                                                     | apps/devtools/src/page.ts:18 (start)                         |     1 |     1 | medium   |
| D20 | Repeated clicks queue separate history reloads                                                                                       | apps/devtools/src/panel.tsx:36 (App)                         |     – |     0 | low      |
| D21 | The docked panel clips its lower content in short DevTools panes                                                                     | apps/devtools/src/panel.css:1 (.dt-root)                     |     – |     0 | low      |
| D22 | The panel still reports a working attachment after the tab port disconnects.                                                         | apps/devtools/src/pair.ts:84 (attach)                        |     – |     0 | medium   |
| D23 | Navigation during attachment can leave the relay and agent in different documents.                                                   | apps/devtools/src/pair.ts:55 (attach)                        |     – |     0 | medium   |
| D24 | A failed reload can leave a history setting change in effect for the next navigation.                                                | apps/devtools/src/pair.ts:104 (panel message handler)        |     – |     0 | medium   |
| D25 | Reloading with history enabled leaves mixes that share a transport unable to scrub.                                                  | apps/devtools/src/start.ts:9 (document-start initialization) |     – |     0 | medium   |
| D26 | The tab can reload even when page storage rejects the history setting write.                                                         | apps/devtools/src/worker.ts:21 (real.run)                    |     – |     0 | medium   |
| D27 | A same-origin tab opened with an opener inherits the opener's history opt-in.                                                        | apps/devtools/src/start.ts:8 (startup script)                |     4 |     1 | low      |
| D28 | The history button can change the history setting for a different origin during navigation.                                          | apps/devtools/src/pair.ts:95 (pair history message handler)  |     – |     0 | medium   |
| D29 | Navigation between the history setting write and the reload can cause the request to reload a different page from the one it marked. | apps/devtools/src/pair.ts:104 (pair)                         |     – |     0 | low      |
| D30 | A nonfinite history marker can make the recorder retain unbounded history.                                                           | apps/devtools/src/start.ts:9 (document-start initialization) |     – |     0 | low      |
| D31 | The window relay forwards malformed protocol messages that trigger uncaught exceptions.                                              | apps/devtools/src/relay.ts:14 (up)                           |     – |     0 | low      |
| D32 | Overlapping panels share traffic while only the newest panel owns the agent                                                          | apps/devtools/src/page.ts:19 (start)                         |     1 |     3 | medium   |
| D33 | A same-origin tab opened with an opener inherits history                                                                             | apps/devtools/src/start.ts:8 (document initialization)       |     4 |     1 | medium   |
| D34 | Reattaching to a document can silently drop commands while the panel still shows it as attached.                                     | apps/devtools/src/pair.ts:92 (attach)                        |     2 |     1 | medium   |
| D35 | A slower superseded start can dispose the agent installed by a newer attach.                                                         | apps/devtools/src/page.ts:19 (start)                         |     3 |     1 | medium   |
| D36 | A full sessionStorage rejects the history setting write, so Reload with history silently has no effect                               | apps/devtools/src/history.ts:17 (reloadHistory)              |     4 |     5 | medium   |
| D37 | A canceled history reload leaves the setting change behind, so a later navigation changes the preference                             | apps/devtools/src/history.ts:15 (reloadHistory)              |     4 |     5 | medium   |
| D38 | Retrying the history toggle keeps showing the previous attempt's failure                                                             | apps/devtools/src/status.ts:64 (toggle)                      |     4 |     2 | low      |
| D39 | If sending the detach notification fails, closing the page port is skipped                                                           | apps/devtools/src/pair.ts:79 (detach)                        |     4 |     4 | medium   |
| D40 | The reconnect token ordering resets when the worker makes a new pairing, so attach order is not kept across pairings                 | apps/devtools/src/page.ts:19 (start)                         |     4 |     2 | medium   |
| D41 | A slow successful reload can time out and lose the requested history change                                                          | apps/devtools/src/history.ts:20 (reloadHistory)              |     5 |     2 | medium   |
| D42 | A queued command from the previous port can run on the replacement agent                                                             | apps/devtools/src/page.ts:34 (start)                         |     5 |     1 | low      |
| D43 | A temporary pause during the handshake leaves the panel unreachable after the page resumes                                           | apps/devtools/src/pair.ts:143 (attach)                       |     7 |     1 | medium   |
