# core.types.patch: saturation

Repeated blind reviews of the area `core.types.patch` (3 files, 690 lines) at the frozen commit
`e36e43f395`, with no fixes between them, from `codex`.
Each occasion is one review, or one ingested report; its findings are matched against the ledger of distinct
defects so far. Reviews stop once fewer than 1 defect per thousand lines is estimated unseen, the chance that the next occasion
finds something new falls under 20%, the next defect would cost over $0.36, or 40 occasions have run.
Not stopped yet. The next defect should cost about $0.32. `skulkr scour report core.types.patch` rewrites this file from the ledger.

## Yield by occasion

The estimates on each row are Chao2 over every occasion up to it. "Unseen" is the estimated number of defects no
occasion has found; "next-new" is the chance the next occasion's finding is one of them. "$/defect" is what every
occasion up to the row has cost, divided by the distinct defects found so far.

|   # | source | findings | new | distinct |  Q1 |  Q2 | est. total | unseen | next-new |  cost | $/defect | minutes |
|----:|--------|---------:|----:|---------:|----:|----:|-----------:|-------:|---------:|------:|---------:|--------:|
|   1 | codex  |       14 |  14 |       14 |  14 |   0 |          – |      – |        – | $0.29 |    $0.02 |     2.1 |
|   2 | codex  |        9 |   3 |       17 |  11 |   6 |       22.0 |    5.0 |    22.9% | $0.26 |    $0.03 |     1.8 |
|   3 | codex  |       10 |   4 |       21 |  12 |   5 |       30.6 |    9.6 |    24.9% | $0.31 |    $0.04 |     2.3 |
|   4 | codex  |        6 |   6 |       27 |  18 |   5 |       51.3 |   24.3 |    38.0% | $0.49 |    $0.05 |     2.1 |
|   5 | codex  |        7 |   3 |       30 |  18 |   8 |       46.2 |   16.2 |    32.0% | $0.44 |    $0.06 |     2.4 |
|   6 | codex  |       13 |   8 |       37 |  24 |   6 |       77.0 |   40.0 |    38.3% | $0.53 |    $0.06 |     3.4 |
|   7 | codex  |        9 |   3 |       40 |  23 |   9 |       65.2 |   25.2 |    30.8% | $0.50 |    $0.07 |     2.6 |
|   8 | codex  |       11 |   4 |       44 |  25 |   9 |       74.4 |   30.4 |    29.4% | $0.47 |    $0.07 |     2.7 |
|   9 | codex  |        8 |   3 |       47 |  28 |   9 |       85.7 |   38.7 |    32.4% | $0.41 |    $0.08 |     2.1 |
|  10 | codex  |        7 |   4 |       51 |  30 |  11 |       87.8 |   36.8 |    32.3% | $0.42 |    $0.08 |     2.1 |
|  11 | codex  |        8 |   2 |       53 |  29 |  12 |       84.9 |   31.9 |    28.8% | $0.45 |    $0.09 |     2.1 |
|  12 | codex  |        6 |   0 |       53 |  27 |  12 |       80.8 |   27.8 |    25.2% | $0.47 |    $0.10 |     2.4 |
|  13 | codex  |        8 |   2 |       55 |  29 |  11 |       90.3 |   35.3 |    25.7% | $0.49 |    $0.10 |     2.5 |

## Estimates

Chao2 over one source is a floor for what that reviewer can find: its reviews resemble each other, so it misses
the same things every time. Chapman between two sources is better while they find different kinds of defect.

| over        | estimator | occasions | distinct | est. total | unseen | next-new | overlap |
|-------------|-----------|----------:|---------:|-----------:|-------:|---------:|--------:|
| all sources | Chao2     |        13 |       55 |       13.0 |   35.3 |    25.7% |       – |

## Defects

Each source's column counts the occasions that found the defect.

