# core.voice.records.held: saturation

Repeated blind reviews of the area `core.voice.records.held` (2 files, 502 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.12. `skulkr scour report core.voice.records.held` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.23 |    $0.12 |     1.4 |
|   2 | codex  |        3 |   2 |        4 |   3 |   1 |        4.8 |    0.8 |    36.0% | $0.19 |    $0.11 |     1.2 |
|   3 | codex  |        4 |   1 |        5 |   2 |   2 |        5.7 |    0.7 |    11.1% | $0.21 |    $0.13 |     1.6 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         8 |       13 |       20.1 |    7.1 |    28.3% |       – |
| all sources | Chao2     |         8 |       13 |        3.0 |    7.1 |    28.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                     | where                                               | first | codex | severity |
|-----|--------------------------------------------------------------------------------------------|-----------------------------------------------------|------:|------:|----------|
| D1  | Dropping a subject before its stagger starts leaves its patch state retained               | src/engine/voice/records/held.ts:287 (waits)        |     – |     0 | medium   |
| D2  | Rebuilding a still-waiting record adds duplicate early entries                             | src/engine/voice/records/held.ts:292 (waits)        |     – |     0 | medium   |
| D3  | A seek can change a target rejection already made by the sought frame                      | src/engine/voice/records/held.ts:103 (held)         |     – |     0 | medium   |
| D4  | A history-store failure discards motion meeting entries before they are saved              | src/engine/voice/records/held.ts:187 (metLeft)      |     – |     0 | medium   |
| D5  | Expired motion meeting logs keep dropped subjects alive on long-running voices             | src/engine/voice/records/held.ts:166 (metLeft)      |     – |     0 | medium   |
| D6  | A first sighting that fails leaves history keys behind after the subject is dropped        | src/engine/voice/records/held.ts:115 (held)         |     – |     0 | low      |
| D7  | A long-lived voice keeps history keys for object subjects that have been garbage-collected | src/engine/voice/records/held.ts:115 (held)         |     – |     0 | medium   |
| D8  | Unsharing drops samples a lane made before the subject's chain met the voice               | src/engine/voice/records/held.ts:131 (held)         |     – |     0 | medium   |
| D9  | Paged motion meetings lose the object-subject marker                                       | src/engine/voice/records/held.ts:193 (trimMeetings) |     1 |     3 | medium   |
| D10 | A long-lived patch retains expired early records after a stagger finishes                  | src/engine/voice/records/held.ts:347 (waits)        |     1 |     2 | medium   |
| D11 | A failed history key lookup leaves a rejected record published                             | src/engine/voice/records/held.ts:110 (held)         |     2 |     2 | medium   |
| D12 | Paused history retains an unbounded log of motion meeting removals                         | src/engine/voice/records/held.ts:181 (trimMeetings) |     2 |     1 | medium   |
| D13 | Merely meeting delayed motion subjects prevents them from being collected                  | src/engine/voice/records/held.ts:344 (waits)        |     3 |     1 | medium   |
