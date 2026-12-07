## The explainer advances playback on a private animation clock
- where: site/src/explainers/kit/Explainer.tsx:214 (ExplainerBody)
- scenario: Play an explainer, then pause or scrub via its controls. The frame loop integrates browser deltas into React time and computes the loop or reversal there. Play and pause gate that loop while scrubbing passes a synthetic frame target to the player. CLAUDE.md requires the mix or transport to own time and blits to handle playback, repeats, and seeking.
- evidence: read
- severity: high
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: frame loop owns the playhead
- confidence: sure

## The main scene and twin run on separate clocks
- where: site/src/explainers/kit/Explainer.tsx:115 (ExplainerBody)
- scenario: Open a side-by-side explainer and give the two mixes different clock controls in the panel. Each Player owns its own mix and clock, and canvas redraw asks the second player to catch up to the first player's frame. The twin can follow its own debugger time and show a different instant instead of keeping the shared transport required by CLAUDE.md and promised by the twin prop.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: separate transports coordinated by draw
- confidence: sure

## Creating registered players during render leaks abandoned players
- where: site/src/explainers/kit/Explainer.tsx:109 (ExplainerBody)
- scenario: Mount the kit under React StrictMode. React can invoke the memo initializer twice, creating two registered mixes and running scene attachment twice. Only the retained player reaches the cleanup effect, so an abandoned player can remain registered or keep its attachments. Effect replay also closes the retained player and reuses it without registering it again. The same construction pattern applies to the twin.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: external resources acquired in useMemo
- confidence: sure

## The timeline drag mixes events from different pointers
- where: site/src/explainers/kit/Timeline.tsx:84 (Timeline)
- scenario: Drag with one finger, then place a second finger on the timeline. The second finger moves the playhead and lifting it clears the shared held flag. The first finger still has capture but can no longer scrub until pressed again. A drag should follow its owning pointer until that pointer ends or loses capture.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drag state omits the active pointer ID
- confidence: sure

## Shortening the score leaves its paused playhead beyond the new end
- where: site/src/explainers/kit/Explainer.tsx:210 (ExplainerBody)
- scenario: In Score, pause near the end at a slow tempo and raise the tempo. The new duration shrinks, but the replacement player is asked for the old time. The readout, slider and playhead stay past the new endpoint and the replacement player advances beyond its advertised run. The retained time should be clamped before the first draw of the new run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: config rebuild reuses the old time without bounds
- confidence: sure

## A short forward scrub can book and play score audio
- where: site/src/explainers/kit/Explainer.tsx:324 (ExplainerBody)
- scenario: Enable Sound in Score and drag the timeline forward one or two frames immediately before a syllable. The seek uses the same show path as playback. Player.at classifies a forward move of up to four frames as playing, so the choir can book the syllable while scrubbing. Scrubbing should suppress booking regardless of distance.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: scrub intent is lost before the player classifies the move
- confidence: sure

## A paused canvas keeps the previous color scheme
- where: site/src/explainers/kit/Explainer.tsx:256 (ExplainerBody)
- scenario: Pause an explainer, then change the system's light or dark appearance without resizing or seeking. The surrounding CSS updates immediately, but the canvas pixels keep the old values from readInk because no draw dependency changes. The canvas should redraw against the new tokens.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: color-scheme changes do not invalidate the canvas
- confidence: sure

## Track visibility and repeat changes leave other mounted explainers out of date
- where: site/src/explainers/kit/Explainer.tsx:147 (ExplainerBody)
- scenario: Go to the Blending page with its four explainers and hide the tracks or change the repeat mode in one. The other mounted explainers keep their original choices even though both settings are described as applying to every explainer. They only read the stored values at mount.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shared preferences cached separately in each explainer
- confidence: sure

## Announced slider time can exceed the slider maximum at End
- where: site/src/explainers/kit/Timeline.tsx:70 (Timeline)
- scenario: Use a score tempo or chorus delay that produces a duration ending in a fraction of a millisecond greater than one half, then press End. The timeline reports the fractional duration as aria-valuemax but rounds aria-valuenow up past it. The accessible value should remain in the published range.
- evidence: read
- severity: low
- fix:
- size: line
- cause: asymmetric rounding of slider value and range
- confidence: sure

## A nonlinear number line draws the rest marker and the bar origin in the wrong place
- where: site/src/explainers/kit/draw.ts:50 (numberLine)
- scenario: Draw a number line from 0 to 10 with rest 2, a placement function that doubles its input, and a row valued at 2. The rest marker and bar origin appear at 2 on the axis, while the same value's dot appears at 4, so a row at rest shows a nonzero bar.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the placement transform only applies to row endpoints
- confidence: sure

## A shallow number-line panel overlaps its rows with the axis labels
- where: site/src/explainers/kit/draw.ts:31 (numberLine)
- scenario: Open State in a 320 px wide viewport. Its number-line section is about 55 px high. Subtracting the fixed 18 px top and 28 px bottom leaves 9 px for two rows, less than the height of even one value label or bar, so the rows overlap. The plot needs row space that accounts for the text and bar sizes.
- evidence: read
- severity: medium
- fix: site/src/explainers/State.tsx
- size: function
- cause: fixed margins and row marks with no minimum row height
- confidence: sure

## Reduced motion is sampled only at mount
- where: site/src/explainers/kit/hooks.ts:5 (useReducedMotion)
- scenario: Open an explainer while reduced motion is off, then enable it in system accessibility settings while the page remains open. The animation continues because the hook never observes the media query change and ExplainerBody only uses it in its initial playback state. The explainer should honor the changed preference for automatic playback.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: a live preference is used only as an initial state
- confidence: sure

## The global Space shortcut toggles playback after another control handles the key
- where: site/src/explainers/kit/space.ts:22 (onKey)
- scenario: A focused custom keyboard control outside the listed roles handles Space and calls preventDefault. Its keydown bubbles to the window, and the explainer shortcut still toggles a visible demo. The global handler should leave already handled events alone.
- evidence: read
- severity: low
- fix:
- size: line
- cause: defaultPrevented is ignored
- confidence: sure

## The Space shortcut steals spaces from plaintext editing hosts
- where: site/src/explainers/kit/space.ts:24 (onKey)
- scenario: Type a space in a contenteditable="plaintext-only" region while an explainer is visible. The selector misses that editing host, so the shortcut cancels the space insertion and toggles playback. All editable content should keep its normal input behavior.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the selector omits a valid contenteditable state
- confidence: sure

## Focus loss fades the canvas poses while the scene and ledger stay at full weight
- where: site/src/explainers/kit/Explainer.tsx:192 (ExplainerBody)
- scenario: Let a voice play, then switch focus to another window while leaving the explainer visible. The main scene stops syncing immediately. The helper animates a separate mix and scales the canvas poses, while the ledger and debugger still show the original voice weights and channel values. The canvas is depicting a fade the scene never performed. CLAUDE.md specifies settling the demo's mixes, with settling disabled for replay that must preserve future tape.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/settle.ts
- size: design
- cause: settling is applied only to canvas output
- confidence: sure

## Pausing Score leaves already booked notes playing
- where: site/src/explainers/kit/Explainer.tsx:283 (ExplainerBody)
- scenario: Enable Score sound and press Pause during a sustained syllable or chord. Playback stops submitting animation frames, but the scene attachment never receives the stop signal that hushes its sounding notes, and notes already scheduled on the audio clock can still start after the visual playhead freezes.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/score/sing.ts
- size: function
- cause: pausing the frame loop does not pause the audio attachment
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/space.ts
<!-- done: 16 findings, files read: 6 -->
