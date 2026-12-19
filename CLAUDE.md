# blits

## Correctness comes first

blits is an engine. "Does this make the engine more correct?" is the primary consideration in any
change, ahead of compatibility, the size of the change, speed, and convenience (Mike, 2026-12-18).

- **A breaking change to public types is fine where it fixes a concrete wrong behavior.** Name that
  behavior in the changelog. One that only restates a check that already works is not worth the break.
- **Between two defensible behaviors, build the more correct one** and record why in
  `docs/decisions.md`.
- Speed is still a goal: make the correct version fast, and never trade a right answer for it.

## States every feature has to work in

Most of blits's recurring defects are a feature that works playing forward and fails in a state nobody tried it in. Before building or changing a feature, say what it does in each state below,
and in two at once, and test the ones it can meet:

- run backward, sought in either direction, or replayed
- read ahead (projected), read from history, or paged out to a store and back
- not yet started, finished, parked, or dropped
- owned by another voice, or in a group, whose own clock turns, stops, or changes rate
- paused, frozen, or at rate 0, where many frames share one mix time

A new public method gets its row in `test/lifecycle.test.ts`. A checker or debugger asks the engine; it never models
the engine a second time.

## Demos run on blits

A demo, example, or explainer on the site shows blits working, so it runs on blits' own clock and
uses blits for anything blits does. `apps/stress` is a benchmark harness, not a demo: it steps by
frame index to match the headless runner and is exempt. A demo that works around the library hides it from the
debug panel and shows readers code they shouldn't write.

- **The mix's clock is the demo's clock.** Every frame calls `sync(now)` on the mix or its
  transport, and nothing else keeps time. Several mixes in one demo share a `transport()`. Never
  hold a mix at 0 and read it with `project(t)` at a time the demo keeps itself.
- **Play, pause, speed, and scrubbing go through blits:** the mix's `rate` to pause or change
  speed, and a `seek` to scrub, either the mix's (it needs `history` with a tape) or a voice
  handle's. A slider shows where the mix or voice is; it doesn't own a time of its own. Give the
  mix `history` anyway, so the panel can seek it.
- **To scrub a whole mix, pause it by not syncing it, not with `rate = 0`,** and call `rebase()` on
  resume, as `site/src/live/loop.ts` does on blur. A seek back restores the rate recorded then, and
  any host call made after a seek back other than a `rate` write cuts off the tape ahead, so every
  later seek forward lands on the new branch. `sequence.ts` scrubs this way.
- **Losing focus, `loop()` settles a demo to rest before it stops:** it turns each mix's `gain`
  down over 400 ms and back up on focus. The tape doesn't record a gain, so a demo that seeks back
  settles too. A demo on a transport passes its mixes as `settle`.
- **A demo syncs in one function and draws in another:** `d.frame(m, (now) => m.sync(now), paint)`.
  `paint` is told no time, and the loop runs it after each frame, seek, and input, and after a call on
  a paused mix, so a demo never calls `onSeek` or draws from a handler.
- **Input comes in through `d.on`,** and a slider over the mix's own time through `timeline` in
  `site/src/live/play.ts`.
- **What a demo shows comes from the mix, so a seek back puts it back.** Keep what a voice was cued
  with in a `WeakMap` by its handle, and a choice that makes the mix again in a `previewPicks` pick; read
  buttons and sliders from the mix in `paint`. `test/demos.test.ts` lists each variable a demo may
  keep, with its reason.
- **Name every mix** (`{ name }`), so the debug panel lists it.
- **Motion is voices, not frame-loop math.** Looping, easing, fades, crossfades, and ordering are
  cues, weights, `loop`, and roles. `sync` syncs, `paint` probes and draws, and neither does more.
- **Looping a whole score is a seek back to its start plus a `rate` write,** as `Player.lap`
  does; that is playback control, not motion.
- **Check it in the panel before calling it done.** Open the page with `?panel`. The demo's mixes
  should be listed, and the panel's pause and seek should move what's on screen. Add the demo to
  `site/scripts/panel-demos.json`, and `site/scripts/panel-check.mjs` checks that in a browser.
