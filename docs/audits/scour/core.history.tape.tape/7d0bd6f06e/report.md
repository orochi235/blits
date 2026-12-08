# core.history.tape.tape: saturation

Repeated blind reviews of the area `core.history.tape.tape` (2 files, 403 lines) at the frozen commit
`7d0bd6f06e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (13.9%). The next defect should cost about $0.27. `skulkr scour report core.history.tape.tape` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        7 |   7 |        7 |   7 |   0 |          – |      – |        – | $0.26 |    $0.04 |     2.3 |
|   2 | codex  |        5 |   2 |        9 |   6 |   3 |       12.0 |    3.0 |    25.0% | $0.22 |    $0.05 |     1.8 |
|   3 | codex  |        7 |   2 |       11 |   5 |   5 |       12.7 |    1.7 |    13.9% | $0.26 |    $0.07 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       11 |       12.7 |    1.7 |    13.9% |       – |
| all sources | Chao2     |         3 |       11 |        3.0 |    1.7 |    13.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                | where                                             | first | codex | severity |
|-----|---------------------------------------------------------------------------------------|---------------------------------------------------|------:|------:|----------|
| D1  | A custom call named `jump` replays as a clock jump                                    | src/engine/history/tape/tape.ts:108 (record)      |     – |     0 | medium   |
| D2  | Repeated unsubscription removes another registration of the same seek listener        | src/engine/history/tape/onseek.ts:11 (listen)     |     2 |     2 | low      |
| D3  | Replaying a frame on an empty transport leaves its public clock behind                | src/engine/history/tape/tape.ts:155 (begin)       |     – |     0 | medium   |
| D4  | Recorded calls in distinct frames can share a stamp                                   | src/engine/history/tape/tape.ts:108 (record)      |     – |     0 | medium   |
| D5  | A rate write inside Mix.call bypasses the normal reverse-playback path.               | src/engine/history/tape/onseek.ts:58 (call)       |     – |     0 | medium   |
| D6  | Replay loses the held clock step from a recorded rebase.                              | src/engine/history/tape/tape.ts:224 (replay)      |     – |     0 | medium   |
| D7  | A driver call can recursively replay itself by syncing its mix.                       | src/engine/history/tape/tape.ts:239 (replay)      |     – |     0 | medium   |
| D8  | A mix created by a transport seek listener receives a seek it never took.             | src/engine/history/tape/onseek.ts:29 (told)       |     2 |     1 | low      |
| D9  | A recorded callback that syncs its mix replays from the end of the callback           | src/engine/history/tape/onseek.ts:70 (call)       |     1 |     2 | medium   |
| D10 | A rate write inside a recorded callback becomes a different clock operation on replay | src/engine/history/tape/onseek.ts:95 (recordCall) |     1 |     1 | medium   |
| D11 | A callback that cues a sleeping mix starts its replayed voice too early               | src/engine/history/tape/onseek.ts:95 (recordCall) |     1 |     3 | medium   |
| D12 | A callback loses the wake time of a different sleeping mix on the same transport      | src/engine/history/tape/onseek.ts:85 (recordCall) |     1 |     2 | medium   |
| D13 | Calls in the same frame can overwrite one another's read timing                       | src/engine/history/tape/tape.ts:137 (record)      |     1 |     2 | medium   |
| D14 | Live replay rewrites late cues as if they preceded the frame's first read             | src/engine/history/tape/tape.ts:120 (record)      |     1 |     1 | medium   |
| D15 | Nested replay can apply a projected call to the live mix                              | src/engine/history/tape/tape.ts:286 (replay)      |     1 |     2 | medium   |
| D16 | A transport wake listener that runs inside a call loses its own tape entry.           | src/engine/history/tape/onseek.ts:62 (call)       |     3 |     1 | medium   |
| D17 | Resuming read ahead after a frame's read shifts the frame's clock.                    | src/engine/history/tape/tape.ts:231 (replay)      |     3 |     1 | medium   |
