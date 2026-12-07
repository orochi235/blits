# core.types.voice: saturation

Repeated blind reviews of the area `core.types.voice` (2 files, 835 lines) at the frozen commit
`9be5a1cbc7`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.11. `skulkr scour report core.types.voice` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       11 |  11 |       11 |  11 |   0 |          – |      – |        – | $0.32 |    $0.03 |     2.1 |
|   2 | codex  |        7 |   3 |       14 |  10 |   4 |       20.3 |    6.3 |    30.9% | $0.33 |    $0.05 |     2.0 |
|   3 | codex  |       13 |   6 |       20 |  12 |   5 |       29.6 |    9.6 |    27.3% | $0.34 |    $0.05 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       20 |       29.6 |    9.6 |    27.3% |       – |
| all sources | Chao2     |         3 |       20 |        3.0 |    9.6 |    27.3% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                             | where                                           | first | codex | severity |
|-----|----------------------------------------------------------------------------------------------------|-------------------------------------------------|------:|------:|----------|
| D1  | The documented store load policy loses older frames at a paused mix time                           | src/types/history.ts:50 (HistoryStore.load)     |     1 |     3 | medium   |
| D2  | SpanSpec accepts a remap that span always rejects                                                  | src/types/voice.ts:410 (SpanSpec)               |     1 |     2 | medium   |
| D3  | History revivers cannot return specs with host-typed weight signals                                | src/types/history.ts:27 (HistoryOptions.revive) |     1 |     2 | medium   |
| D4  | One priority field controls both budgets when spans nest                                           | src/types/voice.ts:414 (SpanSpec.priority)      |     1 |     1 | medium   |
| D5  | A fitted voice's documented initial seek is reset to zero                                          | src/types/voice.ts:138 (VoiceSpec.seek)         |     1 |     1 | medium   |
| D6  | Owner hits are documented on the same clock as child starts even with a remap                      | src/types/voice.ts:393 (OwnerSpec.hits)         |     1 |     2 | medium   |
| D7  | The shared handle promises fade modes that owner handles reject                                    | src/types/voice.ts:566 (Handle.fade)            |     1 |     3 | medium   |
| D8  | An owner's weightOf can return a nonzero weight before any subject is probed                       | src/types/voice.ts:580 (Handle.weightOf)        |     1 |     3 | medium   |
| D9  | An explicit read time can return a function patch value for an excluded subject                    | src/types/voice.ts:607 (Handle.read)            |     1 |     1 | medium   |
| D10 | Reading a backward infinite function voice loses its current frame                                 | src/types/voice.ts:607 (Handle.read)            |     1 |     1 | medium   |
| D11 | Timed fade documentation leaves out the immediate zero-duration case on a sleeping mix             | src/types/voice.ts:567 (Handle.fade)            |     1 |     1 | low      |
| D12 | An accepted whole-voice fade with an undefined subject is routed to the subject-specific path.     | src/types/voice.ts:483 (VoiceFade.subject)      |     2 |     2 | medium   |
| D13 | The default backward seek uses remap length instead of the documented patch duration.              | src/types/voice.ts:138 (VoiceSpec.seek)         |     2 |     2 | low      |
| D14 | The name documentation says anchors ignore the name field even though they use it to place voices. | src/types/voice.ts:262 (VoiceSpec.name)         |     2 |     1 | low      |
| D15 | The axis weights documentation omits grouped vector constraints.                                   | src/types/voice.ts:200 (VoiceSpec.axes)         |     3 |     1 | low      |
| D16 | Exact catch-up can produce different state depending on when probes start.                         | src/types/voice.ts:152 (VoiceSpec.catchUp)      |     3 |     1 | medium   |
| D17 | An explicit read can invoke a stateful patch before the subject has state.                         | src/types/voice.ts:611 (Handle.read)            |     3 |     1 | medium   |
| D18 | A subject-specific fade-out can run while the whole voice is fading.                               | src/types/voice.ts:566 (Handle.fade)            |     3 |     1 | low      |
| D19 | A fade scheduled before a pending voice starts is delayed until the voice starts.                  | src/types/voice.ts:480 (VoiceFade.at)           |     3 |     1 | medium   |
| D20 | A same-frame replacement can inherit velocity from a motion that has never been probed.            | src/types/voice.ts:243 (VoiceSpec.replaces)     |     3 |     1 | low      |
