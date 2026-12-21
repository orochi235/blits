## The subject filter conflates the two Turkish I pairs
- where: packages/panel/src/ui/Panel.tsx:12 (folded)
- scenario: A mix labels subjects “ılık” and “ilik”. Filtering for “ılık” returns both. Uppercasing followed by lowercasing maps dotless ı to i, and dropping the combining dot also maps İ to i. A case-insensitive match should distinguish the two words while matching “ılık” with “ILIK” and “ilik” with “İLİK”.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: case conversion merges dotted and dotless I
- confidence: sure

## A queued draw can survive the panel's subscription teardown
- where: packages/panel/src/ui/Panel.tsx:113 (Panel)
- scenario: A source delivers samples and queues a draw, then the panel unmounts while it owns page picking. With agent() as the source, another subscriber can throw from the arming-off notification, as covered by packages/panel/test/agent.test.ts. The unsubscribe already ran, but the disarm send throws before cancelAnimationFrame, leaving a callback that later dispatches into the old panel. Teardown should cancel the frame even when disarming throws.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: frame cancellation follows a throwing disarm
- confidence: sure

## The grid menu changes scope when the clock is held
- where: packages/panel/src/ui/Clock.tsx:159 (GridSelect)
- scenario: Put two named mixes on one transport with no shared or per-mix grid. Pick A and choose 12/s while free. Only A changes. Start from the same configuration, hold A, and choose 12/s in the same menu. Both mixes change because the agent writes hold.grid on the transport. A preexisting different grid on B can also make that write fail silently. The menu presents both operations as setting the picked mix's grid.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts, src/engine/mix/debug/hold.ts
- size: design
- cause: shared-clock setter selected by hold state
- confidence: sure

## Legacy seek acknowledgments can clear the wrong panel's pending scrub
- where: packages/panel/src/ui/Clock.tsx:34 (useScrub)
- scenario: Two panels share an asynchronous wireSource backed by an older agent that provides hold.seek without seekAck. Both last saw seek 0. A scrubs to 100 and B scrubs to 300 before either receives the first answer. Both requests use sequence 1. When the first hold reading reports 100 and seek 1, B drops its pending 300 and displays A's result until its own reply arrives. B should keep its optimistic position until its own seek is answered.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Clock.tsx
- size: design
- cause: legacy sequence numbers are allocated per viewer
- confidence: sure

## The history note offers stepping while the step button is disabled
- where: packages/panel/src/ui/Panel.tsx:219 (Notes)
- scenario: Hold a synced mix without a tape after the app sets the mix's own rate to 0, as in packages/panel/test/agent.test.ts. The agent reports canStep false and Clock disables step, but Notes says stepping is available while held. The note should reflect whether this held mix can step.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: note ignores stepping capability
- confidence: sure

## Touch interaction clears an outline still hovered by the mouse
- where: packages/panel/src/ui/Side.tsx:91 (Side)
- scenario: On a touchscreen laptop, keep the mouse over subject A and tap subject B. Touch pointer entry replaces A's outline with B's, and the touch pointer leave clears the outline even though the mouse remains over A. A's outline should persist or be restored when the touch ends.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Side.tsx
- size: function
- cause: row enter and leave share one slot across pointers
- confidence: sure

## A focusable host wrapper disables dragging the floating panel
- where: packages/panel/src/ui/place.ts:110 (usePlace)
- scenario: Render the public floating Panel inside a host container with tabIndex={0}. Press on the pill's name or an empty part of its top bar. closest() walks above the drag surface and finds the host's tabindex, so the drag is rejected. Interactive descendants in the drag surface should keep their pointer events while the surface itself remains draggable.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/place.ts
- size: line
- cause: interactive-target lookup escapes the drag surface
- confidence: sure

## Releasing the drag button can leave the panel attached to the mouse
- where: packages/panel/src/ui/place.ts:121 (usePlace)
- scenario: Start dragging with the left mouse button, press the right button without releasing the left, then release the left while keeping the right down. The mouse pointer stays active and emits no pointerup until its last button is released. Moving with just the right button down still moves the panel because onMove only checks the pointer ID. The drag should end when the initiating button is released.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/place.ts
- size: function
- cause: drag tracks the pointer but never checks its initiating button
- confidence: sure

## Files read
packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/Side.tsx
packages/panel/src/ui/place.ts
packages/panel/src/ui/state.ts
<!-- done: 8 findings, files read: 5 -->
