## One failed outline clear can strand the other pointer's hover
- where: packages/panel/src/ui/Side.tsx:54 (useOutline)
- scenario: A mouse hovers A, a pen then hovers B, and the agent's documented outline callback throws when asked to measure B after its element is removed. Unmount the panel while both hovers are recorded. Clearing the mouse entry redraws B and throws, so cleanup never clears the pen entry. The agent retains B and keeps following it after the panel is gone. Both entries should be cleared even if one redraw throws. The same early exit affects collapse and filtering in the loop at line 29.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first send failure aborts the remaining clears
- confidence: sure

## A wire refresh can lose the outline for a pointer that stays over its row
- where: packages/panel/src/ui/Side.tsx:38 (useOutline)
- scenario: A host renders Panel with wireSource over a synchronous Wire pair, as used by the panel tests. Hover a subject, replace the served agent, and call refresh without remounting Panel. The renewal and replacement snapshot arrive in one batch. If the replacement lists the same subject ID, React retains the keyed row under the pointer. The Source object also survives, so useOutline treats the hover as already sent. The replacement agent receives no outline until the pointer re-enters. The current hover should reach the new agent.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: outline attachment is keyed by source identity alone
- confidence: sure

## A lost collapse acknowledgment hides ownership of a later pick
- where: packages/panel/src/ui/arm.ts:59 (publish)
- scenario: Arm picking, collapse the panel, and let the page receive the named off while its reply is dropped. Reopen, toggle picking off to resync the button, and then arm again. Both new requests are acknowledged, but the old closing entry still deletes the viewer from owners. Collapse a second time and the panel sends no off, leaving the page intercepting clicks. A confirmed arm newer than the teardown should be owned and cleaned up on collapse.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: closing masks later arms without comparing request sequences
- confidence: sure

## A lost toggle reply can override all later confirmed toggle states
- where: packages/panel/src/ui/arm.ts:178 (heard)
- scenario: Use the delayed wire setup from outline.test.ts to drop the reply to circles on while delivering the command. Click again and deliver the acknowledgment to circles off. heard removes only the off, so the older on becomes the visible optimistic value again even though the page has confirmed off. The button stays pressed and subsequent clicks keep requesting off until renewal. A confirmed newer toggle should supersede earlier outstanding toggles of the same kind on the same source.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: acknowledging a newer request leaves obsolete optimistic requests active
- confidence: sure

## Subject names that differ near the end can be indistinguishable in the list
- where: packages/panel/src/ui/panel.css:197 (.bp-root .bp-item)
- scenario: Give two subjects labels such as “Main dashboard / Transaction approvals / Preview” and “Main dashboard / Transaction approvals / Published.” The sidebar is capped at 200 px, including when the window is enlarged, and both labels are clipped to the same prefix. Side supplies no full-label tooltip or other way to reveal the clipped text at the row. A user who reaches the list without knowing either suffix should be able to tell which subject each button picks.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Side.tsx
- size: line
- cause: permanent single-line truncation with no full-label disclosure
- confidence: sure

## Files read

packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/panel.css
packages/panel/src/ui/state.ts
<!-- done: 5 findings, files read: 4 -->
