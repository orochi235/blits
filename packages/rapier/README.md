# @msb235/blits-rapier

Holds a [Rapier](https://rapier.rs) rigid-body world in a [blits](https://github.com/orochi235/blits)
mix. Voices push bodies around, each body's simulated pose is a voice that blends with authored
motion, and a seek, a loop or a debugger's scrub replays the world with the same control inputs. 2D and 3D share one API;
the Rapier module you pass decides which.

```
npm install @msb235/blits @msb235/blits-rapier @dimforge/rapier3d-compat   # or rapier2d-compat
```

```ts
import RAPIER from '@dimforge/rapier3d-compat';
import { kit, patch } from '@msb235/blits';
import { channels3, type Pose3, physics } from '@msb235/blits-rapier';
import { createHistory } from '@weasel-js/history';

await RAPIER.init();
const sim = physics(kit<Pose3>(channels3), {
  rapier: RAPIER,
  history: { ms: 10_000, every: 250, tape: createHistory },   // only to seek
});
sim.body(RAPIER.RigidBodyDesc.fixed(), RAPIER.ColliderDesc.cuboid(10, 0.1, 10));
const box = sim.body(
  RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 4, 0),
  RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.5),
);

const gust = patch<object, Pose3>(1500, (phase) => ({ force: [Math.sin(phase * Math.PI) * 8, 0, 0] }), {
  writes: ['force'],
});
box.drive({ patch: gust });

// each frame
sim.sync(now);                                   // in place of sim.mix.sync
const { position, rotation } = sim.mix.probe(box);
```

## Bodies

- **`sim.body(desc, ...colliders)`** adds a body from Rapier's own descriptions, built with the
  module you passed. Nothing else about Rapier is wrapped. The body joins the world on the step
  after the mix's current time, or on the first frame when the mix has not synced yet.
- **A body is the mix's subject for its pose**, `position` and `rotation`: `sim.mix.probe(body)`
  reads it. Its **`controls`** is a second subject, whose `force` and `torque` push the body. They
  are read before the world steps and the pose after, which is why they are two subjects.
- **`body.drive(spec)`** cues a voice on the controls; its weight scales the push.
  **`body.cue(spec)`** cues one on the pose. Neither spec names `subjects`.
- **`body.simulated`** is the `Handle` of the voice that shows the body where the world puts it, in
  the role `sim.role`, at the weight `physics` was given (default 1). A voice cued in that role is
  an alternative to the simulation, and the two crossfade by weight. To hand bodies to authored
  poses and back, give `physics` a `weight` signal and the authored voices its complement, such as
  `share(k, 0, 2)` and `share(k, 1, 2)` of one `level`. While a body's simulated voice is at weight 0
  and a voice added with `body.cue` holds it in that role, the world puts the body where that role shows it, moving as fast as
  the role's blend moves, so handing it back starts the simulation from there. A voice outside the
  role adds on top of wherever physics has it, and the world never takes it in: a body held at
  `[4, 0]` under a voice adding `[0, 1]` is shown at `[4, 1]`, handed back at `[4, 0]`, and shown
  from then on at `[4, 1]` still. Cueing a pose voice through `sim.mix.cue` only blends its pose.
- **`body.impulse(v)`** applies an impulse once, on the step after the mix's current time.
  **`body.drop()`** takes the body out of the world then. They and `sim.body` are calls on the
  mix's tape (`mix.call`), so a seek back before one undoes it, and the mix makes it again as it
  plays past, as it does a `cue`. Any host call made after a seek back, one of these or a call on
  the mix, starts a new future without the calls that lay ahead, and `tape.switchBranch` brings
  them back. A host that makes a call again after the mix has played past it again has made it
  twice, as with a `cue`.
- **`sim.world()`** is the Rapier world as the last `sync` left it, for reading: raycasts, contact
  queries, debugging draws. A change made to it directly is not recorded, so a seek that replays from
  a copy of the world made before it loses it, and one from a copy made after it keeps it. Copies
  loaded from a history store use the body description’s `userData`. Make a change that must replay
  through `impulse`, `drive`, `cue`, or `drop`.
- **`sim.close()`** closes the mix and frees the Rapier worlds it holds, which live outside
  JavaScript's memory and are never collected. Call it in place of `sim.mix.close()` when done
  with the physics; the engine tells a driver nothing when its mix closes, so closing the mix
  alone leaves the worlds allocated. A closed physics steps nothing, and its `world()` is
  `undefined`.

## Channels

| Channel | 2D (`channels2`) | 3D (`channels3`) | On |
|---|---|---|---|
| `position` | `vec(2, sum())` | `vec(3, sum())` | the body |
| `rotation` | `angle({ turn: 2 * Math.PI })`, radians | `quat()`, `[x, y, z, w]` | the body |
| `force` | `vec(2, sum())` | `vec(3, sum())` | its controls |
| `torque` | `sum()` | `vec(3, sum())` | its controls |

Spread them into a kit with your own channels. Forces and torques are in Rapier's units, newtons
and newton-meters for a body whose mass you set in kilograms.

## Kinematic bodies

A body made with `RigidBodyDesc.kinematicPositionBased()` goes where a voice on its controls says,
through two more channels, `kinematic2` or `kinematic3`, spread into the kit beside the others:

| Channel | 2D (`kinematic2`) | 3D (`kinematic3`) |
|---|---|---|
| `goal` | `vec(2, mean())`, a position | `vec(3, mean())`, a position |
| `facing` | a `mean` the short way round, an angle in radians | a `mean` the short way round, an `[x, y, z, w]` quaternion |

```ts
const sim = physics(kit<Pose3 & Kinematic3>({ ...channels3, ...kinematic3 }), { rapier: RAPIER });
const door = sim.body(RAPIER.RigidBodyDesc.kinematicPositionBased(), RAPIER.ColliderDesc.cuboid(1, 2, 0.1));
door.drive({ patch: keys(800, [{ at: 0, delta: { goal: [0, 2, 0] } }, { at: 1, delta: { goal: [2, 2, 0] } }]) });
```

Neither has a rest: a body no voice writes a goal for stays where it is, and one whose voice has
ended stays where it left it. The world moves the body there over the next step, at the speed that
takes, so it pushes what it meets. The channels are `mean`s: of the voices writing one, each counts
by its weight, so crossfading two voices moves the body from one goal to the other, and a voice
fading out alone keeps its goal until it stops. Keyframes between two goals interpolate, and so do
two facings, the short way round.

## The clock and seeking

`physics` makes the mix, named `'physics'` unless you name it, with `stepMs` 1000 / 60 unless you
set it; the world takes one Rapier step per interval of mix time, so it runs at the same rate
whatever the frame rate or the mix's `rate`. Each frame reads every body's controls once, and the
steps that frame takes all push by what it read, so a force that changes faster than the frame
rate is sampled at it. A long frame, such as the first after a tab was hidden, catches up every
step it owes, unless the mix's `maxDt` caps how far one played frame steps: two seconds take 120 steps
without it and 6 under `maxDt: 100`, the rest dropped rather than owed. Call `mix.rebase()` when a
tab comes back to leave the hidden time out instead. Reduced motion (the mix's `reduce`) snaps authored fades, but
the world keeps its rate: it takes the same steps it would at full motion. Pass `history` and a `tape` to
seek, or leave `history` out and a debugger's `watched().history` is kept as the mix's. The world lives in the mix as the state of a stateful patch, so blits' history keeps a copy
every `every` ms and a seek replays from the nearest one. A copy is Rapier's snapshot, kept as
bytes and rebuilt into a world only when a replay needs it, so history costs memory in proportion
to the world's size and `ms / every`. Each frame's pushes are logged beside it for the replay, back
to the copy a replay at the edge of memory would start from.

Physics history uses the Blits 3.3 transport’s numbered frames and prepared loads. Without those
internals, Rapier retains the latest numbered hold and uses its time-based input log for replay.

`history.store` works: the world pages out as plain data, its snapshot in base64. Give the mix a
`name`, as every mix on a transport with a store needs; `physics` keys its own subjects, so it takes
no `keyOf`. A debugger lists them as `world`, `body 0` and `controls 0`, unless you pass a `labelOf`. The log of each frame's pushes pages out with it, one `host` record a frame under the
subject `'blits-rapier frames'`, with a time after it for one a seek landed inside or passed, and `prepare` loads it back for a seek past memory.

On a shared `transport`, the world plays on the transport's clock and history beside its other
mixes: sync the transport, then call `sim.step()` each frame, where a mix alone calls
`sim.sync(now)`. If the transport keeps a history `store`, make it with `physicsStore(store)`, so
the log of pushes pages through it; `physics` throws for a transport whose store is not wrapped.

```ts
const t = transport({ history: { ms: 10_000, tape, store: physicsStore(store) } });
const sim = physics(kit<Pose3>(channels3), { rapier: RAPIER, transport: t, name: 'world' });
// each frame
t.sync(now);
sim.step();
```

Replay matches the first pass on one machine when the controls receive the same inputs. A control
patch reading live host inputs can produce a different force or goal during replay. To match across
machines with the same inputs, pass Rapier's deterministic build.

## Not handled

- **Reads at another time.** `mix.project(t)` and `mix.trace` show a body where the world was at
  the last `sync` or seek, not at `t`, since the world is a voice on a subject of its own and a
  patch reads no other subject. A seek is shown at once, before the next `sync`.
- **Growth with a store.** Each `impulse`, `drop` and `body` call is kept for the session, since
  a seek past memory replays it and a body's description is a Rapier object, not data a store
  takes. So is the id of each voice a body's `cue` plays in the simulation's role, which tells the
  voice from others when a seek brings it back. Without a store they go once history can no longer reach them. Every body made keeps its
  voices in the mix for the session, dropped or not.
- Soft bodies, cloth and ropes.
