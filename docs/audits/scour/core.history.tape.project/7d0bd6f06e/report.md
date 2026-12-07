# core.history.tape.project: saturation

Repeated blind reviews of the area `core.history.tape.project` (5 files, 859 lines) at the frozen commit
`7d0bd6f06e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.13. `skulkr scour report core.history.tape.project` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.48 |    $0.04 |     3.6 |
|   2 | codex  |        7 |   4 |       15 |  12 |   3 |       27.0 |   12.0 |    44.4% | $0.57 |    $0.07 |     6.9 |
|   3 | codex  |       10 |   5 |       20 |  14 |   4 |       36.3 |   16.3 |    38.9% | $0.50 |    $0.08 |     3.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       20 |       36.3 |   16.3 |    38.9% |       – |
| all sources | Chao2     |         3 |       20 |        3.0 |   16.3 |    38.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                        | where                                                 | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------|-------------------------------------------------------|------:|------:|----------|
| D1  | Projecting a subject fade during sleep changes the live fade's start                          | src/engine/history/tape/ahead.ts:199 (copyAhead)      |     1 |     1 | medium   |
| D2  | A read ahead loses a pending forward seek on a reversed owner                                 | src/engine/history/tape/ahead.ts:233 (copyVoices)     |     – |     0 | medium   |
| D3  | The final projection replay keeps live mixes reachable after teardown                         | src/engine/history/tape/ahead.ts:69 (playAhead)       |     – |     0 | low      |
| D4  | A projection before the first sync skips every known start and mark.                          | src/engine/history/tape/ahead.ts:125 (nextEvent)      |     – |     0 | medium   |
| D5  | Read ahead folds separately recorded paused frames into one stop.                             | src/engine/history/tape/ahead.ts:148 (playTo)         |     3 |     1 | medium   |
| D6  | Projecting beyond a paused clock prematurely starts host-pinned cues.                         | src/engine/history/tape/ahead.ts:150 (playTo)         |     – |     0 | medium   |
| D7  | A replayed rate change can hide a host-pinned start from the event scan.                      | src/engine/history/tape/ahead.ts:54 (playAhead)       |     – |     0 | medium   |
| D8  | An ahead copy loses anchor targets that finished before the copy was made.                    | src/engine/history/tape/ahead.ts:192 (copyAhead)      |     1 |     2 | medium   |
| D9  | Read ahead applies a rest fade recorded after a probe at the earlier probe time.              | src/engine/history/tape/ahead.ts:62 (playAhead)       |     – |     0 | medium   |
| D10 | A nested projection clears the outer projection's read context                                | src/engine/history/tape/project.ts:118 (projectAll)   |     – |     0 | medium   |
| D11 | History-free backward projections accept voices driven by live inputs                         | src/engine/history/tape/standing.ts:14 (unfit)        |     1 |     2 | medium   |
| D12 | History-free projections across a transport drop silently omit the dropped mix                | src/engine/history/tape/standing.ts:44 (stands)       |     – |     0 | medium   |
| D13 | A historical projection can apply a subject fade before it was requested                      | src/engine/history/tape/project.ts:194 (copyBack)     |     1 |     3 | medium   |
| D14 | Assessment marks channels held when the uncertain patch never wrote them in the sampled frame | src/engine/history/tape/project.ts:287 (doubts)       |     1 |     1 | medium   |
| D15 | A recorded getter-only host field makes historical projection throw                           | src/engine/history/tape/project.ts:175 (copyBack)     |     – |     0 | medium   |
| D16 | Projecting to positive infinity can hang a fixed-step patch                                   | src/engine/history/tape/project.ts:34 (projectAll)    |     – |     0 | low      |
| D17 | A warm-up callback that throws leaves its subject marked as fully warmed                      | src/engine/history/tape/project.ts:146 (projectAll)   |     – |     0 | medium   |
| D18 | A capped fixed-step replay reports exact after skipping steps                                 | src/engine/history/tape/project.ts:313 (doubtOf)      |     3 |     1 | medium   |
| D19 | A patch that reads host fields can pass the no-history exactness check.                       | src/engine/history/tape/standing.ts:16 (unfit)        |     3 |     1 | medium   |
| D20 | A voice cued after a frame was read appears in that frame's historical pose.                  | src/engine/history/tape/project.ts:179 (copyBack)     |     – |     0 | medium   |
| D21 | Input recorded in later paused frames replaces the input used for an earlier frame.           | src/engine/history/tape/project.ts:246 (recall)       |     1 |     2 | medium   |
| D22 | Reading across a known event retains every object subject queried.                            | src/engine/history/tape/project.ts:146 (projectAll)   |     – |     0 | low      |
| D23 | Projection accepts a time before the first recorded frame as historical.                      | src/engine/history/tape/project.ts:51 (projectAll)    |     – |     0 | medium   |
| D24 | A voice faded out after a frame's probe is omitted from that frame's historical projection.   | src/engine/history/tape/project.ts:179 (copyBack)     |     – |     0 | medium   |
| D25 | A numbered frame can restore state from a later frame at the same mix time.                   | src/engine/history/tape/project.ts:238 (recall)       |     – |     0 | medium   |
| D26 | Historical replay applies the current reduced-motion setting to earlier fades.                | src/engine/history/tape/project.ts:208 (copyBack)     |     1 |     1 | medium   |
| D27 | Retiming a sleeping subject's fade during projection mutates the live fade.                   | src/engine/history/tape/project.ts:93 (projectAll)    |     – |     0 | medium   |
| D28 | A historical projection restores a mix that had already been dropped when the frame was read. | src/engine/history/tape/project.ts:72 (projectAll)    |     1 |     1 | medium   |
| D29 | A nested projection of the same tape can spin forever.                                        | src/engine/history/tape/ahead.ts:41 (playAhead)       |     1 |     3 | high     |
| D30 | Read-ahead stages lose a role's switch state when they hand off the chain head.               | src/engine/history/tape/copy.ts:194 (handOn)          |     1 |     1 | medium   |
| D31 | A numbered frame returns a different result after the next sync makes it historical.          | src/engine/history/tape/project.ts:46 (projectAll)    |     1 |     1 | medium   |
| D32 | A carried delayed record retains its old step origin when its start moves earlier.            | src/engine/history/tape/copy.ts:229 (carry)           |     2 |     1 | medium   |
| D33 | A voice contributes doubt to a channel even when the channel's band gates it out.             | src/engine/history/tape/doubt.ts:27 (doubts)          |     2 |     1 | low      |
| D34 | Projecting a sleeping cue's wake writes to the live voice's initial controls.                 | src/engine/history/tape/copy.ts:46 (copyAhead)        |     2 |     1 | medium   |
| D35 | A backward projection uses the reduced-motion result from the last sync.                      | src/engine/history/tape/project.ts:101 (projectAll)   |     2 |     2 | medium   |
| D36 | A projection's weight followers ignore the mix's last wake time.                              | src/engine/history/tape/project.ts:164 (projectAll)   |     3 |     1 | medium   |
| D37 | Read-ahead stages lose the live pose history used by from-current cues.                       | src/engine/history/tape/copy.ts:87 (mirror)           |     3 |     1 | medium   |
| D38 | A no-history projection accepts a patch whose output depends on the previous probe.           | src/engine/history/tape/standing.ts:64 (copyStanding) |     – |     0 | medium   |
