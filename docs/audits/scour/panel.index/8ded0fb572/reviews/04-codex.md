## A stale wire unsubscribe removes a newer subscription for the same callback
- where: packages/panel/src/wire.ts:87 (wireSource)
- scenario: Subscribe a callback, call its cleanup, subscribe the same callback again, then call the first cleanup again. The new subscription loses all subsequent events. The old cleanup should only release the original registration.
- evidence: read
- severity: low
- size: function
- cause: Cleanup identifies registrations only by callback identity.
- confidence: sure

## Cached wire replay can overwrite a newer event delivered during subscription
- where: packages/panel/src/wire.ts:82 (wireSource)
- scenario: With an existing subscriber and cached circles state off, add a subscriber that sends `{ kind: 'circles', on: true }` when it receives its initial mixes event. On the synchronous wire used by the repository tests it receives circles on immediately, then the copied replay delivers circles off. Its last circles event should reflect the current state.
- evidence: read
- severity: medium
- size: function
- cause: The new listener receives live events while replaying a fixed snapshot.
- confidence: sure

## A ramp that turns the clock back hides marks on its return through the plot
- where: packages/panel/src/marks.ts:20 (marksOf)
- scenario: With taped history and current rate 2, ramp to -2 over 80 seconds and announce a mark 70 host seconds from now. The clock advances 40 seconds at the turn and reads only 17.5 seconds ahead at the mark. The mark belongs within the 30-second plot cap, but the host query ends at the first crossing of 30 seconds, before the turn, so it never finds the mark.
- evidence: read
- severity: medium
- size: function
- cause: The inverse of the upper plot bound covers only the first crossing of a nonmonotonic clock.
- confidence: sure

## Pulling a one-component vector without a kind changes its plot key
- where: packages/panel/src/pose.ts:114 (pulledPose)
- scenario: Use `vec(1, custom)` where the custom numeric channel supplies a rest and omits its optional kind. A probe of channel `position` yields an array and plots `position[0]`. Pulling the same channel into a numeric buffer gives width one and an undefined kind, so the panel plots the same component as `position`. Alternating the host read method splits one component's history across two plots.
- evidence: read
- severity: low
- fix: packages/panel/src/pose.ts, src/types/watch.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: Pulled pose shape is inferred from the optional kind label and width.
- confidence: sure

## A synchronous reply can reach later wire subscribers before the event that triggered it
- where: packages/panel/src/wire.ts:69 (wireSource)
- scenario: On the synchronous wire used by the repository tests, attach two subscribers. When the first sees circles on, have it send circles off immediately, for example to enforce its current preference. The second receives off during the nested delivery, then receives on when the original delivery resumes. It should receive on followed by off, matching both the connection's event order and the current setting.
- evidence: read
- severity: medium
- size: function
- cause: Nested deliveries run before the current broadcast finishes.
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

<!-- done: 5 findings, files read: 8 -->