| id  | defect                                                                                                                                  | where                                                                   | first | codex | severity |
|-----|-----------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------|------:|------:|----------|
| D1  | Retargeting docs omit the deferred timestamp after the host sleeps                                                                      | src/types/motion.ts:175 (Spring.to), src/types/motion.ts:200 (Tween.to) |     1 |     2 | medium   |
| D2  | The speed-only settling contract omits the restriction on structured channels                                                           | src/types/motion.ts:79 (MotionOptions.settleOn)                         |     1 |     3 | medium   |
| D3  | Tween.set promises to preserve a velocity it recomputes                                                                                 | src/types/motion.ts:52 (Moving.set, inherited by Tween)                 |     1 |     3 | medium   |
| D4  | Setting.elapsed describes voice time even when a remap supplies patch time                                                              | src/types/patch.ts:72 (Setting.elapsed)                                 |     1 |     2 | medium   |
| D5  | The documented fixed-step rule omits per-voice overrides and reduced motion                                                             | src/types/patch.ts:226 (Patch.step)                                     |     1 |     1 | medium   |
| D6  | The patch kit contract omits identity matching for unnamed channels                                                                     | src/types/patch.ts:203 (Patch.kit)                                      |     1 |     1 | low      |
| D7  | The watched subject list retains old subjects across frames with no reads                                                               | src/types/watch.ts:69 (Watched.subjects)                                |     1 |     2 | medium   |
| D8  | Registry notifications also report mixes explicitly closed by the host                                                                  | src/types/watch.ts:26 (RegistryChange)                                  |     1 |     1 | low      |
| D9  | Hold.step can throw for a paused mix                                                                                                    | src/types/watch.ts:182 (Hold.step)                                      |     1 |     3 | medium   |
| D10 | Weight signals receive a zero setting.weight before their own weight is evaluated                                                       | src/types/patch.ts:78 (Setting.weight)                                  |     1 |     2 | medium   |
| D11 | Fixed-step timestamps advance per interval while setting.elapsed stays at the sample time                                               | src/types/patch.ts:72 (Setting.elapsed)                                 |     1 |     1 | medium   |
| D12 | Changing a copied wave's channels leaves the patch's declared writes stale                                                              | src/types/patch.ts:241 (Patch.wave)                                     |     1 |     3 | medium   |
| D13 | A duration-zero patch can observe nonzero pass numbers after remapping                                                                  | src/types/patch.ts:194 (Patch.duration)                                 |     1 |     2 | medium   |
| D14 | Zero weight does not suppress events from at while fading to rest                                                                       | src/types/patch.ts:99 (Setting.send)                                    |     1 |     1 | medium   |
| D15 | A hold does not defer seek on a mix attached to a shared transport.                                                                     | src/types/watch.ts:163 (Hold)                                           |     2 |     1 | low      |
| D16 | Setting.elapsed can be negative on a forward finite voice.                                                                              | src/types/patch.ts:72 (Setting.elapsed)                                 |     2 |     1 | medium   |
| D17 | Watching removes pull's capacity bound for iterable subjects.                                                                           | src/types/watch.ts:62 (Watched.watch)                                   |     2 |     1 | medium   |
| D18 | Reduced motion can produce a Setting.dt greater than the documented maxDt bound.                                                        | src/types/patch.ts:66 (Setting.dt)                                      |     3 |     1 | medium   |
| D19 | Debugger reads can reach behind now without recorded history.                                                                           | src/types/watch.ts:81 (Watched.read)                                    |     3 |     1 | low      |
| D20 | One debugger subscriber can erase another subscriber's frame data.                                                                      | src/types/watch.ts:130 (WatchedFrame.probed)                            |     3 |     1 | medium   |
| D21 | A held debugger frame reports synthetic host time.                                                                                      | src/types/watch.ts:128 (WatchedFrame.timestamp)                         |     3 |     1 | medium   |
| D22 | Moving.read promises the input's literal type for interpolated values and velocities, which are not that literal                        | src/types/motion.ts:43 (Moving.read)                                    |     4 |     3 | medium   |
| D23 | GlideOptions accepts edge behavior even when no bounds exist for it to apply to                                                         | src/types/motion.ts:139 (GlideOptions.edge)                             |     4 |     5 | low      |
| D24 | A typed patch can declare required state with no initializer and then read it                                                           | src/types/patch.ts:234 (Patch.state)                                    |     4 |     4 | medium   |
| D25 | Patch.at's type allows detached calls, which throw for stock patches                                                                    | src/types/patch.ts:223 (Patch.at)                                       |     4 |     1 | low      |
| D26 | Reading a dropped mix through its watcher changes the mix's known subjects                                                              | src/types/watch.ts:86 (Watched.read)                                    |     4 |     1 | low      |
| D27 | An explicit velocity read can call a stateful patch before its state is initialized                                                     | src/types/patch.ts:233 (Patch.velocity)                                 |     4 |     4 | medium   |
| D28 | A spring can start with nonzero velocity when `from` is omitted                                                                         | src/types/motion.ts:98 (SpringOptions.from)                             |     5 |     1 | low      |
| D29 | A watched mix's default read throws if called before the mix's first sync                                                               | src/types/watch.ts:86 (Watched.read)                                    |     5 |     1 | low      |
| D30 | A watched pose can be missing methods that its type promises                                                                            | src/types/watch.ts:153 (Probed.pose)                                    |     5 |     2 | medium   |
| D31 | An object easing type allows two curve definitions at once, and one of them is silently ignored                                         | src/types/patch.ts:14 (Easing)                                          |     6 |     3 | low      |
| D32 | The Registry.history docs leave out the default history that transport creation applies                                                 | src/types/watch.ts:22 (Registry.history)                                |     6 |     2 | low      |
| D33 | Pulled.columns is typed as always present, but the host can omit it                                                                     | src/types/watch.ts:163 (Pulled.columns)                                 |     6 |     2 | medium   |
| D34 | Patch.writes accepts numeric channel keys that can never resolve to a mixer slot                                                        | src/types/patch.ts:210 (Patch.writes)                                   |     6 |     1 | medium   |
| D35 | Editing a keyframe through a patch changes the stops that a documented shallow copy plays                                               | src/types/patch.ts:243 (Patch.keys)                                     |     6 |     1 | medium   |
| D36 | When a channel holds an object that cannot be cloned, several watchers share one mutable pose value                                     | src/types/watch.ts:152 (Probed.pose)                                    |     6 |     2 | low      |
| D37 | A weight signal is passed the patch's state even though its state type is void                                                          | src/types/patch.ts:295 (Signal)                                         |     6 |     1 | low      |
| D38 | Watched pull snapshots include stale, unwritten values left in the tails of reused buffers                                              | src/types/watch.ts:162 (Pulled.columns)                                 |     6 |     3 | low      |
| D39 | GlideOptions accepts a stiffness option on unbounded glides, where it has no effect                                                     | src/types/motion.ts:121 (GlideOptions)                                  |     7 |     2 | low      |
| D40 | The fixed-step contract does not say that maxDt discards whole intervals                                                                | src/types/patch.ts:241 (Patch.step)                                     |     7 |     1 | low      |
| D41 | A patch's velocity method loses its receiver when a read calls it detached                                                              | src/types/patch.ts:232 (Patch.velocity)                                 |     7 |     1 | medium   |
| D42 | Moving.set docs omit that a glide set out of bounds stays released from its bounds                                                      | src/types/motion.ts:51 (Moving.set)                                     |     8 |     1 | low      |
| D43 | Patch velocity types accept vectors for scalar channels and scalars for vector channels                                                 | src/types/patch.ts:284 (Velocities)                                     |     8 |     1 | medium   |
| D44 | A spring's value type is not tied to the type of the channel it writes, so the two can disagree                                         | src/types/motion.ts:175 (Spring)                                        |     8 |     1 | medium   |
| D45 | Patch.pack's advertised data type includes an undefined value that the reader never unpacks                                             | src/types/patch.ts:274 (Patch.pack)                                     |     8 |     1 | medium   |
| D46 | Cloned maps and sets are typed as keeping their entries' original prototypes, which cloning does not preserve                           | src/types/watch.ts:167 (Cloned)                                         |     9 |     5 | medium   |
| D47 | Watched.held is typed as always a boolean, but supported older mixes do not have the property                                           | src/types/watch.ts:94 (Watched.held)                                    |     9 |     5 | low      |
| D48 | SpringOptions allows speed-only settling while the spring is still pulling toward a target, so it can settle before reaching the target | src/types/motion.ts:117 (SpringOptions)                                 |     9 |     1 | low      |
| D49 | ChannelFor lets a motion target a literal-typed channel, writing interpolated numbers that are outside the literal type                 | src/types/motion.ts:22 (ChannelFor)                                     |    10 |     2 | medium   |
| D50 | A scalar keyframe track's type accepts vector path handles, which are silently ignored                                                  | src/types/patch.ts:70 (Keyframe.handles)                                |    10 |     3 | low      |
| D51 | Read-only keyframe stops still expose their vector coordinates as writable                                                              | src/types/patch.ts:64 (Keyframe.delta)                                  |    10 |     4 | medium   |
| D52 | The Registry docs leave out the option to opt a mix out of the debugger listing                                                         | src/types/watch.ts:8 (Registry)                                         |    10 |     4 | low      |
| D53 | ChannelFor lets a motion whose value type mixes scalar and vector cue on a scalar channel                                               | src/types/motion.ts:22 (ChannelFor)                                     |    11 |     2 | medium   |
| D54 | Cloned types a watched Node Buffer as keeping its Buffer methods, which cloning does not preserve                                       | src/types/watch.ts:169 (Cloned)                                         |    11 |     1 | low      |
| D55 | ChannelFor lets a motion target a fixed-width tuple channel with a value of a different axis count                                      | src/types/motion.ts:22 (ChannelFor)                                     |    13 |     1 | medium   |
| D56 | Function patches can declare velocities with a different axis count than their tuple channel                                            | src/types/patch.ts:331 (Velocities)                                     |    13 |     1 | medium   |
| D57 | Channel permits an additive rest without the scaling operation the mix requires                                                         | src/types/channel.ts:29 (Channel.scale)                                 |     – |     0 | medium   |
| D58 | A symbol-keyed kit passes type checking but its channel is never folded                                                                 | src/types/channel.ts:52 (Kit)                                           |     – |     0 | low      |
| D59 | In-place fold can mutate a nested array rest                                                                                            | src/types/channel.ts:33 (Channel.fold)                                  |     – |     0 | medium   |
| D60 | A channel copy method loses its receiver when called to create a pose                                                                   | src/types/channel.ts:43 (Channel.copy)                                  |     – |     0 | medium   |
| D61 | Kit's type accepts channels defined as class getters, but kit enumeration skips them, so those channels are never folded                | src/types/channel.ts:52 (Kit)                                           |     – |     0 | low      |
| D62 | A channel declared without a rest can still merge contributions, which its type is meant to rule out                                    | src/types/channel.ts:22 (Channel.rest)                                  |     – |     0 | low      |
| D63 | A channel without a rest accepts a fold hook that probes silently ignore                                                                | src/types/channel.ts:37 (Channel.fold)                                  |     – |     0 | low      |
| D64 | A kit accepts a channel whose merge arithmetic cannot handle the pose's values                                                          | src/types/channel.ts:27 (Channel.merge)                                 |     – |     0 | medium   |
| D65 | An own non-enumerable kit channel is skipped during mix construction and never folded                                                   | src/types/channel.ts:53 (Kit)                                           |     – |     0 | low      |
| D66 | Kit rejects a replacement channel whose value is intentionally nullable                                                                 | src/types/channel.ts:56 (Kit)                                           |     – |     0 | medium   |
| D67 | Trace accepts numeric channel keys that its lookup rejects                                                                              | src/types/trace.ts:65 (NumberChannel)                                   |     – |     0 | low      |
| D68 | Approximate trace documentation promises uniform point spacing                                                                          | src/types/trace.ts:50 (Run.exact)                                       |     – |     0 | low      |
| D69 | The trace grid limit is documented in points but enforced in intervals.                                                                 | src/types/trace.ts:9 (TraceOptions.grid)                                |     – |     0 | low      |
| D70 | An exact trace can omit a jump at the end of its window                                                                                 | src/types/trace.ts:47 (Run.exact)                                       |     – |     0 | medium   |
| D71 | Exact traces erase small jumps inside the window                                                                                        | src/types/trace.ts:47 (Run.exact)                                       |     – |     0 | low      |
| D72 | Run's interpolation instructions leave out bends, so a reader interpolates traces wrongly                                               | src/types/trace.ts:37 (Run)                                             |     – |     0 | low      |
| D73 | A sampled trace draws a slope into a known jump at the window end                                                                       | src/types/trace.ts:39 (Run)                                             |     – |     0 | medium   |
| D74 | A trace covering a single timestamp marks an exact sample as approximate                                                                | src/types/trace.ts:53 (Run.exact)                                       |     – |     0 | medium   |
| D75 | Trace can mix cached values from before a touch with fresh values from after it in one result                                           | src/types/trace.ts:73 (Trace)                                           |     – |     0 | medium   |
| D76 | The trace point format gives a left-continuous jump the wrong value at the jump time                                                    | src/types/trace.ts:39 (Run)                                             |     – |     0 | medium   |
| D77 | A pair of square waves yields an exactly representable trace that is marked inexact                                                     | src/types/trace.ts:56 (Run.exact)                                       |     – |     0 | low      |
| D78 | Inexact historical traces on the mix grid do not sample on the documented grid                                                          | src/types/trace.ts:57 (Run.exact)                                       |     – |     0 | low      |
| D79 | The bends option promises curved stretches that the fitter deliberately samples                                                         | src/types/trace.ts:17 (TraceOptions.bends)                              |     – |     0 | low      |
| D80 | Inheriting the mix grid can return more than the documented million-point limit                                                         | src/types/trace.ts:9 (TraceOptions.grid)                                |     – |     0 | low      |
| D81 | Omitting the trace grid can fall back to 5 ms sampling even when the mix has its own grid                                               | src/types/trace.ts:10 (TraceOptions.grid)                               |     – |     0 | low      |
| D82 | Channels whose value type is only null qualify as numeric trace channels                                                                | src/types/trace.ts:73 (NumberChannel)                                   |     – |     0 | low      |
