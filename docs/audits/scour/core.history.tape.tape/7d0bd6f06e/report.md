# core.history.tape.tape: saturation

Repeated blind reviews of the area `core.history.tape.tape` (2 files, 403 lines) at the frozen commit
`7d0bd6f06e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Stopped: the next pass is expected to find fewer than 1 new defect (0.73). The next defect should cost about $0.33. `skulkr scour report core.history.tape.tape` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.26 |    $0.04 |     2.3 |
|   2 | codex  |        5 |   0 |        9 |   6 |   3 |       12.0 |    3.0 |    25.0% | $0.22 |    $0.05 |     1.8 |
|   3 | codex  |        7 |   2 |       11 |   6 |   4 |       14.0 |    3.0 |    21.2% | $0.26 |    $0.07 |     2.5 |
|   4 | codex  |        6 |   5 |       16 |  11 |   4 |       27.3 |   11.3 |    40.2% | $0.45 |    $0.07 |     2.5 |
|   5 | codex  |        5 |   1 |       17 |   9 |   7 |       21.6 |    4.6 |    24.9% | $0.51 |    $0.10 |     2.6 |
|   6 | codex  |        7 |   2 |       19 |   9 |   6 |       24.6 |    5.6 |    21.5% | $0.35 |    $0.11 |     2.2 |
|   7 | codex  |        3 |   3 |       22 |  12 |   6 |       32.3 |   10.3 |    28.6% | $0.26 |    $0.11 |     1.6 |
|   8 | codex  |        5 |   4 |       26 |  15 |   7 |       40.1 |   14.1 |    32.3% | $0.28 |    $0.10 |     1.9 |
|   9 | codex  |        4 |   0 |       26 |  12 |   9 |       33.1 |    7.1 |    22.5% | $0.25 |    $0.11 |     1.4 |
|  10 | codex  |        3 |   1 |       27 |  13 |   8 |       36.5 |    9.5 |    23.8% | $0.23 |    $0.11 |     1.3 |
|  11 | codex  |        3 |   0 |       27 |  11 |   9 |       33.1 |    6.1 |    18.5% | $0.25 |    $0.12 |     1.4 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         5 |        8 |        8.5 |    0.5 |     6.3% |       – |
| all sources | Chao2     |        11 |       27 |       11.0 |    6.1 |    18.5% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                   | where                                              | first | codex | severity |
|-----|------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------|------:|------:|----------|
| D1  | A custom call named `jump` replays as a clock jump                                                                                       | src/engine/history/tape/tape.ts:108 (record)       |     – |     0 | medium   |
| D2  | Repeated unsubscription removes another registration of the same seek listener                                                           | src/engine/history/tape/onseek.ts:11 (listen)      |     2 |     1 | low      |
| D3  | Replaying a frame on an empty transport leaves its public clock behind                                                                   | src/engine/history/tape/tape.ts:155 (begin)        |     – |     0 | medium   |
| D4  | Recorded calls in distinct frames can share a stamp                                                                                      | src/engine/history/tape/tape.ts:108 (record)       |     – |     0 | medium   |
| D5  | A rate write inside Mix.call bypasses the normal reverse-playback path.                                                                  | src/engine/history/tape/onseek.ts:58 (call)        |     – |     0 | medium   |
| D6  | Replay loses the held clock step from a recorded rebase.                                                                                 | src/engine/history/tape/tape.ts:224 (replay)       |     – |     0 | medium   |
| D7  | A driver call can recursively replay itself by syncing its mix.                                                                          | src/engine/history/tape/tape.ts:239 (replay)       |     – |     0 | medium   |
| D8  | A mix created by a transport seek listener receives a seek it never took.                                                                | src/engine/history/tape/onseek.ts:29 (told)        |     2 |     1 | low      |
| D9  | A recorded callback that syncs its mix replays from the end of the callback                                                              | src/engine/history/tape/onseek.ts:70 (call)        |     1 |     2 | medium   |
| D10 | A rate write inside a recorded callback becomes a different clock operation on replay                                                    | src/engine/history/tape/onseek.ts:95 (recordCall)  |     1 |     1 | medium   |
| D11 | A callback that cues a sleeping mix starts its replayed voice too early                                                                  | src/engine/history/tape/onseek.ts:95 (recordCall)  |     1 |     3 | medium   |
| D12 | A callback loses the wake time of a different sleeping mix on the same transport                                                         | src/engine/history/tape/onseek.ts:85 (recordCall)  |     1 |     2 | medium   |
| D13 | Calls in the same frame can overwrite one another's read timing                                                                          | src/engine/history/tape/tape.ts:137 (record)       |     1 |     2 | medium   |
| D14 | Live replay rewrites late cues as if they preceded the frame's first read                                                                | src/engine/history/tape/tape.ts:120 (record)       |     1 |     1 | medium   |
| D15 | Nested replay can apply a projected call to the live mix                                                                                 | src/engine/history/tape/tape.ts:286 (replay)       |     1 |     2 | medium   |
| D16 | A transport wake listener that runs inside a call loses its own tape entry.                                                              | src/engine/history/tape/onseek.ts:62 (call)        |     3 |     1 | medium   |
| D17 | Resuming read ahead after a frame's read shifts the frame's clock.                                                                       | src/engine/history/tape/tape.ts:231 (replay)       |     3 |     1 | medium   |
| D18 | Unsubscribing one of two registrations of the same seek listener moves the surviving registration to a different place in dispatch order | src/engine/history/tape/onseek.ts:17 (listen)      |     4 |     3 | low      |
| D19 | A grouped drop after a seek back uses stagger history recorded on the future that the seek discarded                                     | src/engine/history/tape/onseek.ts:67 (call)        |     4 |     3 | medium   |
| D20 | Grouped changes replay with the read phase from the end of the callback, not the phase each change was made at                           | src/engine/history/tape/tape.ts:121 (record)       |     4 |     3 | medium   |
| D21 | A rebase made inside a grouped call replays one sync later than it happened                                                              | src/engine/history/tape/onseek.ts:103 (recordCall) |     4 |     1 | medium   |
| D22 | Host timestamps on a new branch that match ones on the saved branch overwrite the saved branch's replay times                            | src/engine/history/tape/tape.ts:154 (record)       |     4 |     2 | medium   |
| D23 | Forking the tape deletes stagger answers that the saved branch still needs, so replaying the saved branch loses them                     | src/engine/history/tape/tape.ts:94 (forkStaggers)  |     5 |     2 | medium   |
| D24 | A relative seek made inside Mix.call replays from the seek's destination instead of its origin                                           | src/engine/history/tape/onseek.ts:69 (call)        |     6 |     1 | medium   |
| D25 | Replaying two sync frames recorded at the same host time creates an extra frame                                                          | src/engine/history/tape/tape.ts:290 (replay)       |     6 |     1 | low      |
| D26 | A voice contributes doubt to a channel even when the channel's band gates it out.                                                        | src/engine/history/tape/doubt.ts:27 (doubts)       |     – |     0 | low      |
| D27 | Assessment reads unroled channel bands at the wrong index                                                                                | src/engine/history/tape/doubt.ts:37 (doubts)       |     – |     0 | medium   |
| D28 | Fixed-step intervals report exact even when a step reads the frame's weight                                                              | src/engine/history/tape/doubt.ts:70 (doubtOf)      |     – |     0 | medium   |
| D29 | Assessment omits a channel named __proto__                                                                                               | src/engine/history/tape/doubt.ts:11 (doubts)       |     – |     0 | low      |
| D30 | Assessment includes a role member whose value on the last channel lost                                                                   | src/engine/history/tape/doubt.ts:37 (doubts)       |     – |     0 | low      |
| D31 | Assessment rates an input on an owner as held even though its recorded value was replayed                                                | src/engine/history/tape/doubt.ts:63 (doubtOf)      |     – |     0 | medium   |
| D32 | Assessment marks a saved historical delta held for host fields it never reads                                                            | src/engine/history/tape/doubt.ts:110 (doubtOf)     |     – |     0 | low      |
| D33 | Assess reports a projected resting fade as exact even though an intervening read could end it                                            | src/engine/history/tape/doubt.ts:91 (doubtOf)      |     – |     0 | medium   |
| D34 | A new branch can reuse stagger answers from a future the host left                                                                       | src/engine/history/tape/tape.ts:146 (forkStaggers) |     7 |     4 | medium   |
| D35 | Projecting into a saved branch ignores its stagger answers                                                                               | src/engine/history/tape/tape.ts:397 (replay)       |     7 |     3 | medium   |
| D36 | A seek listener still runs after another listener unsubscribes it during the same dispatch                                               | src/engine/history/tape/onseek.ts:43 (tell)        |     7 |     2 | medium   |
| D37 | A failed forward seek can consume a saved branch's stagger journal                                                                       | src/engine/history/tape/tape.ts:397 (replay)       |     8 |     2 | medium   |
| D38 | A replayed frame can place an anchor before a sibling mix updates its pinned start                                                       | src/engine/history/tape/tape.ts:331 (begin)        |     8 |     2 | medium   |
| D39 | Replay moves gridded mixes on frames where normal sync keeps their sample                                                                | src/engine/history/tape/tape.ts:336 (begin)        |     8 |     3 | medium   |
| D40 | A forward seek can skip work landed by a repeated-timestamp sync                                                                         | src/engine/history/tape/tape.ts:335 (begin)        |     8 |     1 | medium   |
| D41 | Projection loses a mix's resting read when another mix has the first late call in the frame                                              | src/engine/history/tape/tape.ts:451 (replay)       |    10 |     1 | medium   |
