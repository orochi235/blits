## A panel edit wakes the ticker during Hide or Pause
- where: site/src/live/guides/frame-loop.ts:83 (run)
- scenario: Press Hide during a trip, then hold or seek the mix in the debug panel before the timeout. The panel wakes the ticker, which syncs and draws during the simulated hidden interval. The same wake can restart a stage stopped by Pause. Both should keep their clock stopped until their corresponding resume.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: ungated mix wake subscription
- confidence: sure

## Playing a frame-loop stage that opened paused skips the opening trip
- where: site/src/live/guides/frame-loop.ts:194 (run)
- scenario: Pause the stage and press Run again, then press Play. The replacement mix never gets the opening trip: the paused setup skips the only initial cue, and resume just wakes an empty mix. The opening trip should start when the restarted stage is first allowed to play.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: initial cue tied to setup focus and pause state
- confidence: sure

## The in-order scrubber can offer time that the mix no longer retains
- where: site/src/live/guides/in-order.ts:180 (demo frame)
- scenario: With Data loaded still pending, run past 60 seconds and pause the stage. Hold the mix in the debug panel and click Step. The mix advances its history floor by a frame, but the paused stage never refreshes its slider range. Dragging the guide slider to its old minimum now throws from seek instead of selecting a retained time.
- evidence: read
- severity: medium
- fix: site/src/live/guides/in-order.ts
- size: function
- cause: scrubber bounds maintained only during advancing stage frames
- confidence: sure

## The React breathing switch goes stale when the tape replays a stop
- where: site/src/live/guides/react-stage.tsx:204 (BreatheSwitch)
- scenario: Stop breathing, seek back to when the voice was live, then let playback pass the recorded stop again. The tape fades the voice, but normal replay does not run the switch's onSeek listener. The button still says Stop breathing after breathing stops, and the next click cannot start it.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: switch synchronizes with the mix only on explicit seek
- confidence: sure

## Restarting breathing before its fade finishes stacks two breathing voices
- where: site/src/live/guides/react-stage.tsx:184 (Breathe)
- scenario: Click Stop breathing and then Breathe within the 400 ms fade. The old voice is still contributing, but breathingIn excludes it and the effect cues a second loop beginning at phase zero. The cards combine two differently phased breaths instead of resuming the existing one.
- evidence: read
- severity: low
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: restart ignores the fading voice
- confidence: sure

## Tracking cleanup leaves the card transform on the element
- where: site/src/live/guides/react-stage.tsx:83 (StageProvider)
- scenario: If the provider's tracked ref moves off a raised or lifted element that stays mounted, cleanup removes it from the set and drops mix state but leaves its inline translate and scale. The React guide says releasing the ref also clears the transform.
- evidence: read
- severity: low
- fix: site/src/live/guides/react-stage.tsx
- size: line
- cause: ref cleanup omits style reset
- confidence: sure

## The in-order slider does not scrub while the panel holds its mix
- where: site/src/live/guides/in-order.ts:160 (onInput)
- scenario: Hold the in-order mix in the debug panel, then drag the guide's slider back through the title. The debugger queues the guide's host seek until its hold is freed. The guide immediately draws the old title and can snap the slider back on a subsequent frame. Both scrub controls should show the selected frame promptly.
- evidence: read
- severity: medium
- fix: site/src/live/guides/in-order.ts, src/engine/mix/debug/hold.ts
- size: design
- cause: immediate draw follows a seek deferred by the debugger
- confidence: sure

## Historical glows can stay lit after a Three panel seek
- where: site/src/live/guides/three.ts:164 (hover)
- scenario: Light a part, leave the canvas, then hold the transport in the panel and seek back to before the glow's fade. Free the hold and point at a different part before playback reaches the recorded fade. The new cue branches the tape, dropping that fade. The old part stays glowing after the pointer leaves because release now only knows about the new part.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts
- size: function
- cause: hover bookkeeping lives outside seekable mix state
- confidence: sure

## Three can revive a glow the pointer left during blur settling
- where: site/src/live/guides/three.ts:167 (hover)
- scenario: Leave the pointer near the edge of a glowing part and switch windows with the keyboard. During the blur fade, the moving mesh can leave the pointer. Hover calls fade on a handle already fading and drops it. On focus, the settle helper raises that originally live glow even though the pointer is no longer over the part and the demo has lost its release handle.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts
- size: function
- cause: focus rise restores a glow discarded during settling
- confidence: sure

## The Three canvas stretches after resizing the page while the stage is paused
- where: site/src/live/guides/three.ts:265 (demo frame)
- scenario: Press Pause and rotate a phone or resize a browser window. CSS changes the displayed canvas width while the drawing buffer and camera keep their old aspect until Play. The paused pose is stretched or squeezed instead of being redrawn at the new size.
- evidence: read
- severity: low
- fix: site/src/live/guides/three.ts
- size: function
- cause: canvas sizing only runs during playback frames
- confidence: sure

## Panel seeks leave the paused guides displaying the previous pose
- where: site/src/live/guides/react-stage.tsx:62 (StageProvider)
- scenario: Click the guide's Pause button, then hold its mix in the debug panel and scrub back from a card lift. The mix seeks, but the provider only draws in the stopped host loop. The card and its lift label stay at the previous frame until Play. The Three and in-order guides also only reflect a panel seek in their stopped frame callbacks.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx, site/src/live/guides/three.ts, site/src/live/guides/in-order.ts
- size: function
- cause: panel seek does not trigger a draw independently of playback
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three.ts

<!-- done: 11 findings, files read: 6 -->
