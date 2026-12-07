# core.types.patch: saturation

Repeated blind reviews of the area `core.types.patch` (3 files, 690 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.28, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.09. `skulkr scour report core.types.patch` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.29 |    $0.02 |     2.1 |
|   2 | codex  |        9 |   3 |       17 |  11 |   6 |       22.0 |    5.0 |    22.9% | $0.26 |    $0.03 |     1.8 |
|   3 | codex  |       10 |   4 |       21 |  12 |   5 |       30.6 |    9.6 |    24.9% | $0.31 |    $0.04 |     2.3 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| codex       | Chao2     |         3 |       21 |       30.6 |    9.6 |    24.9% |       – |
| all sources | Chao2     |         3 |       21 |        3.0 |    9.6 |    24.9% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                    | where                                                                   | first | codex | severity |
|-----|-------------------------------------------------------------------------------------------|-------------------------------------------------------------------------|------:|------:|----------|
| D1  | Retargeting docs omit the deferred timestamp after the host sleeps                        | src/types/motion.ts:175 (Spring.to), src/types/motion.ts:200 (Tween.to) |     1 |     2 | medium   |
| D2  | The speed-only settling contract omits the restriction on structured channels             | src/types/motion.ts:79 (MotionOptions.settleOn)                         |     1 |     3 | medium   |
| D3  | Tween.set promises to preserve a velocity it recomputes                                   | src/types/motion.ts:52 (Moving.set, inherited by Tween)                 |     1 |     3 | medium   |
| D4  | Setting.elapsed describes voice time even when a remap supplies patch time                | src/types/patch.ts:72 (Setting.elapsed)                                 |     1 |     2 | medium   |
| D5  | The documented fixed-step rule omits per-voice overrides and reduced motion               | src/types/patch.ts:226 (Patch.step)                                     |     1 |     1 | medium   |
| D6  | The patch kit contract omits identity matching for unnamed channels                       | src/types/patch.ts:203 (Patch.kit)                                      |     1 |     1 | low      |
| D7  | The watched subject list retains old subjects across frames with no reads                 | src/types/watch.ts:69 (Watched.subjects)                                |     1 |     2 | medium   |
| D8  | Registry notifications also report mixes explicitly closed by the host                    | src/types/watch.ts:26 (RegistryChange)                                  |     1 |     1 | low      |
| D9  | Hold.step can throw for a paused mix                                                      | src/types/watch.ts:182 (Hold.step)                                      |     1 |     3 | medium   |
| D10 | Weight signals receive a zero setting.weight before their own weight is evaluated         | src/types/patch.ts:78 (Setting.weight)                                  |     1 |     2 | medium   |
| D11 | Fixed-step timestamps advance per interval while setting.elapsed stays at the sample time | src/types/patch.ts:72 (Setting.elapsed)                                 |     1 |     1 | medium   |
| D12 | Changing a copied wave's channels leaves the patch's declared writes stale                | src/types/patch.ts:241 (Patch.wave)                                     |     1 |     3 | medium   |
| D13 | A duration-zero patch can observe nonzero pass numbers after remapping                    | src/types/patch.ts:194 (Patch.duration)                                 |     1 |     2 | medium   |
| D14 | Zero weight does not suppress events from at while fading to rest                         | src/types/patch.ts:99 (Setting.send)                                    |     1 |     1 | medium   |
| D15 | A hold does not defer seek on a mix attached to a shared transport.                       | src/types/watch.ts:163 (Hold)                                           |     2 |     1 | low      |
| D16 | Setting.elapsed can be negative on a forward finite voice.                                | src/types/patch.ts:72 (Setting.elapsed)                                 |     2 |     1 | medium   |
| D17 | Watching removes pull's capacity bound for iterable subjects.                             | src/types/watch.ts:62 (Watched.watch)                                   |     2 |     1 | medium   |
| D18 | Reduced motion can produce a Setting.dt greater than the documented maxDt bound.          | src/types/patch.ts:66 (Setting.dt)                                      |     3 |     1 | medium   |
| D19 | Debugger reads can reach behind now without recorded history.                             | src/types/watch.ts:81 (Watched.read)                                    |     3 |     1 | low      |
| D20 | One debugger subscriber can erase another subscriber's frame data.                        | src/types/watch.ts:130 (WatchedFrame.probed)                            |     3 |     1 | medium   |
| D21 | A held debugger frame reports synthetic host time.                                        | src/types/watch.ts:128 (WatchedFrame.timestamp)                         |     3 |     1 | low      |
