# Lifecycle phases

Built 2026-12-18. Whether a mix was dropped, or a voice parked, paged out, or done, was tested by each
method for itself, and the ones that did not test were defects.

## What the table found

`test/lifecycle.test.ts` lists every member of `Mix` and `Handle`, taken from the public types, and what it
does in each phase. Filled in against the engine as it stood, it showed:

- A mix dropped from its transport read the live transport's grid, rate, ramp, offset, and announced marks. A
  later grid moved its pose, and a later ramp or rebase moved its marks.
- A voice whose cue a new branch replaced read `state: 'done'`, but `done` and `played` never settled.
- A voice cued inside `Mix.call` read `pending` for good once a seek took it back, though the call made again
  cues a voice of its own.
- A finished voice's `rate` went on changing where a ramp was under way as it left, and stuck at whatever it
  read when a store paged it out.
- The same mistake, such as `rise({ over: -1 })` or `release()` on a voice that is no arc, threw while the voice
  played and was ignored once it had left.

## A mix reads one clock

`Mixer.clock` is the transport, or, once the mix is dropped, a copy of it stopped there. Every read of the time,
rate, grid, offset, or announced marks goes through it, so there is no test to forget. `detach` and `attach` set
it, and `dropped` is whether the two differ. `Mixer.transport` is still where history, the tape, and the other
mixes are.

## A voice's phases

`voice/phase.ts` makes every move between them:

- **on**, from its cue until it leaves. `pending`, `live`, `frozen`, and `fading` are what it plays meanwhile.
- **parked**, by a seek back to before its cue, while the tape will cue it again.
- **over**, once it has left, whether its record is in memory or a store, and while it is parked with its cue
  off the tape's path. Picking that path again parks it, with fresh promises.

One handle serves a voice for good, since a host holds it across the seek that brings the voice back. A handle
per phase would break that, or need a facade holding the phase, which is this with another object.

The promises of parked voices settle when a call replaces the tape's future, when a seek ends, and at the next
sync after the host picks another branch. The transport lists the parked voices for it.

## The rules

1. A read answers in every phase. On something ended, it answers as it stood at its end.
2. A write reads its arguments first, then whether this kind of voice takes the call, then whether the mix takes
   calls, then the phase. So a mistake throws in every phase.
3. A write to a voice that has ended does nothing. A voice can end between two frames, so the host cannot know.
4. A write to something the host ended itself throws: a dropped mix, binding, sound, or emitter, a closed
   ticker or physics, a freed hold. Ending it again does nothing.
5. The gpu side answers null once closed, as it does once its device is lost, which is not the host's doing.

The same test lists every member of owner, span, and arc handles, a transport whose mixes are all dropped, a closed
ticker and gpu side, a freed hold, a canceled booker, and a dropped binding. Each companion's `test/lifecycle.test.ts`
lists its own objects, through `test/ended.ts`. Those found a subject fade ignored on an ended owner, a second
`transport.drop` that threw, and a body's `drive` that went nowhere once its physics closed.

A panel's agent and wire source drop what reaches them once ended, rather than refuse it: the page and the panel end
apart, and neither can ask the other first.

`timing` throws for a voice a store holds, since the records it reads are not in memory.
