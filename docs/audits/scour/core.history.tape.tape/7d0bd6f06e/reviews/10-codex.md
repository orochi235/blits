## A host edit after switching branches can reuse the outgoing branch’s stagger answer
- where: src/engine/history/tape/tape.ts:146 (forkStaggers)
- scenario: Extend the saved stagger branch test with two futures that each drop and re-probe the same subject, recording delays of 20 and 30. From the second future, seek to the fork and select the first with `tape.switchBranch`. Before seeking or playing forward, make a third future with `m.call` that drops and re-probes the subject with a delay of 40. The selected first future already has a saved journal, so `forkStaggers` leaves the second future's queued answer in the live journal. The third future can take 30 instead of asking for 40.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: branch selection and live journal ownership are reconciled only during replay
- confidence: sure

## Projecting a saved branch looks up stagger answers from the previous branch
- where: src/engine/history/tape/tape.ts:397 (replay)
- scenario: In the saved stagger branch test, after selecting the old drop branch, use `m.project(100).probe(a)` before seeking forward. The projected drop plays, but the answer of 20 from the original drop and re-probe is still detached. The projected voice's delay lookup uses the live journal or the earlier subject record, so it can show a different phase from the live seek on the same branch.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts, src/engine/history/tape/copy.ts
- size: design
- cause: staged replay skips branch-specific stagger selection while copies still consult live journals
- confidence: sure

## Projection loses a mix’s resting read when another mix has the first late call in the frame
- where: src/engine/history/tape/tape.ts:451 (replay)
- scenario: Put the resting voice from the “reads a resting fade before a handle seek in a later paused frame” test on mix A of a shared transport. In the paused frame, probe A at rest and probe mix B, then make a late weight write on B before the late handle seek on A. Project from before that frame to after playback resumes. The pre-call stop enables rest settling only on B. On resumption both late entries replay in the same sequence without another stop, so A misses its rest before its handle seek changes its elapsed time.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts
- size: design
- cause: the frame’s first late stamp supplies read slots only for its own operation
- confidence: likely

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts

<!-- done: 3 findings, files read: 2 -->
