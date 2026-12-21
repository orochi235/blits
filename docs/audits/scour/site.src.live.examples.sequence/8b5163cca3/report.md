# site.src.live.examples.sequence: saturation

Repeated blind reviews of the area `site.src.live.examples.sequence` (4 files, 345 lines) at the frozen commit
`8b5163cca3`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.35, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.15. `skulkr scour report site.src.live.examples.sequence` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |        2 |   2 |        2 |   2 |   0 |          – |      – |        – | $0.16 |    $0.08 |     0.9 |
|   2 | codex  |        2 |   1 |        3 |   2 |   1 |        3.3 |    0.3 |    25.0% | $0.18 |    $0.11 |     1.2 |
|   3 | codex  |        3 |   0 |        3 |   0 |   2 |        3.0 |    0.0 |     0.0% | $0.21 |    $0.19 |     1.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |        12 |        3 |        3.0 |    0.0 |     0.0% |       – |
| all sources | Chao2     |        12 |        3 |        3.0 |    0.0 |     0.0% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                          | where                                                                     | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------|------:|------:|----------|
| D1  | Sequence maintains a separate frame-time origin                                                                 | site/src/live/examples/sequence.ts:86 (demo frame callback)               |     – |     0 | low      |
| D2  | The sequence slider can seek before retained history and throw                                                  | site/src/live/examples/sequence.ts:77 (scrub input handler)               |     – |     0 | medium   |
| D3  | The sequence slider moves without updating the bars while the stage is paused.                                  | site/src/live/examples/sequence.ts:75 (scrub input handler)               |     – |     0 | medium   |
| D4  | Keyboard scrubbing skips the sequence endpoint.                                                                 | site/src/live/examples/sequence.ts:103 (demo frame)                       |     – |     0 | medium   |
| D5  | The sequence keeps playing while the scrubber thumb is held.                                                    | site/src/live/examples/sequence.ts:89 (sequence input handlers)           |     – |     0 | medium   |
| D6  | The sequence advances once when initialized on an already paused stage.                                         | site/src/live/examples/sequence.ts:102 (sequence frame registration)      |     – |     0 | low      |
| D7  | The sequence comment misstates the relationship between the last two bars.                                      | site/src/live/examples/sequence.ts:48 (demo setup)                        |     – |     0 | low      |
| D8  | Sequence leaves its lanes and slider mounted after teardown.                                                    | site/src/live/examples/sequence.ts:77 (demo setup)                        |     – |     0 | medium   |
| D9  | Playback advances faster than keyboard scrubbing can move the sequence backward.                                | site/src/live/examples/sequence.ts:112 (slider input and change handlers) |     – |     0 | low      |
| D10 | A queued sequence restart overrides a later debugger seek                                                       | site/src/live/examples/sequence.ts:117 (frame callback)                   |     – |     0 | medium   |
| D11 | When a sequence drag is interrupted, the release handler never runs and playback stays paused                   | site/src/live/examples/sequence.ts:94 (scrub release handler)             |     – |     0 | medium   |
| D12 | Each sequence loop lap restores the opening rate, overriding the current speed                                  | site/src/live/examples/sequence.ts:168 (frame callback)                   |     – |     0 | medium   |
| D13 | The sequence stays frozen after a keyboard adjustment of the slider ends                                        | site/src/live/examples/sequence.ts:140 (change handler)                   |     – |     0 | medium   |
| D14 | The sequence lets a historical seek set its playback rate instead of restoring the rate itself                  | site/src/live/examples/sequence.ts:168 (frame callback)                   |     – |     0 | medium   |
| D15 | Sequence can close the mix while the debugger is still controlling it                                           | site/src/live/examples/sequence.ts:161 (demo frame callback)              |     – |     0 | low      |
| D16 | The sequence freezes mid-motion when the window loses focus                                                     | site/src/live/examples/sequence.ts:146 (clock)                            |     – |     0 | medium   |
| D17 | Releasing the pointer resumes sequence playback even though a keyboard scrub key is still held                  | site/src/live/examples/sequence.ts:117 (end)                              |     – |     0 | low      |
| D18 | A hovering card moves its own hit target away from the pointer                                                  | site/src/live/examples/glow.ts:53 (demo frame callback)                   |     – |     0 | medium   |
| D19 | Stopping the glow demo leaves its card row in the supplied root                                                 | site/src/live/examples/glow.ts:22 (demo setup)                            |     – |     0 | low      |
| D20 | Glow's seek history omits the pointer input that drives the animation                                           | site/src/live/examples/glow.ts:48 (demo setup)                            |     – |     0 | medium   |
| D21 | Ending one touch clears the glow for a second touch still on a card                                             | site/src/live/examples/glow.ts:40 (demo setup pointerleave handler)       |     – |     0 | low      |
| D22 | A pointer entering a card before the first draw makes the card snap to full lift instead of easing up           | site/src/live/examples/glow.ts:64 (demo setup)                            |     – |     0 | low      |
| D23 | Dragging a touch from one glow card to another leaves the first card highlighted                                | site/src/live/examples/glow.ts:48 (demo pointer handlers)                 |     – |     0 | low      |
| D24 | Hover glow's debug history replays the current pointer input instead of the pointer input recorded at that time | site/src/live/examples/glow.ts:48 (demo setup)                            |     – |     0 | medium   |
| D25 | The reveal stops repeating when a pass is retired before coast                                                  | site/src/live/examples/reveal.ts:59 (play)                                |     – |     0 | medium   |
| D26 | The reveal does not rearm a replayed pass after a seek                                                          | site/src/live/examples/reveal.ts:59 (play)                                |     – |     0 | medium   |
| D27 | The reveal can finish before a delayed first frame observes its letters                                         | site/src/live/examples/reveal.ts:48 (play)                                |     – |     0 | low      |
| D28 | The reveal stays visible when focus is lost during its frozen hold.                                             | site/src/live/examples/reveal.ts:65 (demo frame registration)             |     – |     0 | medium   |
| D29 | Stopping the reveal demo leaves its text in the supplied root                                                   | site/src/live/examples/reveal.ts:38 (demo setup)                          |     – |     0 | low      |
| D30 | The reveal can wrap in the middle of a word                                                                     | site/src/live/examples/reveal.ts:39 (demo setup)                          |     – |     0 | low      |
| D31 | Reveal can show the full phrase before the first animation frame.                                               | site/src/live/examples/reveal.ts:41 (demo setup)                          |     – |     0 | low      |
| D32 | On narrow stages the reveal text can break in the middle of a word                                              | site/src/live/examples/reveal.ts:39 (demo setup)                          |     – |     0 | low      |
| D33 | A captured pen keeps highlighting the card where it first touched down                                          | site/src/live/examples/glow.ts:54 (demo setup)                            |     1 |     2 | low      |
| D34 | Playing the sequence under the debug panel can grow frame history without a bound                               | site/src/live/examples/sequence.ts:57 (demo setup)                        |     1 |     3 | medium   |
| D35 | The sequence slider cannot scrub while the debug panel holds the mix.                                           | site/src/live/examples/sequence.ts:86 (demo setup)                        |     2 |     2 | medium   |
