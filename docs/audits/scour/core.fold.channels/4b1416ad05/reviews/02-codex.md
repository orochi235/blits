## Standalone fold returns replacement objects that share arrays with the input delta
- where: src/engine/fold/stack.ts:46 (fold)
- scenario: Fold one delta such as { path: { points: [[0, 0], [1, 1]] } } through last<{ points: number[][] }>(). Updating the first point through the returned pose also changes the delta because first() returns the entire plain object by reference. The standalone fold documentation in docs/schema.html promises that the pose shares no array with its deltas or kit.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts, src/engine/fold/fold.ts
- size: function
- cause: the first contribution copies only top-level indexed values
- confidence: sure

## A cached in-place lerp ignores a later change to the channel's interpolation
- where: src/engine/fold/channels.ts:30 (lerpInto)
- scenario: Create a mix with vec(2, sum()) and lanes disabled, then give the vector a quadratic lerp before cueing two equally weighted voices in the same role, writing [0, 0] and [8, 8]. The mix cached the stock in-place function at construction, so the role uses [4, 4] instead of [2, 2]. The same stale shortcut occurs when a vec embeds a wide member and that member's lerp is customized after building the outer vec.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts, src/engine/fold/roles/rolefold.ts, src/engine/mix/mixer.ts, src/engine/fold/vec/vecwide.ts
- size: design
- cause: the in-place function's callback identities are checked when acquired and never when reused
- confidence: sure

## Standalone fold types a replacement field as present even when it omits the field
- where: src/engine/fold/stack.ts:18 (fold)
- scenario: With type Pose = { label: string }, kit<Pose>({ label: last<string>() }) and fold<Pose>(channels, [{ label: 'ready' }], [0]) both type-check. The result is {}, but the return type permits pose.label.toUpperCase(), which throws. The API should catch the required replacement field or reflect its possible absence in the result.
- evidence: read
- severity: low
- fix: src/engine/fold/channels.ts, src/types/channel.ts
- size: design
- cause: the return type equates the kit's declared pose with the fields a fold can emit
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/stack.ts
src/engine/fold/weigh.ts

<!-- done: 3 findings, files read: 3 -->
