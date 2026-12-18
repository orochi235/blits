# blits

## Correctness comes first

blits is an engine. "Does this make the engine more correct?" is the primary consideration in any
change, ahead of compatibility, the size of the change, speed, and convenience (Mike, 2026-12-18).

- **A breaking change to public types is fine where it fixes a concrete wrong behavior.** Name that
  behavior in the changelog. One that only restates a check that already works is not worth the break.
- **Between two defensible behaviors, build the more correct one** and record why in
  `docs/decisions.md`.
- Speed is still a goal: make the correct version fast, and never trade a right answer for it.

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
- **Name every mix** (`{ name }`), so the debug panel lists it.
- **Motion is voices, not frame-loop math.** Looping, easing, fades, crossfades, and ordering are
  cues, weights, `loop`, and roles. The frame loop syncs, probes, and draws, and nothing more.
- **Looping a whole score is a seek back to its start plus a `rate` write,** as `Player.lap`
  does; that is playback control, not motion.
- **Check it in the panel before calling it done.** Open the page with `?panel`. The demo's mixes
  should be listed, and the panel's pause and seek should move what's on screen.
