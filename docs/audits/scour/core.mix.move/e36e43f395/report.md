# core.mix.move: saturation

Repeated blind reviews of the area `core.mix.move` (3 files, 961 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.34, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.20. `skulkr scour report core.mix.move` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        8 |   8 |        8 |   8 |   0 |          – |      – |        – | $0.40 |    $0.05 |     2.7 |
|   2 | codex  |        6 |   3 |       11 |   8 |   3 |       16.3 |    5.3 |    32.7% | $0.34 |    $0.07 |     2.4 |
|   3 | codex  |        9 |   5 |       16 |   9 |   7 |       19.9 |    3.9 |    22.0% | $0.34 |    $0.07 |     2.3 |
|   4 | codex  |        6 |   6 |       22 |  15 |   7 |       34.1 |   12.1 |    39.5% | $0.80 |    $0.09 |     5.1 |
|   5 | codex  |        4 |   3 |       25 |  17 |   8 |       39.5 |   14.5 |    41.7% | $0.70 |    $0.10 |     3.8 |
|   6 | codex  |        6 |   3 |       28 |  19 |   7 |       49.5 |   21.5 |    42.5% | $0.75 |    $0.12 |     3.6 |
|   7 | codex  |        5 |   1 |       29 |  19 |   7 |       51.1 |   22.1 |    39.4% | $0.55 |    $0.13 |     2.9 |
|   8 | codex  |        7 |   2 |       31 |  21 |   5 |       69.6 |   38.6 |    39.3% | $0.73 |    $0.15 |     3.9 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |         8 |       31 |        8.0 |   38.6 |    39.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                   | where                                                                                                                                   | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|------:|------:|----------|
| D1  | An owner seek starts a pending child at the exact edge while running backward                            | src/engine/mix/hosts.ts:260 (handleHost)                                                                                                |     1 |     2 | medium   |
| D2  | Moving a subject into a spare plot slot can leave it out of the spatial grid                             | src/engine/mix/plot.ts:86 (put)                                                                                                         |     1 |     1 | medium   |
| D3  | Lanes miss history enabled through a shared transport                                                    | src/engine/mix/hosts.ts:119 (laneHost)                                                                                                  |     1 |     1 | medium   |
| D4  | A later scheduled fade can replace the natural end of a voice frozen only before its start               | src/engine/mix/move.ts:228 (visitOne)                                                                                                   |     1 |     2 | medium   |
| D5  | A numeric fade scheduled before a pending voice's start misses its requested time                        | src/engine/mix/move.ts:223 (visitOne)                                                                                                   |     1 |     2 | medium   |
| D6  | A rate reversal can hide a one-shot's earlier natural end                                                | src/engine/mix/move.ts:239 (visitOne)                                                                                                   |     1 |     4 | medium   |
| D7  | A nested probe can give a sharing patch's newly kept state to the wrong subject                          | src/engine/mix/hosts.ts:206 (stateful)                                                                                                  |     1 |     1 | medium   |
| D8  | A handle seek can report an exact rebuild under an input-weighted owner                                  | src/engine/mix/hosts.ts:191 (seekDoubt)                                                                                                 |     1 |     1 | medium   |
| D9  | A subject placed after plot inherits coordinates from the unused tail of the array                       | src/engine/mix/plot.ts:47 (place)                                                                                                       |     2 |     2 | medium   |
| D10 | A sync drops late announcements before bookers can take them                                             | src/engine/mix/move.ts:66 (moveTo)                                                                                                      |     2 |     5 | medium   |
| D11 | An owner's weightOf reads a new subject and returns the current weight instead of the last probed weight | src/engine/mix/hosts.ts:272 (handleHost.weightOf)                                                                                       |     2 |     2 | medium   |
| D12 | A late sync starts an anchored fade after the voice has already ended.                                   | src/engine/mix/move.ts:225 (visitOne)                                                                                                   |     3 |     1 | medium   |
| D13 | A history drop leaves a plotted subject in place after its retention window closes.                      | src/engine/mix/move.ts:546 (forget)                                                                                                     |     3 |     1 | medium   |
| D14 | Retiring a voice skips the unbooked hits from its last pass.                                             | src/engine/mix/move.ts:88 (moveTo)                                                                                                      |     3 |     3 | medium   |
| D15 | Replotting the same live objects accumulates finalizer registrations.                                    | src/engine/mix/plot.ts:42 (plot)                                                                                                        |     3 |     1 | medium   |
| D16 | Replotting can apply a finder's old membership to the wrong subject.                                     | src/engine/mix/plot.ts:43 (plot)                                                                                                        |     3 |     1 | medium   |
| D17 | Touch cannot invalidate only the undefined subject                                                       | src/engine/mix/touch.ts:12 (touch), src/engine/mix/mixer.ts:814 (Mixer.touch)                                                           |     – |     0 | low      |
| D18 | Touch misses cached deltas when a voice has just stopped sharing records                                 | src/engine/mix/touch.ts:20 (touch)                                                                                                      |     – |     0 | medium   |
| D19 | Touch leaves the old tape branch active after a seek back                                                | src/engine/mix/touch.ts:28 (touch)                                                                                                      |     – |     0 | medium   |
| D20 | Touch can refresh a declared host field without preserving the new reading                               | src/engine/mix/touch.ts:11 (touch)                                                                                                      |     – |     0 | medium   |
| D21 | Placement snapshot drops fields provided by prototype getters                                            | src/engine/mix/describe.ts:11 (copy)                                                                                                    |     – |     0 | low      |
| D22 | An extra circular field on a placement makes describe throw                                              | src/engine/mix/describe.ts:11 (copy)                                                                                                    |     – |     0 | medium   |
| D23 | Seeking backward makes a previously qualified voice appear new                                           | src/engine/mix/describe.ts:23 (laneOf)                                                                                                  |     – |     0 | medium   |
| D24 | The outline omits a span child's earliest anchor                                                         | src/engine/mix/describe.ts:44 (outlineOf)                                                                                               |     – |     0 | medium   |
| D25 | A dropped mix still accepts position mutations.                                                          | src/engine/mix/plot.ts:16 (plot), src/engine/mix/plot.ts:47 (place), src/engine/mix/plot.ts:66 (moved), src/engine/mix/plot.ts:77 (put) |     4 |     1 | medium   |
| D26 | Replotting live objects accumulates obsolete finalizer registrations.                                    | src/engine/mix/plot.ts:42 (plot)                                                                                                        |     – |     0 | medium   |
| D27 | Placing a subject after the plotted list can give it an unwritten position.                              | src/engine/mix/plot.ts:50 (place)                                                                                                       |     – |     0 | medium   |
| D28 | Replotting can apply a cached finder hit to a different subject                                          | src/engine/mix/plot.ts:42 (plot)                                                                                                        |     – |     0 | medium   |
| D29 | Putting a new subject into a cell can leave it absent from bounded lane reads                            | src/engine/mix/plot.ts:86 (put)                                                                                                         |     – |     0 | medium   |
| D30 | The initial plot clips around weights that read another mix's positions.                                 | src/engine/mix/plot.ts:61 (placesOf)                                                                                                    |     – |     0 | medium   |
| D31 | Touching one subject discards other subjects' blend readings                                             | src/engine/mix/touch.ts:11 (touch)                                                                                                      |     – |     0 | medium   |
| D32 | Moving a subject into a spare plot slot can leave it out of the spatial grid                             | src/engine/mix/plot.ts:86 (put)                                                                                                         |     – |     0 | medium   |
| D33 | A subject placed after plot inherits coordinates from the unused tail of the array                       | src/engine/mix/plot.ts:47 (place)                                                                                                       |     – |     0 | medium   |
| D34 | Replotting the same live objects accumulates finalizer registrations.                                    | src/engine/mix/plot.ts:42 (plot)                                                                                                        |     – |     0 | medium   |
| D35 | Replotting can apply a finder's old membership to the wrong subject.                                     | src/engine/mix/plot.ts:43 (plot)                                                                                                        |     – |     0 | medium   |
| D36 | A subject touch can fix a new voice's target before that voice's first probe                             | src/engine/mix/touch.ts:25 (touch)                                                                                                      |     – |     0 | medium   |
| D37 | A subject touch can rewrite the recorded host input of a subject that was not touched                    | src/engine/mix/touch.ts:13 (touch)                                                                                                      |     – |     0 | medium   |
| D38 | Moving or putting a subject leaves a blend's weights cached at the old positions                         | src/engine/mix/plot.ts:68 (moved), src/engine/mix/plot.ts:79 (put)                                                                      |     4 |     3 | medium   |
| D39 | An anchor waiting on a mark announced before the clock starts misses its first sync                      | src/engine/mix/move.ts:63 (moveTo)                                                                                                      |     4 |     4 | medium   |
| D40 | Dropping the last subject leaves its voice fading at rest forever                                        | src/engine/mix/move.ts:315 (visitOne)                                                                                                   |     4 |     1 | medium   |
| D41 | A blend ignores a ball moved between probes, even for subjects inside both bounds                        | src/engine/mix/hosts.ts:124 (laneHost.signal)                                                                                           |     4 |     1 | medium   |
| D42 | Booking on a dropped mix creates a booker that can never run                                             | src/engine/mix/hosts.ts:43 (book)                                                                                                       |     4 |     1 | low      |
| D43 | Seeking a reversing span exactly to a child's end skips that child's end event                           | src/engine/mix/move.ts:76 (moveTo), src/engine/mix/move.ts:177 (ahead)                                                                  |     5 |     1 | medium   |
| D44 | History records a reversing span's temporary forward rate as its actual rate                             | src/engine/mix/move.ts:165 (ahead), src/engine/mix/move.ts:194 (ahead)                                                                  |     5 |     1 | medium   |
| D45 | A finder subject registered on a paused mix stays invisible across syncs                                 | src/engine/mix/plot.ts:49 (place)                                                                                                       |     5 |     1 | medium   |
| D46 | A child loses the incoming half of its rate ramp when its owner rewinds                                  | src/engine/mix/move.ts:468 (turn)                                                                                                       |     6 |     1 | medium   |
| D47 | Position updates refill lanes but keep a stale spatial bound                                             | src/engine/mix/plot.ts:68 (moved)                                                                                                       |     6 |     1 | medium   |
| D48 | Registering a booker can leave a ticker asleep past its first booking                                    | src/engine/mix/hosts.ts:74 (book)                                                                                                       |     6 |     1 | medium   |
| D49 | Normalizing a reversing clock drops a hit that was just crossed                                          | src/engine/mix/move.ts:474 (turn)                                                                                                       |     7 |     1 | medium   |
| D50 | A scheduled instant fade can move an arc's end past its natural end                                      | src/engine/mix/move.ts:262 (visitOne)                                                                                                   |     8 |     1 | medium   |
| D51 | Announcements pile up with no limit while the mix clock is paused                                        | src/engine/mix/move.ts:66 (moveTo)                                                                                                      |     8 |     1 | medium   |
