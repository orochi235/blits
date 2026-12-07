## Ledger formatting can call inherited Object methods as formatters
- where: site/src/explainers/kit/Ledger.tsx:18 (Ledger)
- scenario: Give the ledger a channel named toString and pass a format object that customizes another channel. Lookup finds Object.prototype.toString and renders "[object Undefined]" instead of formatting the channel value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: formatter lookup includes inherited properties
- confidence: sure

## Ledger toggle rows discard additional voices with the same name
- where: site/src/explainers/kit/Ledger.tsx:93 (rows)
- scenario: Cue two distinct voices called Accent and give Accent an enabled switch. Only the first voice gets a row, and both voices are excluded from the ordinary rows, so the folded result includes a contribution the ledger does not itemize.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nonunique display name used as a voice identifier
- confidence: sure

## The explainer player advances a separate host clock and replays it in frame-loop math
- where: site/src/explainers/kit/player.ts:222 (Player.step)
- scenario: Play an explainer normally. The UI accumulates its own elapsed time, and the player converts it to synthetic 60 Hz timestamps with its own wall counter. Pausing, repeating, and bouncing are driven by the UI's time and calls to at(), so the mix is not the demo's clock as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/scene.ts
- size: design
- cause: playback is hosted by a synthetic timeline
- confidence: sure

## The player creates unnamed mixes for ledger solos and course sampling
- where: site/src/explainers/kit/player.ts:105 (Player.constructor)
- scenario: Open a ledger explainer. Its per-voice mixes run the same patches for the ledger but receive name: undefined and are explicitly removed from debugger discovery. The track sampler also builds an unnamed main mix. CLAUDE.md requires each mix to be named so its activity can be inspected.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: auxiliary mixes deliberately bypass debugger discovery
- confidence: sure

## Seeking backward leaves future poses on subjects not yet probed
- where: site/src/explainers/kit/player.ts:327 (Player.read)
- scenario: Have probing return false for a subject until 500 ms. Play to 600 ms, then scrub back to 100 ms. No earlier probe exists, so the backward scan falls through and the frame shows the 600 ms pose where a fresh run would show an empty pose.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: backward lookup has no reset when no probe exists
- confidence: sure

## The tab-hide explainer loses its rebase when replayed after a backward scrub
- where: site/src/explainers/kit/player.ts:207 (Player.step)
- scenario: Play Time's rebased tab-hide example across the hidden interval, seek back before it, and play forward again. The rebase event is gated out by reached. Transport.rebase sets a flag consumed by the next sync and does not record a tape call, so the next visible sync can advance across the hidden gap instead of resuming the held pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: event replay high-water mark survives the discarded tape branch
- confidence: likely

## A scene event can fire twice at an exact frame boundary
- where: site/src/explainers/kit/player.ts:209 (Player.step)
- scenario: Schedule a cue at 2 * FRAME. Frame 2 accepts it at its upper bound. Frame 3 starts its interval at 3 * FRAME minus FRAME, which rounds below 2 * FRAME, so it accepts the same event and cues a second voice.
- evidence: read
- severity: low
- fix:
- size: line
- cause: adjacent event windows compute their shared boundary differently
- confidence: sure

## The ledger ignores literal CSS voice colors
- where: site/src/explainers/kit/Ledger.tsx:54 (Ledger)
- scenario: Set a voice color to #e34, which VoiceDef.color documents as valid. Both swatch paths only emit data-color, and the stylesheet recognizes v1 through v5. The swatch shows the default ink color instead of the declared color.
- evidence: read
- severity: low
- fix:
- size: function
- cause: swatch styling handles voice slots only
- confidence: sure

## The tab-hide explainer cannot scrub back into an initially hidden interval
- where: site/src/explainers/kit/player.ts:290 (Player.back)
- scenario: Set Time's “Hide the tab at” to 0, let the run reach its first visible frame, then scrub to 0. The prefix has no synced frame, so lastNow returns undefined and back leaves the later pose and playhead in place. The same request on a fresh player shows the initial hidden frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rewind requires a synced frame at or before the target
- confidence: sure

