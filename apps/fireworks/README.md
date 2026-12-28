# blits fireworks

A fireworks show played by one [blits](../../README.md) mix through two drivers at once:
[`@msb235/blits-quarks`](../../packages/quarks/README.md) for the sparks and
[`@msb235/blits-tone`](../../packages/tone/README.md) for the sound. It is a demo and a test bed
for the two drivers together, not a published package.

```
npm run dev -w @blits/fireworks     # http://localhost:4883, and the same port on the LAN
```

Press "Start the show": a browser plays no audio before a click. "Launch" sends one shell up,
"keep launching" sends them on its own, a click on the sky aims one, and "speed" ramps the mix's
rate, which slows or hurries the sparks and the sound together. The slider and its readout show
the mix's rate, so they follow the debug panel or a seek back that sets it too.

## How it works

A shell is a subject. `cue` in `src/show.ts` gives each one an owner holding two voices: a rise,
then a bloom placed on the owner's clock where the rise ends.

| Voice | Writes for the sparks | Writes for the sound |
|---|---|---|
| rise | `offset` climbing to the shell's apex, and a trail by `rate` | `freq` and `gain`, a whistle |
| bloom | `offset` at the apex, `tint` in the shell's color, and one burst sent under the tag `bursts` | hits: a bang at 0 ms, then crackles |

The quarks driver reads each shell's pose every frame and emits into one particle system
(`src/sky.ts`). The Tone driver reads the same pose a little ahead and schedules the whistle on an
oscillator the shell borrows from a pool of six, and hands each hit to `take` before it comes, at
its time on the audio clock (`src/hits.ts`, `src/sound.ts`). A hit names only a bang or a crackle; `take` reads
the shell off the hit's `subjects` and pans the sound by where it is and sizes a bang by its stars.
On a frame after a stall the bang sounds late, with the burst that frame draws, while its bloom still
plays; the crackles missed do not (`src/hits.ts`).
A shell launched while all six whistles are in the air rises silently and still bangs.
`src/launch.ts` gives a shell's whistle back to the pool as its rise ends, faded to silence, but
keeps its sparks attached for the show's 30 s of history, so a seek back into it bursts again and
borrows a whistle again for a replayed rise. A shell past that is let go at the next launch, never
in a frame, since a drop is a host call and one made while replaying the tape would cut it off.
`take` returns a cancel for each hit, so a seek or a pause just after a hit is booked silences it
and the driver books it again where it now falls.

"keep launching" is one more voice, `keepLaunching` in `src/show.ts`: it loops on a pacer subject
that draws nothing and sends an event once a pass, and the launcher sends a shell up for each one.
Each launch is on the mix's tape, so a beat a seek back plays again waits for the tape to make its
launch and sends up nothing twice, however far a frame or a seek jumps; one whose launch a later call
cut off launches anew. The box shows whether that voice
plays, so a seek back sets it too.

Each frame, `src/frame.ts` syncs the mix, then `src/main.ts` writes both drivers. The quarks
driver emits for the mix time played since its last write, and the sparks age by the same measure,
the mix's `played`, so the debug panel's pause, step and seek stop and move them both; the Tone
driver takes the timestamp the mix was synced to. A hidden tab coming back rebases the mix, so the
time it was away is left out of the show.

Nobody has listened to it. `test/sound.test.ts` renders two shells offline through the same
instruments and driver and checks the levels: each bang is about five times louder on its own side,
as a pan of 0.75 gives, the whistle is centered, and nothing reaches full scale, though one bang
peaks at 0.88 of it.
