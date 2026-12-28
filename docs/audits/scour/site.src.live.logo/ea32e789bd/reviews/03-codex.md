## A fast-forwarded logo sleeps past the motion it should show
- where: site/src/live/logo.ts:273 (playLogo → frame)
- scenario: Set the standalone logo's transport to 2× in the debug panel before the logo enters a standing stretch → the timeout waits the full remaining mix milliseconds in wall time, so the next draw skips part or all of the movement that started halfway through that wait.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix-time delay used as wall time
- confidence: sure

## A logo that is napping cannot settle on window blur
- where: site/src/live/logo.ts:271 (playLogo → frame)
- scenario: Open a non-Home page and switch windows while its wordmark is napping in the first standing scene → stopping the loop has removed its blur listener, so the displayed wordmark stays at full gain. If the nap expires while away, the new loop starts with the window already unfocused and draws once without initiating a fade.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: stopping the loop removes focus handling
- confidence: sure

## The halo can be left visible during a standing nap after pointer exit
- where: site/src/live/logo.ts:267 (playLogo → frame)
- scenario: Hover the standalone logo without moving for over a second during the green standing stretch, then move out of the link → pointer leave starts the 500 ms halo release, but the last pointer move delivered to the link is already old enough to allow an immediate nap. The displayed halo can stick until the nap ends instead of fading smoothly.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nap checks last pointer motion instead of the halo release
- confidence: sure

## A paused Home logo can stop before drawing pointer exit
- where: site/src/live/logo.ts:247 (playLogo → frame)
- scenario: Pause Home, hover its rail logo until the rainbow has drawn, then leave the link while it has no keyboard focus → pointer leave disables the rainbow, but the running loop sees the unchanged shared time and stops before calling the sign's ticker. The last hover frame remains displayed until another wake.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared-clock freeze tested before a pending input repaint
- confidence: sure

## The Home logo skips the focus-loss fade
- where: site/src/live/logo.ts:286 (playLogo → go)
- scenario: While Home and the logo are playing on their shared transport, switch to another window → the Home logo's loop has no settle target and stops immediately at its current gain, leaving the wordmark lit even though the logo promises to settle on blur.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared loop disables settling
- confidence: sure

## The standalone logo can idle with a hue sweep or hover layer on screen
- where: site/src/live/logo.ts:262 (playLogo → frame)
- scenario: Move the pointer onto the standalone logo and leave it there for more than 30 seconds → the first qualifying frame in scene zero shuts the loop down even while the rainbow and halo are enabled. With the pointer off the logo, the same gate can stop a hue sweep partway through. A standing layout alone does not establish that the output is at rest.
- evidence: read
- severity: low
- fix:
- size: function
- cause: idle gate checks scene index alone
- confidence: sure

## A drawing callback can restart the logo after it tears it down
- where: site/src/live/logo.ts:259 (playLogo → frame)
- scenario: Call the returned cleanup from the first onDraw callback on a standalone sign that opens in its normal standing stretch → cleanup destroys the sign and stops its loop, then the same frame continues into the nap logic and can install a fresh timer. That timer starts a loop after cleanup, with the original cleanup having already removed its subscriptions. Continuing to query the destroyed sign is also unsafe.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame continues after a reentrant cleanup
- confidence: likely

## A failed rebuild leaves the old sign live behind the fallback
- where: site/src/live/logo.ts:357 (playLogo → rebuild)
- scenario: On a theme change or on joining Home's transport, the replacement canvas cannot create a WebGL sign, a failure Rail already anticipates at initial startup → the failure escapes the asynchronous rebuild, with the replacement canvas inserted and retirement pending. The old sign stays live, and Rail's startup catch cannot show the failure fallback for this attempt.
- evidence: read
- severity: medium
- fix: site/src/components/Rail.astro
- size: function
- cause: replacement installed before setup succeeds
- confidence: sure

## A second rebuild can discard the last drawn canvas before its replacement is ready
- where: site/src/live/logo.ts:340 (playLogo → rebuild)
- scenario: Change the theme and attach Home's shared clock before the theme replacement draws its first frame → the second rebuild retires the original visible sign immediately and keeps the undrawn theme canvas in its place. The rail can show a blank logo until the latest canvas draws, although rebuilds are meant to preserve a drawn canvas throughout.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pending replacement treated as a drawn successor
- confidence: sure

## Files read

site/src/live/logo-rest.ts
site/src/live/logo.ts
site/src/live/sign.ts

<!-- done: 9 findings, files read: 3 -->