## Trace sampling stops when the debugger speeds up playback
- where: site/src/explainers/kit/player.ts:241 (Player.step)
- scenario: Set a trace explainer's mix to 2× in the debugger and let the playhead follow it. Each host step moves the mix two grid frames, so step returns through follow. Follow probes the new pose but never calls keep, and the trace stops acquiring samples even as the pose and playhead advance.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: debugger-follow path skips trace recording
- confidence: sure

## Small forward scrubs are reported as normal playback to audio attachments
- where: site/src/explainers/kit/player.ts:153 (Player.at)
- scenario: While the choir explainer is paused, step the timeline forward one frame. The timeline requests a jump, but Player tells the attachment that playback is active because the target is one to four frames ahead. The choir leaves audio enabled and can book or continue sounding notes during the scrub.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: playback intent inferred from jump distance
- confidence: sure

## An explicit scene transport makes the player throw
- where: site/src/explainers/kit/player.ts:105 (Player.constructor)
- scenario: Return a transport from Scene.options for a scene whose mixes should share a clock. On a listed player, the constructor also supplies mix history, which the library rejects for a mix on a transport. On an unlisted player without history, the first frame still calls mix.sync instead of transport.sync, which also throws.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/scene.ts
- size: design
- cause: player forwards transport while assuming every mix owns its clock
- confidence: sure

## The focus fade scales rendered poses outside the explainer mixes
- where: site/src/explainers/kit/settle.ts:89 (settled)
- scenario: Blur an explainer while it plays. The settle mix supplies a scalar, and the frame callback transforms each pose after probing, so the panel's explainer mix still shows the unfaded pose while the canvas fades. Channels without scale, such as last(), stay at full contribution even at rest, where fading an actual voice would let the channel drop out.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: focus settling is post-probe pose arithmetic
- confidence: sure

## The settle mix stops updating the display once its animation goes idle
- where: site/src/explainers/kit/settle.ts:75 (useSettle)
- scenario: Let a focus fade finish, then seek the named settle mix in the panel to the middle of that fade. The animation callback has stopped and the hook has no wake or seek listener, so shown remains at its old endpoint and the panel seek does not move the display.
- evidence: read
- severity: low
- fix:
- size: function
- cause: render updates only during a focus-triggered animation
- confidence: sure

## Resuming from a scrub inside a hidden interval shortens the simulated gap
- where: site/src/explainers/kit/player.ts:307 (Player.back)
- scenario: Run Time's unre-based tab-hide example, seek backward into the middle of the hidden stretch, then play to its end. back seeks the mix to the last visible frame and calls keep for the hidden prefix, but never advances the synthetic host timestamp through that prefix. The next visible sync counts only the remaining portion of the gap, so the fade and sweep resume behind their poses on the first run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rewind reconstructs hidden samples without reconstructing elapsed host time
- confidence: sure

## A held debugger clock still lets the player fire upcoming scene events
- where: site/src/explainers/kit/player.ts:207 (Player.step)
- scenario: Use the debugger to pause the mix on the grid frame just before Voice's configured Fade, and leave the explainer playing. step dispatches the Fade against the attempted next frame before calling sync. It only then discovers the mix is still at the previous frame. This runs the event before the playhead reaches its scheduled frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: event dispatch precedes confirmation that the mix advanced
- confidence: sure

## Settling detaches a channel's scale method from its receiver
- where: site/src/explainers/kit/settle.ts:90 (settled)
- scenario: Supply a custom channel whose scale method reads this.rest, and blur the explainer. The engine calls channel.scale with its receiver during folding, but settled calls a detached function, so the focus fade throws when it reads this.rest.
- evidence: read
- severity: low
- fix:
- size: line
- cause: channel scale method called without its receiver
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/player.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts

<!-- done: 17 findings, files read: 5 -->
