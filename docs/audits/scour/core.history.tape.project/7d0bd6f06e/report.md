# core.history.tape.project: saturation

Repeated blind reviews of the area `core.history.tape.project` (4 files, 859 lines) at the frozen commit
`7d0bd6f06e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.44, or 40 occasions have run.
Stopped: D68 has been found 5 times, so it goes to a spot fix first. The next defect should cost about $0.25. `skulkr ledger report core.history.tape.project` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |   3 |        9 |   9 |   0 |          – |      – |        – | $0.48 |    $0.05 |     3.6 |
|   2 | codex  |        7 |   4 |       13 |  11 |   2 |       28.1 |   15.1 |    53.8% | $0.57 |    $0.08 |     6.9 |
|   3 | codex  |       10 |   2 |       18 |  14 |   3 |       39.8 |   21.8 |    50.1% | $0.50 |    $0.09 |     3.3 |
|   4 | codex  |       10 |   7 |       25 |  21 |   3 |       80.1 |   55.1 |    63.9% | $0.68 |    $0.09 |     5.1 |
|   5 | codex  |       12 |   7 |       32 |  27 |   4 |      104.9 |   72.9 |    66.2% | $0.84 |    $0.10 |     4.9 |
|   6 | codex  |        5 |   2 |       34 |  29 |   4 |      121.6 |   87.6 |    68.7% | $0.73 |    $0.11 |     4.0 |
|   7 | codex  |        8 |   5 |       39 |  33 |   5 |      132.3 |   93.3 |    68.3% | $1.01 |    $0.12 |     5.9 |
|   8 | codex  |        5 |   4 |       43 |  37 |   5 |      162.8 |  119.8 |    71.2% | $0.43 |    $0.12 |     2.5 |
|   9 | codex  |        4 |   1 |       44 |  35 |   8 |      112.1 |   68.1 |    61.3% | $0.40 |    $0.13 |     2.4 |
|  10 | codex  |        6 |   3 |       47 |  38 |   5 |      177.0 |  130.0 |    61.5% | $0.49 |    $0.13 |     3.4 |
|  11 | codex  |        4 |   1 |       48 |  38 |   6 |      157.4 |  109.4 |    57.6% | $0.39 |    $0.14 |     2.2 |
|  12 | codex  |        4 |   1 |       49 |  37 |   8 |      127.4 |   78.4 |    52.4% | $0.38 |    $0.14 |     2.2 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |       10 |       12.1 |    2.1 |    13.2% |       – |
| all sources | Chao2     |        12 |       49 |       12.0 |   78.4 |    52.4% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                      | where                                                         | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------|------:|------:|----------|
| D1  | Projecting a subject fade during sleep changes the live fade's start                                                        | src/engine/history/tape/ahead.ts:199 (copyAhead)              |     1 |     1 | medium   |
| D2  | A read ahead loses a pending forward seek on a reversed owner                                                               | src/engine/history/tape/ahead.ts:233 (copyVoices)             |     – |     0 | medium   |
| D3  | The final projection replay keeps live mixes reachable after teardown                                                       | src/engine/history/tape/ahead.ts:69 (playAhead)               |     – |     0 | low      |
| D4  | A projection before the first sync skips every known start and mark.                                                        | src/engine/history/tape/ahead.ts:125 (nextEvent)              |     – |     0 | medium   |
| D5  | Read ahead folds separately recorded paused frames into one stop.                                                           | src/engine/history/tape/ahead.ts:148 (playTo)                 |     3 |     1 | medium   |
| D6  | Projecting beyond a paused clock prematurely starts host-pinned cues.                                                       | src/engine/history/tape/ahead.ts:150 (playTo)                 |     – |     0 | medium   |
| D7  | A replayed rate change can hide a host-pinned start from the event scan.                                                    | src/engine/history/tape/ahead.ts:54 (playAhead)               |     – |     0 | medium   |
| D8  | An ahead copy loses anchor targets that finished before the copy was made.                                                  | src/engine/history/tape/ahead.ts:192 (copyAhead)              |     1 |     5 | medium   |
| D9  | Read ahead applies a rest fade recorded after a probe at the earlier probe time.                                            | src/engine/history/tape/ahead.ts:62 (playAhead)               |     – |     0 | medium   |
| D10 | A nested projection clears the outer projection's read context                                                              | src/engine/history/tape/project.ts:118 (projectAll)           |     – |     0 | medium   |
| D11 | History-free backward projections accept voices driven by live inputs                                                       | src/engine/history/tape/standing.ts:14 (unfit)                |     1 |     2 | medium   |
| D12 | History-free projections across a transport drop silently omit the dropped mix                                              | src/engine/history/tape/standing.ts:44 (stands)               |     – |     0 | medium   |
| D13 | A historical projection can apply a subject fade before it was requested                                                    | src/engine/history/tape/project.ts:194 (copyBack)             |     1 |     1 | medium   |
| D14 | Assessment marks channels held when the uncertain patch never wrote them in the sampled frame                               | src/engine/history/tape/project.ts:287 (doubts)               |     1 |     1 | medium   |
| D15 | A recorded getter-only host field makes historical projection throw                                                         | src/engine/history/tape/project.ts:175 (copyBack)             |     – |     0 | medium   |
| D16 | Projecting to positive infinity can hang a fixed-step patch                                                                 | src/engine/history/tape/project.ts:34 (projectAll)            |     – |     0 | low      |
| D17 | A warm-up callback that throws leaves its subject marked as fully warmed                                                    | src/engine/history/tape/project.ts:146 (projectAll)           |     – |     0 | medium   |
| D18 | A capped fixed-step replay reports exact after skipping steps                                                               | src/engine/history/tape/project.ts:313 (doubtOf)              |     3 |     1 | medium   |
| D19 | A patch that reads host fields can pass the no-history exactness check.                                                     | src/engine/history/tape/standing.ts:16 (unfit)                |     3 |     1 | medium   |
| D20 | A voice cued after a frame was read appears in that frame's historical pose.                                                | src/engine/history/tape/project.ts:179 (copyBack)             |     – |     0 | medium   |
| D21 | Input recorded in later paused frames replaces the input used for an earlier frame.                                         | src/engine/history/tape/project.ts:246 (recall)               |     1 |     2 | medium   |
| D22 | Reading across a known event retains every object subject queried.                                                          | src/engine/history/tape/project.ts:146 (projectAll)           |     – |     0 | low      |
| D23 | Projection accepts a time before the first recorded frame as historical.                                                    | src/engine/history/tape/project.ts:51 (projectAll)            |     – |     0 | medium   |
| D24 | A voice faded out after a frame's probe is omitted from that frame's historical projection.                                 | src/engine/history/tape/project.ts:179 (copyBack)             |     – |     0 | medium   |
| D25 | A numbered frame can restore state from a later frame at the same mix time.                                                 | src/engine/history/tape/project.ts:238 (recall)               |     4 |     1 | medium   |
| D26 | Historical replay applies the current reduced-motion setting to earlier fades.                                              | src/engine/history/tape/project.ts:208 (copyBack)             |     1 |     1 | medium   |
| D27 | Retiming a sleeping subject's fade during projection mutates the live fade.                                                 | src/engine/history/tape/project.ts:93 (projectAll)            |     – |     0 | medium   |
| D28 | A historical projection restores a mix that had already been dropped when the frame was read.                               | src/engine/history/tape/project.ts:72 (projectAll)            |     1 |     1 | medium   |
| D29 | A nested projection of the same tape can spin forever.                                                                      | src/engine/history/tape/ahead.ts:41 (playAhead)               |     1 |     3 | high     |
| D30 | Read-ahead stages lose a role's switch state when they hand off the chain head.                                             | src/engine/history/tape/copy.ts:194 (handOn)                  |     1 |     1 | medium   |
| D31 | A numbered frame returns a different result after the next sync makes it historical.                                        | src/engine/history/tape/project.ts:46 (projectAll)            |     1 |     1 | medium   |
| D32 | A carried delayed record retains its old step origin when its start moves earlier.                                          | src/engine/history/tape/copy.ts:229 (carry)                   |     2 |     1 | medium   |
| D33 | A voice contributes doubt to a channel even when the channel's band gates it out.                                           | src/engine/history/tape/doubt.ts:27 (doubts)                  |     2 |     1 | low      |
| D34 | Projecting a sleeping cue's wake writes to the live voice's initial controls.                                               | src/engine/history/tape/copy.ts:46 (copyAhead)                |     2 |     1 | medium   |
| D35 | A backward projection uses the reduced-motion result from the last sync.                                                    | src/engine/history/tape/project.ts:101 (projectAll)           |     2 |     2 | medium   |
| D36 | A projection's weight followers ignore the mix's last wake time.                                                            | src/engine/history/tape/project.ts:164 (projectAll)           |     3 |     1 | medium   |
| D37 | Read-ahead stages lose the live pose history used by from-current cues.                                                     | src/engine/history/tape/copy.ts:87 (mirror)                   |     3 |     1 | medium   |
| D38 | A no-history projection accepts a patch whose output depends on the previous probe.                                         | src/engine/history/tape/standing.ts:64 (copyStanding)         |     – |     0 | medium   |
| D39 | Assessment reads unroled channel bands at the wrong index                                                                   | src/engine/history/tape/doubt.ts:37 (doubts)                  |     4 |     1 | medium   |
| D40 | Fixed-step intervals report exact even when a step reads the frame's weight                                                 | src/engine/history/tape/doubt.ts:70 (doubtOf)                 |     4 |     1 | medium   |
| D41 | A dropped mix's announcement still adds a read-ahead sample                                                                 | src/engine/history/tape/ahead.ts:131 (nextEvent)              |     4 |     1 | medium   |
| D42 | Read ahead loses the last sample time of a voice that has no patch step                                                     | src/engine/history/tape/copy.ts:232 (carry)                   |     4 |     1 | medium   |
| D43 | A frame whose only tape calls came late skips its resting sample from before those calls                                    | src/engine/history/tape/ahead.ts:49 (playAhead)               |     4 |     1 | medium   |
| D44 | Assessment omits a channel named __proto__                                                                                  | src/engine/history/tape/doubt.ts:11 (doubts)                  |     4 |     2 | low      |
| D45 | Assessment includes a role member whose value on the last channel lost                                                      | src/engine/history/tape/doubt.ts:37 (doubts)                  |     4 |     2 | low      |
| D46 | Reading a saved frame restores a stateful patch from its state after the probe, not before it                               | src/engine/history/tape/project.ts:274 (recall)               |     5 |     1 | medium   |
| D47 | Read ahead skips known events when a patch keeps its state in its sampler                                                   | src/engine/history/tape/ahead.ts:88 (carries)                 |     5 |     1 | medium   |
| D48 | Assessment rates an input on an owner as held even though its recorded value was replayed                                   | src/engine/history/tape/doubt.ts:63 (doubtOf)                 |     5 |     1 | medium   |
| D49 | Fixed-step history reconstruction uses the destination frame's host fields for every step in the gap                        | src/engine/history/tape/project.ts:211 (copyBack)             |     5 |     1 | medium   |
| D50 | A taped cue cannot resolve an earlier announced mark that live history still keeps                                          | src/engine/history/tape/project.ts:87 (projectAll)            |     5 |     1 | medium   |
| D51 | A taped pause in historical projection starts a voice whose pinned host time is still in the future                         | src/engine/history/tape/project.ts:49 (projectAll)            |     5 |     1 | medium   |
| D52 | A nested projection on another transport consumes the outer replay's frame flags                                            | src/engine/history/tape/ahead.ts:39 (playAhead)               |     5 |     1 | medium   |
| D53 | Projecting the current time reruns a sampler that already produced the frame                                                | src/engine/history/tape/copy.ts:237 (carry)                   |     6 |     2 | medium   |
| D54 | Assessment marks a saved historical delta held for host fields it never reads                                               | src/engine/history/tape/doubt.ts:110 (doubtOf)                |     6 |     1 | low      |
| D55 | Read ahead records a frame ID instead of a time as the last sample time of an owner weight                                  | src/engine/history/tape/copy.ts:239 (carry)                   |     7 |     1 | medium   |
| D56 | Assess reports a projected resting fade as exact even though an intervening read could end it                               | src/engine/history/tape/doubt.ts:91 (doubtOf)                 |     7 |     1 | medium   |
| D57 | A historyless read back drops a subject fade that has finished since the frame                                              | src/engine/history/tape/standing.ts:59 (copyStanding)         |     7 |     1 | medium   |
| D58 | Read ahead reuses the first recorded stagger after several drops instead of each drop's own                                 | src/engine/history/tape/copy.ts:159 (Link.delay)              |     7 |     1 | medium   |
| D59 | Read-ahead stops leave stale the pose that a later from-current voice starts from                                           | src/engine/history/tape/project.ts:193 (projectAll)           |     7 |     1 | medium   |
| D60 | A voice contributes doubt to a channel even when the channel's band gates it out.                                           | src/engine/history/tape/doubt.ts:27 (doubts)                  |     – |     0 | low      |
| D61 | Assessment reads unroled channel bands at the wrong index                                                                   | src/engine/history/tape/doubt.ts:37 (doubts)                  |     – |     0 | medium   |
| D62 | Fixed-step intervals report exact even when a step reads the frame's weight                                                 | src/engine/history/tape/doubt.ts:70 (doubtOf)                 |     – |     0 | medium   |
| D63 | Assessment omits a channel named __proto__                                                                                  | src/engine/history/tape/doubt.ts:11 (doubts)                  |     – |     0 | low      |
| D64 | Assessment includes a role member whose value on the last channel lost                                                      | src/engine/history/tape/doubt.ts:37 (doubts)                  |     8 |     1 | low      |
| D65 | Assessment rates an input on an owner as held even though its recorded value was replayed                                   | src/engine/history/tape/doubt.ts:63 (doubtOf)                 |     – |     0 | medium   |
| D66 | Assessment marks a saved historical delta held for host fields it never reads                                               | src/engine/history/tape/doubt.ts:110 (doubtOf)                |     – |     0 | low      |
| D67 | Assess reports a projected resting fade as exact even though an intervening read could end it                               | src/engine/history/tape/doubt.ts:91 (doubtOf)                 |     – |     0 | medium   |
| D68 | Repeated projections between syncs retain an unbounded list of weak references                                              | src/engine/history/tape/outstanding.ts:26 (outstand)          |     8 |     5 | medium   |
| D69 | Dropping a subject changes existing projections of mixes that use its spatial weight                                        | src/engine/history/tape/project.ts:241 (settle)               |     8 |     4 | medium   |
| D70 | Drop settlement can replace a successful projection probe with an error from a second read                                  | src/engine/history/tape/project.ts:253 (settle)               |     8 |     1 | low      |
| D71 | A history-free read back silently uses a moved spatial ball                                                                 | src/engine/history/tape/standing.ts:19 (unfit)                |     8 |     3 | medium   |
| D72 | Historical assessment misses changes in aliasing between host fields                                                        | src/engine/history/tape/doubt.ts:28 (assessHostChanges)       |     9 |     2 | medium   |
| D73 | A subject drop can hang when a projection callback makes another projection while outstanding projections are being settled | src/engine/history/tape/outstanding.ts:42 (settleOutstanding) |    10 |     2 | medium   |
| D74 | A numbered projection can sample an earlier frame on a later grid                                                           | src/engine/history/tape/project.ts:120 (projectAll)           |    10 |     2 | medium   |
| D75 | A numbered projection can pick up a scoped host touch made after the frame it reads                                         | src/engine/history/tape/project.ts:344 (copyBack)             |    10 |     1 | medium   |
| D76 | Read-ahead assessment marks subjects that already rested as uncertain                                                       | src/engine/history/tape/doubt.ts:71 (doubts)                  |    11 |     1 | low      |
| D77 | A paged projection uses a surviving grid setting for frames recorded under a discarded one                                  | src/engine/history/tape/project.ts:155 (projectAll)           |    12 |     1 | medium   |
| D78 | Repeated unsubscription removes another registration of the same seek listener                                              | src/engine/history/tape/onseek.ts:11 (listen)                 |     – |     0 | low      |
| D79 | A rate write inside Mix.call bypasses the normal reverse-playback path.                                                     | src/engine/history/tape/onseek.ts:58 (call)                   |     – |     0 | medium   |
| D80 | A mix created by a transport seek listener receives a seek it never took.                                                   | src/engine/history/tape/onseek.ts:29 (told)                   |     – |     0 | low      |
