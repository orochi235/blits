## Watching bypasses a host's existing probe wrapper and removes wrappers installed during the watch
- where: src/engine/mix/debug/tap.ts:165 (tap), src/engine/mix/debug/tap.ts:104 (swap)
- scenario: Install a probe wrapper that throws for a selected emitter, as packages/quarks/test/source.test.ts does, then start watching. The tapped method calls the prototype directly, so the wrapped error path no longer runs. If the host installs its wrapper during the watch, stopping the watch instead overwrites it. A tap can preserve the host's wrappers while still swapping methods for watched mixes only.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/mix/mixer.ts
- size: design
- cause: instrumentation replaces own methods and restores them unconditionally
- confidence: sure

## A booking canceled by a replayed drop can change the held clock immediately
- where: src/engine/mix/debug/hold.ts:51 (defer)
- scenario: Record a transport member's drop at 100 while another member stays on. The dropped member has a booker for a hit at 110 whose cancel callback writes the transport rate when enabled. Take a hold after the drop, seek back to 50 to restore the member, and step to 95 so its booker schedules the hit again. Enable the callback and step past 100. The tape replays the drop and Transport.unbook marks the cancel callback as host code, but defer returns false while replaying. The callback's rate write executes immediately inside the replay and can change where the step lands. The write should wait for free, like the same cancel callback during an ordinary held seek.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: replay bypass also applies to host callbacks invoked by replay
- confidence: sure

## A registry listener can run after another listener unsubscribes it
- where: src/engine/mix/debug/watch.ts:91 (tell)
- scenario: Register a listener that closes a debugger view and calls that view's Registry.on unsubscribe, then register the view's listener. Creating a mix calls the teardown listener first. The view's listener still runs for that add because it is in the dispatch snapshot, and can touch the view just torn down. The unsubscribe should stop delivery immediately, as it does for frame watchers.
- evidence: read
- severity: low
- fix:
- size: line
- cause: snapshotted subscribers are invoked without checking whether they remain registered
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 3 findings, files read: 4 -->
