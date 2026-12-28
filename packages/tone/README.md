# @msb235/blits-tone

Drives [Tone.js](https://tonejs.github.io) from a [blits](https://github.com/orochi235/blits) mix,
on the audio clock. You build the synths, the signals, and the routing; each frame the driver reads
the mix a little ahead and schedules what it finds: each subject's channels as curves on the
parameters you bound, and each hit and mark at the sample it falls on. Its `synth`, `oscillator`
and the rest, and `wire` for any node, hand back a Tone node already wired to the mix, to cue voices
on. Nothing else about Tone is wrapped.

```
npm install @msb235/blits @msb235/blits-tone tone
```

```ts
import { keys, kit, mix } from '@msb235/blits';
import { channels, drive } from '@msb235/blits-tone';

const K = kit({ ...channels });              // detune, volume and gain, plus any of your own
const m = mix(K, { name: 'sound' });
const tone = drive(m, { kit: K });

const lead = tone.synth({ oscillator: { type: 'sawtooth' } });   // Tone's own options
lead.node.toDestination();
lead.cue({ patch: keys(2000, [{ at: 0, delta: { detune: 0 } }, { at: 1, delta: { detune: 1200 } }]) });
lead.node.triggerAttackRelease('A3', '1n');
const harmony = lead.copy();                 // a second synth, nothing shared

// each frame
m.sync(now);
tone.write();
```

## Sounds

- **`tone.wire(node)`** wires any Tone node to the mix and returns a `Sound`. **`tone.synth`**,
  **`polySynth`**, **`oscillator`** and **`noise`** each build that class from Tone's own options
  and wire it. A sound's `node` is the Tone object, yours to connect and dispose. A sound is the
  mix's subject for that node: `m.probe(lead)` reads it.
- **`sound.cue(spec)`** cues a voice on that sound alone and returns blits' `Handle`. The spec names
  no `subjects`; one that does throws.
- **`sound.copy()`** builds a new node of the same class from this one's settings (`node.get()`)
  and wires it as a sound of its own, with no voices and no connections. Copies of the four classes
  above come out with equal settings, a `PolySynth` keeping its voice class, `maxPolyphony` and
  `volume`. A copy starts from the original's base values, not from what a voice is playing.
  A copy of a `Player` has its own copy of the sample. Made before the player has loaded one, as mid-load, it
  gets the next one the player loads, unless it is disposed or has a sample of its own by then.
- **`sound.drop()`** ends the voices cued on it, unwires the node, puts each driven parameter back
  to its value when wired, and drops the subject from the mix. A `cue` after it throws, and the
  node can be wired again. It leaves the node connected.
- `wire` needs `kit` passed to `drive`, and throws for a node already wired, for anything not a
  Tone node, and after `cancel`.
- **A host's subject type has to admit sounds**, since a sound is the mix's subject: use
  `mix<unknown, …>`, or a union with `Sound`. A factory called on a driver whose mix can't
  hold one fails to typecheck.

### Which parameters a sound drives

Each of the node's own properties that is a Tone `Param` or `Signal` and has a channel of the same
name in the kit that can hold one number. One whose channel holds a list, such as a `vec` or a color, is left to you. Nested ones, such as a synth's `oscillator.frequency`, are not reached. The value
a parameter has when wired is its base, and the channel moves it from there:

| Channel's `rest` | The parameter gets |
|---|---|
| `0`, as `sum()` | base + value |
| `1`, as `mul()` | base × value |
| anything else, or none | the value as it is |

So a wired node with nothing cued keeps its own settings. `channels` holds `detune` (cents) and
`volume` (dB) as `sum()`, and `gain`, for a `Gain` node, as `mul()`. **`frequency` is left out on
purpose:** a synth's note sets its frequency, and the driver replaces what is scheduled on a
parameter it drives, so a `frequency` channel would take pitch away from your notes. Move pitch
through `detune`; add a `frequency` channel only for a node that plays no notes.

## Reading ahead

A value written to a parameter once a frame is late by up to a frame, steps where the mix curves,
and stops for as long as the frame loop stalls. Each `write` uses `mix.trace` to schedule from
the current audio time through the lookahead established at sync
on the audio clock, replacing what the last `write` scheduled: a linear ramp to each point, and a
jump as `setValueAtTime`. Where a voice's shape is known, the trace gives its own breakpoints,
however coarse `grid`. A straight `keys` stretch is one ramp for a linear-unit target under a steady
clock. A decibel target is subdivided in gain space to follow the decibel curve. An eased stop, a tween's
stretch, a spring, glide, or fling until it settles, a fade, a sine `wave`, or a stretch whose voice's rate is ramping comes as a curve, which the driver writes as ramps that stand no further off it than
1/10,000 of the curve's size. That is checked at least every `grid` ms, so a bump in an easing of your own narrower
than `grid` can be missed. Anywhere else the mix is read every `grid` ms. A mix with a `grid` of its own, or its transport's, is written as the
steps it shows, whatever the driver's `grid`. The engine's docs
(the schema page's `mix.trace`) list what counts as known. Mix time is turned into audio time
through `mix.time` and `mix.when`, so a `mix.ramp` lands where the mix will be. Hits and marks go
through `mix.book`, which hands each one over before it comes and again if a seek or a rate change
moves it.

The package's tests play a mix through the driver into `Tone.Offline` and compare the rendered
parameter, each ms, with the mix's own value. The mix sweeps 200 to 800 Hz, eased, and back in a
straight line over 2 s; its voices are retimed and sought mid-flight; the frames come at 60 fps
with jitter, a 120 ms stall, and a 200 ms one. The tests hold these bounds:

| Case | `freq` error, max (Hz) |
|---|---:|
| retimed and sought, 5 ms `grid` (the default) | 0.040 |
| retimed and sought, 25 ms `grid` | 0.040 |
| the sweep alone, any `grid` | 0.040 |
| the straight fall, any `grid` | 0.001 |
| a tween retargeted mid-flight, any `grid` | 0.040 |
| `mix.rate` set to 0.5, paused and resumed, or ramped 1 to 0.5 over 600 ms | 0.040 |
| inside the 200 ms stall, 150 ms `ahead` | above 20 |
| inside the 200 ms stall, 250 ms `ahead` | 0.040 |
| audio clock read up to 1 ms off each frame | 0.200 |

Every booked note sounds within a sample of its time at 48 kHz, through a rate change and a seek;
with the clock read up to 1 ms off, within 0.25 ms.

`ahead` has to outlast the longest gap between two writes: past it the parameter holds its last
value until the next `write`, which jumps it to where the mix is. A longer `ahead` costs more reads
where the mix is sampled, and a change made to the mix is heard only once the next `write` replaces
the curve, which a stall also delays.

### Long frames, seeks and `rebase`

The driver neither catches up nor clamps: each `write` plays the mix from where it is, so a two
second frame holds for two seconds less `ahead`, then jumps, and the notes it skipped play only if
`late` covers them. A seek, of the mix or of its transport, is heard from the next `write`, which
cancels every curve and note scheduled past the time sought and schedules the mix from there. Call
`write` in the frame that seeks.

What was read ahead has already played by the time a `rebase` comes. A tab hidden mid-play keeps
its audio clock running, so the curve plays on `ahead` ms past where the mix will resume and then
holds; on resume it steps back to the mix. A note booked in that stretch sounds then, and not again
where the mix plays it.

## Lower level

`drive`'s own calls bind a subject you keep to parameters you name, writing each value as it is.

```ts
import { keys, kit, mix, mul, sum } from '@msb235/blits';
import { drive } from '@msb235/blits-tone';
import * as Tone from 'tone';

const m = mix(kit({ freq: sum(), gain: mul() }), { name: 'sound' });
const osc = new Tone.Oscillator().start();
const amp = new Tone.Gain(0).toDestination();
osc.connect(amp);
const drum = new Tone.MembraneSynth().toDestination();

const tone = drive(m, {
  take: (item, time) => {
    if ('hit' in item) drum.triggerAttackRelease('C2', '8n', time);
    return undefined;
  },
});
tone.attach(osc, { freq: osc.frequency, gain: amp.gain });

// each frame
m.sync(now);
tone.write();
```


- **`drive(mix, options?)`** returns the driver. Options, all optional:
  - `kit`: the mix's kit, which `wire` reads.
  - `ahead`, default 150, and `grid`, default 5: how far ahead a curve is written and how far
    apart its points are where the mix's shape is not known, in ms on the audio clock. A curve whose
    shape is known is checked at least that often.
  - `take(item, time, lateBy)`: called for each mark and hit within `ahead`, with `time` in
    seconds on the audio clock, to hand to Tone as it is. `lateBy` is how many ms past the item was when first seen. `item` is what `mix.book` gives its
    `take`: a hit carries `hit` and its `event`, and a mark has neither. Return a `cancel` to be
    told the item moved or went away; it is then played again at its new time. Without `take`
    no mark or hit is played.
  - `late`, default 50, `tag`, and `score`: passed to `mix.book` as they are.
  - `clock`: the audio clock in seconds, default `Tone.immediate`.
- **`attach(subject, targets)`** binds a subject's channels to parameters: `targets` maps a
  channel name to a Tone `Param` or `Signal`, or a native `AudioParam`; anything else needs
  `cancelAndHoldAtTime`, `linearRampToValueAtTime`, and `setValueAtTime`. Values are scheduled in
  the target's own units. Only a channel holding one number takes a target. Attaching a subject
  twice throws, and so does attaching to a cancelled driver. The driver builds no synths: a
  subject that should sound on its own needs a synth of its own, which the host builds and
  attaches.
- **`detach(subject)`** unbinds it and cancels what was scheduled ahead, so its targets hold the
  value they had reached. A sound detached frees its node to be wired again, by this driver or
  another; a `drop` of the old sound afterward leaves the newer wiring's parameter base intact.
- **`write()`**, after `mix.sync` or a shared transport sync, schedules every attached subject's
  curves from the current audio time. It waits for the first sync after the driver is made to
  establish the clock mapping. If a channel has no numeric value, its target holds until a value
  resumes.
- **`cancel()`** detaches every subject and cancels what `take` booked ahead. The driver is done
  after it; drive the mix again to play on.

The host's clock need not be the audio clock: sync the mix to `performance.now()` or a frame's
timestamp as usual. The driver maps one onto the other by the offset `mix.book` keeps, which folds in
5% of each frame's difference and starts over on a jump past 50 ms, such as a suspended context.

## What it does not do yet

- **A patch or a weight signal of your own, a glide with bounds, and an undamped spring are read
  every `grid` ms**, where the error grows with the square of `grid` and a jump between two points plays as a
  ramp. Each such point is one `mix.project`. A tween retargeted with no time plays from when it was retargeted.
- **Curves are written as ramps, not `setValueCurveAtTime`.** Tone's own `setValueCurveAtTime`
  is a run of ramps, and `node-web-audio-api` 2.2.0 lets a native curve play on through the
  `cancelAndHoldAtTime` each `write` starts with. An eased stretch costs more points than a
  straight one: on the sweep above, about 1.5 times what reading it every 5 ms did.
- **A mix running back (a rate below 0) is written as a paused one**, one point a `write`, so a
  parameter steps at frame rate rather than ramping, and holds through a stalled frame.
- **Only channels of one number.** A `vec` or `color` channel takes no target; read it with
  `mix.project` yourself.
- **Wiring is not on the tape.** `wire`, `attach`, `detach` and a sound's `drop` are the host's,
  and a seek does not undo them. A sound dropped after the time sought stays unwired: the seek
  brings its voices back in the mix until the tape plays the drop again, but its node keeps its base,
  and `cue` on it still throws.
- **An `angle` channel is written as the numbers the mix gives**, so where it wraps between two
  points the parameter ramps the long way round.
- **Tone's `Transport` is not involved.** Times are on the audio context's clock, and the mix's
  rate, not Tone's tempo, sets the pace.
