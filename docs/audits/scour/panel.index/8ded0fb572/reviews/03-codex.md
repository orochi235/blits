## A failed mount leaves its history default and can leave an empty host
- where: packages/panel/src/mount.tsx:59 (mount)
- scenario: Mount with one existing mix whose subject label callback throws when the agent picks it. The agent cleans itself up and rethrows, but mount has already appended the host and installed its default history. The caller gets no disposer. Calling before document.body exists also leaves the default installed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: no rollback for partial mount
- confidence: sure

## Flattened pose paths overwrite channels whose names contain dots or brackets
- where: packages/panel/src/pose.ts:8 (flatten)
- scenario: A pose with numeric channel "position[0]" and array channel "position" produces one "position[0]" series. The numeric channel and the array element overwrite one another according to channel order, so the panel cannot plot both values.
- evidence: read
- severity: low
- fix:
- size: design
- cause: unescaped flat path syntax
- confidence: sure

## The exported wire codec loses literal single-property objects named $n
- where: packages/panel/src/wire.ts:24 (decode)
- scenario: Round-trip a literal object such as { "$n": "red" } through encode and decode. The result is NaN. The public codec should preserve the object and its contents.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unescaped nonfinite-number sentinel
- confidence: sure

## Taking off the first default panel disables history for the second
- where: packages/panel/src/mount.tsx:32 (mount)
- scenario: With no app history, call mount() twice. The second panel uses the 10 s default already present. Dispose the first while leaving the second open, then create a mix. The disposer restores undefined and the new mix cannot be scrubbed back from the remaining panel.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inherited panel default has no remaining owner
- confidence: sure

## Marks in retained history disappear when the mix clock starts running backward
- where: packages/panel/src/marks.ts:17 (marksOf)
- scenario: On a mix with tape history at rate 1, sync from 0 to 1000 with an announced mark at host time 500, then set the rate to -1 at 1000. The lower mix-time bound maps to a future host timestamp under the reverse drive, so the query starts at host time 1000 and never sees the retained mark at 500. The mark should remain at mix time 500.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/time/transport/transport.ts
- size: design
- cause: using the current drive inverse for the historical search bound
- confidence: sure

## Reverse playback returns visible marks in descending plot time
- where: packages/panel/src/marks.ts:34 (marksOf)
- scenario: At host and mix time 1000 with enough history to run at -1, announce two marks for host times 1100 and 1200. Before the next sync, marksOf returns them at mix times 900 and 800 in that order, since mix.marks sorts by host time. The marks event promises earliest plot time first.
- evidence: read
- severity: low
- fix:
- size: line
- cause: host-time ordering reused after clock conversion
- confidence: sure

## A second wire subscriber misses the current mix and selection
- where: packages/panel/src/wire.ts:44 (wireSource.subscribe)
- scenario: Subscribe a panel and let it receive the attach snapshot. Then subscribe another panel or inspector to the same Source. The newcomer receives no mix list, picked state, or other snapshot fields until those fields happen to change, because the existing subscriber suppresses the hello request.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot request tied to the first subscriber only
- confidence: sure

## Refresh after a page replacement leaves the old plot samples in the viewer
- where: packages/panel/src/wire.ts:72 (serve)
- scenario: Keep a panel mounted while switching the wire to a replacement agent, then call refresh(). The new agent's subscription sends its mix and pick state without a samples reset. The viewer still has the old subject's sample store, and changing the picked state does not clear it. The replacement snapshot should clear the departed page's samples.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: hello snapshot omits the sample reset
- confidence: sure

## A synchronous refresh during the initial snapshot leaks a forwarding subscription
- where: packages/panel/src/wire.ts:68 (serve)
- scenario: On a synchronous in-memory Wire, let a viewer request refresh once from its first snapshot callback. The nested hello resubscribes before the outer source.subscribe has returned its cleanup. Both forwarders stay subscribed, and serve's disposer removes only the one whose unsubscribe was assigned last.
- evidence: read
- severity: low
- fix:
- size: function
- cause: synchronous snapshot reenters subscription setup
- confidence: sure

## Close still allows new wire subscriptions to send requests that cannot receive replies
- where: packages/panel/src/wire.ts:56 (wireSource.close)
- scenario: Close a shared wireSource as its owner unmounts, then a consumer with a pending mount subscribes using the same reference. subscribe adds the callback and sends hello after the wire listener was removed. The registration can never receive events and stays in the callback set until explicitly removed or closed again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: no closed state after listener teardown
- confidence: sure

## A nonnumeric frame cap disables both limits on retained samples
- where: packages/panel/src/store.ts:41 (Samples.push)
- scenario: Construct Samples(10000, Number(userSetting)) with a nonnumeric setting, then push steadily increasing frame times. Math.max returns NaN even when the age loop found expired frames, so the store keeps all frames forever. It should reject an invalid cap or retain samples within the time window.
- evidence: read
- severity: low
- fix:
- size: line
- cause: invalid cap poisons the combined eviction count
- confidence: sure

## Slow reverse playback can hide a future announcement inside the plot window
- where: packages/panel/src/marks.ts:18 (marksOf)
- scenario: At mix time 1000 with history back to 0, run at -0.01 and announce a mark 60 s ahead in host time. The drive places it at mix time 400, inside a 10 s plot window. Because the drive cannot reach the upper mix-time bound, marksOf uses a 30 s host-time cutoff and never sees the announcement.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mix-time cap reused as a fixed host-time fallback
- confidence: sure

## Deep numeric pose fields silently disappear from the flattened result
- where: packages/panel/src/pose.ts:14 (flatten)
- scenario: Call the exported flatten with { transform: { origin: { local: { x: 5 } } } }. Traversal stops at local and emits no transform.origin.local.x, even though the pose is acyclic and the documented result covers each numeric part.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed depth cutoff
- confidence: sure

## Flatten drops an own numeric field named __proto__
- where: packages/panel/src/pose.ts:8 (flatten)
- scenario: Pass flatten an object with an own enumerable numeric property named "__proto__", for example one constructed with a computed property name. Assignment on the default output invokes the inherited setter, which ignores a number, instead of adding a series key.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pose keys written to an object with inherited setters
- confidence: sure

## Files read
packages/panel/src/index.ts
packages/panel/src/marks.ts
packages/panel/src/mount.tsx
packages/panel/src/pose.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/styles.ts
packages/panel/src/wire.ts
<!-- done: 14 findings, files read: 8 -->
