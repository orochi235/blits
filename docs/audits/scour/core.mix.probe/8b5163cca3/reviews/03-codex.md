## Rest-only role probes let channel callbacks change the live mix
- where: src/engine/mix/probe.ts:22 (probe)
- scenario: After syncing a mix that has no role voices, probe a named role on a channel whose custom copy callback calls mix.touch(). The copy runs directly against the live mix at read depth zero, so touch succeeds. A regular probe of the same rest value rejects that mutation, as the read-callback rule requires.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: function
- cause: rest-only role fast path bypasses the read guard
- confidence: sure

## A callback's aside probe can replace the rest status of the last host pose
- where: src/engine/mix/probe.ts:72 (probe)
- scenario: On an awake mix, call atRest once to enable rest stamps, then probe a subject whose positive level signal yields a non-rest pose. Set the level to zero without syncing. Start a blend whose reduce callback probes the same subject and then calls atRest on it. The callback's probe is an aside and returns rest, but also overwrites the host probe's stamp. The atRest call answers true even though the last pose delivered to the host in this frame was non-rest.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts
- size: line
- cause: rest stamps are published even for aside reads
- confidence: sure

## Pre-sync probes permanently register transient primitive subjects for debugging
- where: src/engine/mix/probe.ts:70 (probe)
- scenario: A list UI reads into a reusable output object while its animation clock is deferred, probing each page by string row ID. Each distinct ID is stored in the early-read registry's strong Set even when no voice reaches it. Starting the clock or dropping those subjects leaves all those IDs in the registry for the lifetime of the mix.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/early-reads.ts, src/engine/lanes/pull/pull.ts
- size: design
- cause: unbounded primitive debug registry without a cleanup path
- confidence: sure

## Files read
src/engine/mix/aside.ts
src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts
src/engine/mix/sent-frames.ts
src/engine/mix/touch.ts

<!-- done: 3 findings, files read: 8 -->
