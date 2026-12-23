## A second wired panel starts without the picked subject's plot history
- where: packages/panel/src/wire.ts:86 (wireSource)
- scenario: Open a second Panel against an already-subscribed wireSource while a held mix has a picked subject and a populated history. The first subscriber received the agent's reset and backfill, but the second gets only the cached non-sample events. While held it can remain blank, and after resuming it only accumulates new frames. Each panel should receive the current plot state when it subscribes.
- evidence: read
- severity: medium
- size: function
- cause: sample events excluded from snapshot replay
- confidence: sure

## A temporary snapshot send failure permanently disconnects a served wire
- where: packages/panel/src/wire.ts:155 (serve)
- scenario: Connect the documented string bridge, then have a refresh snapshot send throw during a temporary disconnect after serve has returned. The catch removes the command listener along with the subscription. Once the same bridge can deliver again, refresh sends another hello, but nobody receives it and the panel cannot reconnect through that Wire.
- evidence: read
- severity: medium
- size: function
- cause: refresh failure tears down the handshake listener
- confidence: sure

## Replacing mounted panels can retain every previous history default
- where: packages/panel/src/mount.tsx:33 (takeHistory)
- scenario: A host remounts debug tools by calling mount({ history: 10000 }) before disposing the prior panel so a history default is always installed. Each new default points to the previous default, and disposal of the prior panel only decrements its user count. Repeating this retains one old history object and metadata entry per replacement as long as the current panel stays mounted. The history stack should retain the live owners and the default that must be restored.
- evidence: read
- severity: low
- size: design
- cause: inactive defaults remain linked from the current default
- confidence: sure

## The mark plot misses announcements on the return leg of a reversing ramp
- where: packages/panel/src/marks.ts:20 (marksOf)
- scenario: With tape history, sync a mix at rate 1 and ramp to -1 over 160 seconds. The clock gains 40 seconds before turning. Announce a host mark 140 seconds into the ramp, where the clock is 17.5 seconds ahead of now and inside the plot's 30-second cap. The query ends at the first upward crossing of the cap and never sees the return-leg mark. Even widening the query alone would leave the inverse check at line 32 rejecting the second visit to that mix time.
- evidence: read
- severity: medium
- size: function
- cause: assumes the plot window has a single forward crossing
- confidence: sure

## A role-only probe overwrites the full pose in the panel
- where: packages/panel/src/samples.ts:16 (sampleOf)
- scenario: Use the documented probe(subject, out, { role }) side read for physics hand-back after a full probe of the same subject in that frame. The watcher in src/engine/mix/debug/tap.ts records both with the same subject and drops the probe options. sampleOf takes the last matching pose, so the panel shows the role in isolation as the subject's merged pose, even though it already has the merged read.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: line
- cause: side probes recorded as full-pose reads
- confidence: sure

## Files read

packages/panel/src/ids.ts
packages/panel/src/index.ts
packages/panel/src/marks.ts
packages/panel/src/mount.tsx
packages/panel/src/pose.ts
packages/panel/src/protocol.ts
packages/panel/src/samples.ts
packages/panel/src/store.ts
packages/panel/src/styles.ts
packages/panel/src/wire.ts

<!-- done: 5 findings, files read: 10 -->
