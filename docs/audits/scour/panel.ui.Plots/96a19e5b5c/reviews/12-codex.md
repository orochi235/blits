## A voice that starts at the right edge is drawn before its start
- where: packages/panel/src/ui/Plan.tsx:196 (SpanBar)
- scenario: A voice starts at the last visible time and has no listed end. Its start tick sits at pixel 320, but its arrow occupies pixels 314 through 320. The arrow depicts the voice playing before its start, contrary to the panel changelog. The same displacement occurs for any start in the final six pixels. The existing chart test asserts the displaced arrow coordinates.
- evidence: read
- severity: low
- fix: packages/panel/test/charts.test.ts
- size: function
- cause: fixed arrow base ignores the span start
- confidence: sure

## Reverse playback can give a scheduled voice an invisible bar
- where: packages/panel/src/ui/lanes.ts:66 (lanesOf)
- scenario: On a backward-running mix, a voice with a start and end scheduled in host order can have its start at mix time 980 and its end at 900. The panel converts marks from host time to mix time, so lanesOf constructs a span with from=980 and to=900. In a window containing both marks, Plan draws the ticks but never draws the bar because its projected end is left of its projected start. The bar should cover the interval between the marks and preserve their identities.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plan.tsx
- size: function
- cause: lifecycle order assumed to match increasing mix time
- confidence: likely

## Picking a subject can hide marks the mix is about to reach in reverse
- where: packages/panel/src/ui/lanes.ts:117 (axisOf)
- scenario: Use the reverse mix in the panel marks test, with head 1000 and upcoming marks at mix times 980 and 990. On a first pick whose only sample is at 1000, the axis starts at 1000 and Plan filters out both marks. With no picked subject those same marks are visible. The shared axis should retain upcoming marks when the picked subject has only just started collecting samples.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx
- size: function
- cause: sample history takes precedence over the plan extent
- confidence: sure

## A panel fallback read labels channels that the app actually showed as unshown
- where: packages/panel/src/ui/Plots.tsx:60 (Plots)
- scenario: The app pulls x for a picked subject from a mix with x and color channels. The agent preserves pulled x and reads the missing color for the panel, setting the sample's read bit. Plots appends “read, not shown” to both headings, including x, which came from the app's own pull. The provenance needs to distinguish fallback channels from app-provided ones.
- evidence: read
- severity: medium
- fix: packages/panel/src/samples.ts, packages/panel/src/protocol.ts, packages/panel/src/store.ts
- size: design
- cause: frame-wide provenance applied to individual channels
- confidence: sure

## The documented huge-value plot clips out the values it claims to show
- where: packages/panel/src/ui/path.ts:35 (rangeOf)
- scenario: Plot the panel changelog's example of a series spanning -1e308 to 1e308. rangeOf clamps the bounds to about ±1e300, while ChannelPlot projects the original values against those bounds. Both endpoints lie far outside the clip rectangle, and a series that stays at 1e308 disappears altogether. The axis computation and projection need the same scale so the documented large finite values fit.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/ChannelPlot.tsx
- size: function
- cause: axis bounds clamped independently of plotted values
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 5 findings, files read: 7 -->
