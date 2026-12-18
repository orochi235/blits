# One harness for the site's demos

## Problem

A demo draws what its mix reads, so a seek back puts the picture back. Three things broke that:

- **Repainting was each demo's job.** `loop` gave a demo one function that both synced and drew. A seek
  from the debug panel on a paused demo came outside it, so 14 demos subscribed to `onSeek` to paint
  again, and eight, two of them the same, used a second repaint path, `guides/redraw.ts`. A demo that forgot, as the
  frame-loop grid did, stayed still under a seek.
- **Input painted by hand.** Each press handler had to know whether the demo was paused, and paint if so.
- **Choices lived in variables.** A mode, a map, or a set of switches kept in a `let` stayed as it was
  after a seek back, while the mix went back. `hit-flash` closed the mix of the mode it left, so there
  was nothing to go back to.

## Structure

**A demo gives the loop two functions, and only one is told the time.**

```ts
d.frame(m, (now) => m.sync(now), paint);
```

`sync(now)` moves the mix. `paint()` takes no argument, so it can only draw what the mix reads. `loop`
then runs `paint` after every frame, every seek, every call that wakes a paused mix, and every input.
The clock's type asks for `onSeek` and `onWake`, so a demo cannot start without them. A demo with
several clocks passes them all.

**Input has one gate.** `d.on` runs the handler through the loop, which paints once when it is done,
however many seeks it made. Pointer moves wait for the frame already due. `d.repaint()` is for a change
that is neither input nor a mix's, such as a resize.

**State goes where a seek can reach it:**

| State | Where it lives |
|---|---|
| What a voice was cued with: a burst's sparks, a flicker's faults | a `WeakMap` by the voice's handle |
| A choice that makes the mix again: a mode, a map, an order | a pick, in `previewPicks` |
| A rate, a weight, or a level | the mix, read back each paint |
| Which voice is on | `m.voices(tag)`, read each paint |

A seek back brings back the same handles and the same mixes, so both lookups find what played then.
`previewPicks` shows the pick whose mixes are on the transport, and closes a pick's mixes once no seek
can reach them.

**A slider over a mix's own time is one helper,** `timeline` in `play.ts`. It holds the mix by not
syncing it while a pointer or key has the slider, and rebases on release. Three demos had copies.

## What refuses its return

`test/demos.test.ts` reads every demo's source, live and explainer:

- No demo calls `onSeek`, `onWake`, `requestAnimationFrame`, `addEventListener`, a timer, a React state
  hook, or a wall clock, outside a list with a reason for each.
- Every variable a demo keeps between frames is in a second list, under its reason. A new one fails
  until somebody says why a debugger need not rewind it.
- An entry that no longer applies fails too.
- `site/scripts/panel-demos.json` names every demo on a page, so the browser check covers a new one.

The explainers already had such a harness in `explainers/kit`, and only the rule is new for them.

## Exceptions

- `guides/frame-loop.ts` is about the ticker, so it runs its own frames and paints on a seek itself.
- `start-dom.ts` uses `loop` alone, for a first page with nothing else to explain.
- `logo.ts` is the site's sign, not a demo.
- `score/sing.ts` books sound on an audio clock.
- A pointer, the focus, a slider's reach, and a network request go on while a mix is rewound.

## Rejected

- **Keeping demo state on the tape,** with `mix.call` undoing each change. The tape replays calls; it
  does not run a host's undo. Reading the choice from the voice or the mix needs no undo.
- **Painting only where `seq` changed.** A resize, or a choice of what to show, changes the picture and
  not `seq`. The loop sleeps while the clock is inert, so painting every frame it
  does run costs little.
