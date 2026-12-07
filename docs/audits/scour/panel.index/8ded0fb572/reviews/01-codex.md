## A failed mount leaves the default history installed and can leave a panel host in the DOM
- where: packages/panel/src/mount.tsx:59 (mount)
- scenario: Mount with one already watched mix whose subject label callback throws during the agent's initial pick. The host has already been appended and the default history installed. The agent cleans up its own hooks and rethrows, and mount never returns a disposer for its host or history. Mounting before document.body exists likewise leaves the changed history behind.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mount has no rollback on setup failure
- confidence: sure

## The wire codec changes ordinary records that look like its number marker
- where: packages/panel/src/wire.ts:22 (decode)
- scenario: A caller of the exported codec round-trips { $n: "123" }. Encoding emits the record unchanged, then decoding replaces the entire record with 123. A literal { $n: "NaN" } is indistinguishable from the encoding of NaN.
- evidence: read
- severity: low
- fix:
- size: design
- cause: special-number marker collides with unescaped records
- confidence: sure

## A second wire subscriber misses the current state
- where: packages/panel/src/wire.ts:42 (wireSource)
- scenario: Subscribe a panel over the wire, let the initial state arrive, then subscribe a second panel to the same Source while the first stays mounted. The second sees no initial mixes or selection and can remain empty while the selection is unchanged. Direct agent subscribers each get the current state upon subscribing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the first subscriber requests a snapshot and the adapter caches none
- confidence: sure

## A synchronous refresh can leave a second page subscription active after teardown
- where: packages/panel/src/wire.ts:68 (serve)
- scenario: Join two Wire ends with synchronous delivery, as in the wire tests. Have a panel subscriber call refresh once when it gets the first snapshot event. While serve is still inside source.subscribe, hello reenters listen before off has been assigned. Both subscriptions register, and the inner cleanup is overwritten when the outer subscribe returns. Subsequent events arrive twice, and stopping serve leaves one forwarding callback installed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subscription cleanup is assigned after reentrant snapshot delivery
- confidence: sure

## A slow ramp to a pause hides marks that are within the plot's mix-time range
- where: packages/panel/src/marks.ts:18 (marksOf)
- scenario: With a mix running at 0.1, ramp to zero over 100,000 host ms and announce a mark 40,000 host ms ahead. The mark maps to 3,200 mix ms ahead and the clock is still moving there. The inverse for 30,000 mix ms ahead is infinite because the ramp only advances 5,000 mix ms in total. The host-time fallback queries just 30,000 host ms ahead, so the mark is never considered on that frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix-time cap reused as a host-time cutoff
- confidence: sure

## Paths containing dots or brackets overwrite other pose values
- where: packages/panel/src/pose.ts:15 (flatten)
- scenario: Flatten { "position[0]": 5, position: [9] }, or read a pose with both a channel named "at.x" and an affine channel named "at". The literal name and the generated component path share one record key. One value disappears and the surviving value depends on traversal order.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: literal field names and generated path segments share an unescaped key space
- confidence: sure

## Pose fields deeper than three segments vanish from plots
- where: packages/panel/src/pose.ts:14 (flatten)
- scenario: A custom channel holds a pose value shaped like { transform: { offset: { x: 5 } } } under a field named "body". readPose starts flattening "body" at depth 1. It reaches the "body.transform.offset" object at depth 3 and stops before reading x, leaving the channel out of the sample.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed depth limit silently truncates acyclic values
- confidence: sure

## A pose field named __proto__ is dropped
- where: packages/panel/src/pose.ts:46 (readPose)
- scenario: Read a pose with an own computed color field ["__proto__"] and a matching color channel. Assigning the CSS color array to colors["__proto__"] on a plain object changes the record's prototype instead of creating an own field, so Samples.series never sees that channel. The numeric form is also lost when flatten writes a number to the inherited setter.
- evidence: read
- severity: low
- fix:
- size: function
- cause: data-derived keys written to ordinary object prototypes
- confidence: sure

## Reverse playback returns marks in descending plot time
- where: packages/panel/src/marks.ts:34 (marksOf)
- scenario: With enough recorded history, at mix time 1,000 set the rate to -1 and have two announcements pinned 10 and 20 host ms after the current timestamp. Both fall within the history window and pass the inverse check. The core lists them in host timestamp order, so the panel emits positions 990 then 980, although the marks event promises earliest plot time first.
- evidence: read
- severity: low
- fix:
- size: line
- cause: host timestamp order preserved after a decreasing clock conversion
- confidence: sure

## Refresh can leave plot samples from the previous page
- where: packages/panel/src/wire.ts:53 (wireSource.refresh)
- scenario: Keep a Panel mounted across replacement of its page-side agent. The new agent already has a picked subject, and the new mix shares a plotted channel with the old mix. The hello resubscribes to the new agent, whose snapshot updates the pick but sends no samples reset. When the new page sends a sample later than the last old sample, the plot keeps and can display both pages' points together.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: refresh snapshot omits sample reset and backfill
- confidence: sure

## A non-object JSON message throws in both wire receivers
- where: packages/panel/src/wire.ts:39 (wireSource), packages/panel/src/wire.ts:72 (serve)
- scenario: A wrapper on a shared wire sends the valid JSON control payload "null". The decoder returns null and the receiver applies the in operator to it, throwing from the message listener. On a synchronous wire that exception also escapes the sender.
- evidence: read
- severity: low
- fix:
- size: function
- cause: decoded envelope used without checking its type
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

<!-- done: 11 findings, files read: 8 -->
