# core: saturation

Repeated blind reviews of the area `core` (9 files, 909 lines) at the frozen commit
`99595a446e`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Stopped: the next occasion's chance of a new finding is under 20% (12.8%). The next defect should cost about $0.10. `skulkr scour report core` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       22 |  22 |       22 |  22 |   0 |          – |      – |        – | $0.31 |    $0.01 |     2.5 |
|   2 | codex  |       21 |   7 |       29 |  14 |  15 |       32.3 |    3.3 |    10.1% | $0.32 |    $0.02 |     2.8 |
|   3 | codex  |       19 |   5 |       34 |  14 |  10 |       40.5 |    6.5 |    12.8% | $0.28 |    $0.03 |     2.1 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       34 |       40.5 |    6.5 |    12.8% |       – |
| all sources | Chao2     |         3 |       34 |        3.0 |    6.5 |    12.8% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                          | where                             | first | codex | severity |
|-----|---------------------------------------------------------------------------------|-----------------------------------|------:|------:|----------|
| D1  | A new vector track returns a scalar before its first sample                     | src/fling.ts:78 (track.velocity)  |     1 |     3 | medium   |
| D2  | A change in sample width makes the velocity NaN                                 | src/fling.ts:70 (track.velocity)  |     1 |     2 | low      |
| D3  | Identical timestamps can grow the sample buffer indefinitely                    | src/fling.ts:51 (track.add)       |     1 |     1 | low      |
| D4  | A vector glide gets scalar commands with the default axis                       | src/fling.ts:175 (fling)          |     1 |     1 | medium   |
| D5  | Release movement at a hard edge can be mistaken for stillness                   | src/fling.ts:211 (fling.up)       |     1 |     1 | medium   |
| D6  | Teardown during an overscrolled drag leaves the subject held outside its bounds | src/fling.ts:229 (fling teardown) |     1 |     2 | medium   |
| D7  | An infinite give corrupts the held position after crossing an edge              | src/fling.ts:106 (resist)         |     1 |     3 | low      |
| D8  | Grabbing a glide far outside its bounds can snap it on release                  | src/fling.ts:111 (unresist)       |     1 |     3 | medium   |
| D9  | Motion on the unused pointer axis can restart a stale fling                     | src/fling.ts:204 (fling.move)     |     1 |     2 | medium   |
| D10 | A missing kind can pass preflight through the object prototype                  | src/show.ts:108 (check)           |     1 |     3 | medium   |
| D11 | Numeric ends before a cue's start throw instead of making it an instant         | src/show.ts:144 (playKind)        |     1 |     1 | low      |
| D12 | Large shows can fail while computing the longest fade                           | src/show.ts:218 (play)            |     1 |     2 | low      |
| D13 | A length after an any anchor can skip its fade-out                              | src/show.ts:44 (shifted)          |     1 |     2 | medium   |
| D14 | A thrown step escapes checkPatch after the checker catches it                   | src/testing.ts:134 (checkPatch)   |     1 |     3 | medium   |
| D15 | Checking a patch can throw on a valid subject with a function property          | src/testing.ts:110 (checkPatch)   |     1 |     3 | medium   |
| D16 | The checker can miss differing or mutated Map state                             | src/testing.ts:135 (checkPatch)   |     1 |     3 | medium   |
| D17 | The checker discards kept state between step and at                             | src/testing.ts:105 (checkPatch)   |     1 |     3 | medium   |
| D18 | The synthetic step setting always reports elapsed zero                          | src/testing.ts:105 (checkPatch)   |     1 |     2 | medium   |
| D19 | The checker rejects packed state that the patch contract allows                 | src/testing.ts:146 (checkPatch)   |     1 |     2 | medium   |
| D20 | A shallow state clone passes despite sharing nested mutable state               | src/testing.ts:139 (checkPatch)   |     1 |     3 | medium   |
| D21 | The checker accepts a clone that mutates its source before copying              | src/testing.ts:138 (checkPatch)   |     1 |     2 | medium   |
| D22 | Infinite step counts hang the checker                                           | src/testing.ts:100 (checkPatch)   |     1 |     3 | low      |
| D23 | Disposing an active fling leaves pointer capture on the target.                 | src/fling.ts:229 (fling disposer) |     2 |     1 | medium   |
| D24 | checkPatch reports unchanged NaN fields as mutations.                           | src/testing.ts:131 (checkPatch)   |     2 |     1 | medium   |
| D25 | checkPatch misses mutations and nondeterminism inside Sets.                     | src/testing.ts:131 (checkPatch)   |     2 |     1 | medium   |
| D26 | The show API types omit release from the returned arc handle.                   | src/show.ts:173 (playArc)         |     2 |     1 | medium   |
| D27 | An infinite tracking window retains every pointer sample.                       | src/fling.ts:36 (track)           |     2 |     2 | low      |
| D28 | checkPatch overflows the stack when comparing an unchanged cyclic subject.      | src/testing.ts:131 (checkPatch)   |     2 |     2 | medium   |
| D29 | checkPatch can accept a pack callback that overwrites live state.               | src/testing.ts:138 (checkPatch)   |     2 |     1 | medium   |
| D30 | A rejected pointer capture locks fling to the failed pointer.                   | src/fling.ts:183 (fling.down)     |     3 |     1 | medium   |
| D31 | The patch checker flags a write to a declared numeric channel as undeclared.    | src/testing.ts:124 (checkPatch)   |     3 |     1 | low      |
| D32 | The patch checker misses mutations to Date values in the subject.               | src/testing.ts:131 (checkPatch)   |     3 |     1 | medium   |
| D33 | A warning suppresses a later error about the same object.                       | src/warn.ts:24 (errorOnce)        |     3 |     1 | low      |
| D34 | An empty arc part can cut off the preceding piece.                              | src/show.ts:174 (playArc)         |     3 |     1 | medium   |
