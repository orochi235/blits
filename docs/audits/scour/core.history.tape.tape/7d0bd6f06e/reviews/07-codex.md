## A new branch can reuse stagger answers from a future the host left
- where: src/engine/history/tape/tape.ts:146 (forkStaggers)
- scenario: Follow the saved-stagger-branch test through the first branch, then drop and re-probe the subject on the new branch so it has a different saved delay. Seek back to the fork, select the original branch with switchBranch, and make a new drop before replaying any entry. The selected branch already has a saved journal, so forkStaggers skips detachment. The third branch can consume the second branch's pending delay when the host re-probes, instead of asking for a new delay.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: selected tape path assumed to own the active journal
- confidence: likely

## Projecting into a saved branch ignores its stagger answers
- where: src/engine/history/tape/tape.ts:397 (replay)
- scenario: In the saved-stagger-branch test, after selecting the saved drop branch and setting delay to 40, read the subject through project(100) before seeking there. The projected replay applies the drop to the copy but skips the branch journal restore. The copy therefore cannot obtain that branch's saved delay of 20 from the live journal. A real seek down the same branch makes the saved answer available.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: branch journals restored only for live replay
- confidence: sure

## A seek listener still runs after another listener unsubscribes it
- where: src/engine/history/tape/onseek.ts:43 (tell)
- scenario: Register two seek listeners on the same mix. The first calls the second listener's unsubscribe function to tear down its subscriber. During the next seek, the removed callback still runs because tell copied the array before dispatch. The unsubscribe should prevent the removed listener from being called after teardown.
- evidence: read
- severity: low
- fix:
- size: line
- cause: listener snapshot ignores removals during dispatch
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts

<!-- done: 3 findings, files read: 2 -->
