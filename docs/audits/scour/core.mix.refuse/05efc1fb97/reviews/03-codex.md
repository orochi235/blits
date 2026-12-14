## A held grid pose shares custom mutable channel values with the first probe's output
- where: src/engine/mix/held-poses.ts:65 (HeldPoses.hold)
- scenario: Use a gridded mix with a general-path voice and an in-place custom channel with a class-valued pose and a channel.copy method, as in the custom Point channel in test/rest.test.ts. Probe once, then edit the returned Point and probe again in the same grid frame. hold uses the generic copy helper, which returns the original Point. The next probe copies the already edited Point out of the cache and returns an edited value instead of the folded value.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cache storage bypasses the channel's copy method
- confidence: sure

## A role probe can return a rest pose outside the kit's bounds
- where: src/engine/mix/probe.ts:81 (roleOf)
- scenario: Use a numeric channel with rest 0 and bounds [1, 10], then probe with { role: 'preview' } before any role is cued. The early return gives 0. A full probe clamps that rest to 1, and the same role probe clamps it to 1 once an unrelated role is present and the subject has a chain.
- evidence: read
- severity: low
- fix:
- size: line
- cause: early return skips the bounds pass
- confidence: sure

## Gain changes the mix of a mean when a voice's raw weight exceeds one
- where: src/engine/mix/hosts.ts:140 (laneHost.envelope)
- scenario: Cue two constant voices on a mean channel with values 2 and 6 and finite weights 2 and 1, which cue accepts. At gain 1 both effective weights clamp to 1 and the result is 4. At gain 0.5 the lane envelope puts gain before the clamp, so the weights become 1 and 0.5 and the result becomes 10/3. The gain contract says it scales both voice weights alike and preserves the mean.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/lanes/keys/fill.ts, src/engine/lanes/crowd/crowd.ts
- size: design
- cause: gain applied before weight saturation
- confidence: sure

## Gain writes change a mix after it has been dropped from the transport
- where: src/engine/mix/gain.ts:12 (setGain)
- scenario: Probe an active voice on a mix attached to a shared transport, drop the mix, then write mix.gain = 0.5 through the retained Mix. The setter accepts the write and invalidates the frame, so probes can read a different pose from the one at the drop. Transport.drop promises that the mix takes no more calls and reads as it stood at the drop.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing attachment check
- confidence: sure

## Probing one role advances unrelated patches and queues their events
- where: src/engine/mix/probe.ts:83 (roleOf)
- scenario: Use lanes: false and cue a hand role alongside an unrelated stateful patch whose step calls setting.send, as the Setting API documents. After a sync that moves time, probe only the hand role for an already met subject, then drain events. The unrelated patch has stepped and queued its event because foldRoles calls read on every voice before filtering the outputs by role. The isolated read should leave the unrelated patch's state and event queue for the full probe.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts
- size: function
- cause: role filter runs after live voice reads
- confidence: sure

## Files read

src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts
<!-- done: 5 findings, files read: 5 -->
