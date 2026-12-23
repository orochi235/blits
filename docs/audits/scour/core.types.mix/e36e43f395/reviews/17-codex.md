## A mix can omit the host required by its patches
- where: src/types/mix.ts:39 (MixOptions.host)
- scenario: Define a typed host with a numeric scale and a patch that multiplies its phase by setting.host.scale. Construct mix<Item, Pose, Host>(kit) without options, cue that patch, sync and probe. The call typechecks and Setting.host is typed as Host, but cue passes undefined to the setting and the read throws. The host-typed construction path should require a host, or the callback type should expose its absence.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/lean.ts, src/types/patch.ts
- size: design
- cause: optional constructor host paired with a definite callback host
- confidence: sure

## Transport history exposes writable options for facilities created once
- where: src/types/transport.ts:106 (Transport.history)
- scenario: Build a transport with history but without a tape, then assign a tape maker to show.history.tape before attaching a mix. The assignment typechecks and subsequent reads of history report tape enabled, but show.tape remains undefined and the mix cannot seek back. Assigning a store has the same mismatch with the pager. Expose a read-only configuration and snapshot construction options so the reported configuration describes the facilities installed.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: readonly reference to aliased mutable construction options
- confidence: sure

## Prepared history can expire while mix time is paused
- where: src/types/transport.ts:75 (Transport.prepare)
- scenario: Pause a transport with a store, prepare an archived frame, and keep syncing while waiting for the user to confirm a scrub. Once host time advances more than history.ms, paging expires the preparation even though no mix time has passed. The documented lifetime tells the caller it can still seek without preparing again.
- evidence: read
- severity: medium
- fix: none
- size: line
- cause: documented expiry omits elapsed host time
- confidence: sure

## Blend documents one selector read even when an input changes between probes
- where: src/types/mix.ts:242 (Mix.blend)
- scenario: Set up a blend of two constant poses using level, probe a subject, set the level, and probe again before syncing. The second probe reads the selector again and returns the new blend. A caller relying on the documented per-frame selector reading expects both probes to use the original value. Document the input invalidation exception covered in test/engine/mix/signals/blend.test.ts.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: selector cache lifetime documented without its input revision
- confidence: sure

## Files read

src/types/mix.ts
src/types/transport.ts

<!-- done: 4 findings, files read: 2 -->
