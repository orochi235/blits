## A lost toggle stays optimistic after the page answers a newer toggle
- where: packages/panel/src/ui/arm.ts:178 (heard)
- scenario: Drop the first pick-on command on a wire, as the panel tests do for lost arm commands. Press pick again to cancel it and deliver the off and its numbered answer. The page is off, but removing only the answered off exposes the abandoned on as the newest pending request, so the button turns back on and the next click sends another off. The same sequence affects circles.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: superseded requests remain pending after a later answer
- confidence: sure

## A lost collapse command can exempt later arms from collapse
- where: packages/panel/src/ui/arm.ts:59 (publish)
- scenario: Arm picking, collapse the floating panel, and lose the named off on the wire. Reopen, use the pick button to turn picking off, then turn it back on, letting both numbered answers arrive. The original closing entry still suppresses ownership for that viewer, so collapsing again sends no off and the open page keeps intercepting clicks for a pick.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: closing suppression is keyed to the viewer without expiring on later toggles
- confidence: sure

## A connection refresh can lose the outline beneath a stationary pointer
- where: packages/panel/src/ui/Side.tsx:38 (useOutline)
- scenario: Hover a subject, then replace the page agent and refresh the existing wire source. If the replacement lists the same subject ID, as a reloaded copy of the same page can, React can commit the refreshed subjects together with the renewal reset. The hook sees the same Source and an ID still in the list, so it sends nothing to the replacement agent. The row is still hovered, but the new page has no outline until the pointer leaves and enters again.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: design
- cause: outline attachment tracks source identity but not connection renewal
- confidence: likely

## A second panel can show the previous subject's voice weights
- where: packages/panel/src/ui/state.ts:51 (reduce)
- scenario: Select subject A and receive its voice weights, then select subject B in the same mix over a delayed wire. Open a second panel on that wire after the new picked event arrives but before its voices event arrives. The first panel blanks A's weights, but the second starts with an empty voice list, processes B's pick, then accepts the cached voices for A as B's readings. Both panels should show blank weights until B's readings arrive.
- evidence: read
- severity: low
- fix: packages/panel/src/wire.ts
- size: function
- cause: subject-change invalidation applies only to voice weights already in the reducer
- confidence: sure

## Long subject labels can render as indistinguishable buttons
- where: packages/panel/src/ui/panel.css:197 (.bp-root .bp-item)
- scenario: List “Customer support dashboard — desktop” and “Customer support dashboard — mobile” in a floating panel narrow enough that the distinguishing suffixes are clipped. Both buttons show the same prefix with an ellipsis. The sidebar gives a sighted user no way to reveal either full label in place before choosing, since neither button has a title or another expansion affordance.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Side.tsx
- size: line
- cause: subject ellipsis has no full-label affordance
- confidence: sure

## Files read

packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/panel.css
packages/panel/src/ui/state.ts

<!-- done: 5 findings, files read: 4 -->
