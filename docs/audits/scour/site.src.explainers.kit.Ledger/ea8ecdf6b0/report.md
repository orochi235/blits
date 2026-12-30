# site.src.explainers.kit.Ledger: saturation

Repeated blind reviews of the area `site.src.explainers.kit.Ledger` (10 files, 919 lines) at the frozen commit
`ea8ecdf6b0`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D48 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.47. `skulkr ledger report site.src.explainers.kit.Ledger` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        4 |   4 |        4 |   4 |   0 |          – |      – |        – | $0.44 |    $0.11 |     3.1 |
|   2 | codex  |        3 |   2 |        6 |   5 |   1 |        8.5 |    2.5 |    51.0% | $0.35 |    $0.13 |     2.5 |
|   3 | codex  |        5 |   3 |        9 |   6 |   3 |       13.0 |    4.0 |    33.3% | $0.40 |    $0.13 |     2.9 |
|   4 | codex  |        5 |   1 |       10 |   6 |   1 |       15.6 |    5.6 |    31.8% | $0.38 |    $0.16 |     3.4 |
|   5 | codex  |        3 |   0 |       10 |   6 |   0 |       22.0 |   12.0 |    28.7% | $0.30 |    $0.19 |     2.4 |
|   6 | codex  |        2 |   0 |       10 |   5 |   1 |       14.2 |    4.2 |    22.0% | $0.29 |    $0.22 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        11 |       19 |       28.2 |    9.2 |    21.2% |       – |
| all sources | Chao2     |        11 |       19 |        6.0 |    9.2 |    21.2% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                       | where                                                       | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------|------:|------:|----------|
| D1  | Space can toggle a demo outside the visible viewport after pinch zoom                                                        | site/src/explainers/kit/space.ts:14 (shown)                 |     – |     0 | low      |
| D2  | Releasing a duplicate Space registration disables the surviving registration                                                 | site/src/explainers/kit/space.ts:50 (onSpace)               |     – |     0 | low      |
| D3  | Space on a debug panel button toggles a demo instead of pressing the button                                                  | site/src/explainers/kit/space.ts:25 (onKey)                 |     – |     0 | medium   |
| D4  | The settled Channel ledger can display a product that differs from the product of its displayed factors.                     | site/src/explainers/kit/settle.ts:148 (settled)             |     – |     0 | medium   |
| D5  | The focus fade scales rendered poses outside the explainer mixes                                                             | site/src/explainers/kit/settle.ts:89 (settled)              |     – |     0 | medium   |
| D6  | The settle mix stops updating the display once its animation goes idle                                                       | site/src/explainers/kit/settle.ts:75 (useSettle)            |     – |     0 | low      |
| D7  | Settling detaches a channel's scale method from its receiver                                                                 | site/src/explainers/kit/settle.ts:90 (settled)              |     – |     0 | low      |
| D8  | Settling leaves the solo lamps lit                                                                                           | site/src/explainers/kit/settle.ts:86 (settled)              |     – |     0 | medium   |
| D9  | Signal's lamps never settle on window blur                                                                                   | site/src/explainers/kit/settle.ts:93 (settled)              |     – |     0 | medium   |
| D10 | Settling ignores the weight threshold of a last channel                                                                      | site/src/explainers/kit/settle.ts:90 (settled)              |     – |     0 | medium   |
| D11 | Blurring the Role explainer breaks the role's handover for the focused subject                                               | site/src/explainers/kit/settle.ts:170 (settled)             |     – |     0 | medium   |
| D12 | Focus settling bypasses the scene mixes' gains                                                                               | site/src/explainers/kit/settle.ts:140 (settled)             |     – |     0 | medium   |
| D13 | Equal played values make settling mistake a role for independent multipliers                                                 | site/src/explainers/kit/settle.ts:187 (settled)             |     – |     0 | medium   |
| D14 | Space pauses a demo while focus is in the scrollable search results                                                          | site/src/explainers/kit/space.ts:26 (onKey)                 |     – |     0 | low      |
| D15 | The explainer settle mix runs on a separate transport                                                                        | site/src/explainers/kit/settle.ts:26 (Settle.constructor)   |     5 |     1 | medium   |
| D16 | Rest-less contributions survive below their effective off weight when settling                                               | site/src/explainers/kit/settle.ts:168 (settled)             |     – |     0 | low      |
| D17 | A held Space can stop scrolling when a demo enters view                                                                      | site/src/explainers/kit/space.ts:37 (onKey)                 |     – |     0 | low      |
| D18 | The Role comparison lamp settles its product differently from the ledger lamp                                                | site/src/explainers/kit/settle.ts:174 (settled)             |     – |     0 | medium   |
| D19 | Number-line tick generation can draw several labels at exactly the same position                                             | site/src/explainers/kit/draw.ts:87 (numberLine)             |     – |     0 | low      |
| D20 | Canvas color lookup can return inherited properties instead of CSS colors                                                    | site/src/explainers/kit/ink.ts:41 (readInk)                 |     – |     0 | low      |
| D21 | Ledger columns can show inherited object members for values a voice never wrote                                              | site/src/explainers/kit/Ledger.tsx:69 (Ledger)              |     – |     0 | low      |
| D22 | The ledger displays live weights alongside poses faded toward rest.                                                          | site/src/explainers/kit/Ledger.tsx:66 (Ledger)              |     – |     0 | medium   |
| D23 | Ledger formatting can call inherited Object methods as formatters                                                            | site/src/explainers/kit/Ledger.tsx:18 (Ledger)              |     – |     0 | low      |
| D24 | Ledger toggle rows discard additional voices with the same name                                                              | site/src/explainers/kit/Ledger.tsx:93 (rows)                |     – |     0 | low      |
| D25 | The ledger ignores literal CSS voice colors                                                                                  | site/src/explainers/kit/Ledger.tsx:54 (Ledger)              |     – |     0 | low      |
| D26 | A nonlinear number line draws the rest marker and the bar origin in the wrong place                                          | site/src/explainers/kit/draw.ts:50 (numberLine)             |     – |     0 | low      |
| D27 | A shallow number-line panel overlaps its rows with the axis labels                                                           | site/src/explainers/kit/draw.ts:31 (numberLine)             |     – |     0 | medium   |
| D28 | A large number-line domain can freeze the canvas and page                                                                    | site/src/explainers/kit/draw.ts:40 (numberLine)             |     – |     0 | low      |
| D29 | Dashed traces lose their dash cadence on sloped series                                                                       | site/src/explainers/kit/draw.ts:173 (trace)                 |     – |     0 | low      |
| D30 | ticksFor can return more ticks than its stated maximum                                                                       | site/src/explainers/kit/draw.ts:33 (ticksFor)               |     – |     0 | low      |
| D31 | After a debugger seek, the ledger combines cached poses with weights from a different frame                                  | site/src/explainers/kit/Ledger.tsx:71 (Ledger)              |     – |     0 | low      |
| D32 | Large negative overshoots clip the State explainer's numeric readout.                                                        | site/src/explainers/kit/draw.ts:127 (numberLine)            |     – |     0 | medium   |
| D33 | Number-line ticks are drawn at different positions than the values they represent.                                           | site/src/explainers/kit/draw.ts:85 (numberLine)             |     – |     0 | low      |
| D34 | Number-line tick generation produces more ticks than the requested maximum                                                   | site/src/explainers/kit/draw.ts:34 (ticksFor)               |     – |     0 | low      |
| D35 | Dashed traces show false gaps at sharp turns within a dash                                                                   | site/src/explainers/kit/draw.ts:224 (trace)                 |     – |     0 | low      |
| D36 | Lamp halos are drawn smaller on high-density displays                                                                        | site/src/explainers/kit/draw.ts:276 (lamp)                  |     – |     0 | low      |
| D37 | The number-line axis collapses or reverses when the viewport is narrow                                                       | site/src/explainers/kit/draw.ts:66 (numberLine)             |     – |     0 | low      |
| D38 | The number line clips row names at narrow widths                                                                             | site/src/explainers/kit/draw.ts:112 (numberLine)            |     – |     0 | low      |
| D39 | A number line with one integer value draws no tick or marker                                                                 | site/src/explainers/kit/draw.ts:69 (numberLine)             |     – |     0 | low      |
| D40 | Switching a voice from the keyboard drops focus from its checkbox                                                            | site/src/explainers/kit/ledger-rows.ts:26 (rows)            |     – |     0 | medium   |
| D41 | The explainer kit uses an independent demo clock.                                                                            | site/src/explainers/kit/scene.ts:3 (FRAME)                  |     – |     0 | medium   |
| D42 | Scene options accept a listing choice the kit always overrides                                                               | site/src/explainers/kit/scene.ts:37 (Scene.options)         |     – |     0 | low      |
| D43 | Explainers can remount with stale preferences after another tab changes them                                                 | site/src/explainers/kit/prefs.ts:8 (readPref)               |     – |     0 | medium   |
| D44 | Unsubscribing one preference registration can silence another with the same callback                                         | site/src/explainers/kit/prefs.ts:35 (onPrefs)               |     – |     0 | low      |
| D45 | A same-tab iframe clearing sessionStorage discards an in-memory preference                                                   | site/src/explainers/kit/prefs.ts:31 (onPrefs)               |     – |     0 | low      |
| D46 | The scene recorder is documented as probe-driven but also runs on hidden frames                                              | site/src/explainers/kit/scene.ts:47 (Scene.record)          |     – |     0 | low      |
| D47 | The attachment hook promises setup on mixes that skip it                                                                     | site/src/explainers/kit/scene.ts:55 (Scene.attach)          |     – |     0 | low      |
| D48 | Two frame store subscriptions using the same callback share one lifetime, so ending one ends the other                       | site/src/explainers/kit/frameStore.ts:27 (createFrameStore) |     1 |     5 | low      |
| D49 | A narrow number line can display no scale labels for an ordinary interval                                                    | site/src/explainers/kit/draw.ts:39 (ticksFor)               |     1 |     1 | low      |
| D50 | Grouped ledger rows show the switch color for every voice instead of each voice's own                                        | site/src/explainers/kit/ledger-rows.ts:31 (rows)            |     1 |     3 | low      |
| D51 | Adding Shift to a held Space shortcut lets key repeats scroll the page                                                       | site/src/explainers/kit/space.ts:40 (onKey)                 |     1 |     3 | low      |
| D52 | Space pressed while focus is in a horizontally overflowing region toggles demo playback instead of being left to that region | site/src/explainers/kit/space.ts:31 (ownsSpace)             |     2 |     1 | medium   |
| D53 | A scene voice can have one name in the ledger and a conflicting name in the engine                                           | site/src/explainers/kit/scene.ts:10 (VoiceDef)              |     2 |     1 | low      |
| D54 | The Hide the Tab sweep trace stops before the tab returns                                                                    | site/src/explainers/kit/draw.ts:236 (trace)                 |     3 |     2 | low      |
| D55 | A debugger speed change can spend the settle mix's idle time in one frame                                                    | site/src/explainers/kit/settle.ts:122 (useSettle)           |     3 |     1 | medium   |
| D56 | A queued storage event can erase a newer in-memory preference                                                                | site/src/explainers/kit/prefs.ts:19 (listenForStorage)      |     3 |     3 | low      |
| D57 | An unread trace can draw a solid jump inside a second unread window                                                          | site/src/explainers/kit/draw.ts:236 (trace)                 |     4 |     1 | low      |
