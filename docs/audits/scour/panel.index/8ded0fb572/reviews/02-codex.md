## A second wire subscriber misses the initial panel state
- where: packages/panel/src/wire.ts:44 (wireSource)
- scenario: Mount two panels using the same wire source, with the second mounting after the first receives its snapshot → the second misses the current mix selection, subjects, and other startup state until those events happen to be emitted again. Each new subscriber should receive the current state.
- evidence: read
- severity: medium
- fix: packages/panel/src/wire.ts
- size: design
- cause: snapshot handshake only on the first subscriber
- confidence: sure

## The public wire codec turns ordinary one-field objects into numbers
- where: packages/panel/src/wire.ts:24 (decode)
- scenario: Round-trip the ordinary data object `{ $n: "red" }` through the exported codec → the object becomes NaN. The number marker should preserve a real object with that shape, including when its value is one of the marker strings.
- evidence: read
- severity: low
- fix: packages/panel/src/wire.ts
- size: design
- cause: unescaped sentinel objects
- confidence: sure

## A failed mount leaves global history changed and can leave a host attached
- where: packages/panel/src/mount.tsx:35 (mount)
- scenario: A script in the document head calls mount before the body is parsed → appending the host throws after mount already installed its default history. With a body present, an existing sole mix whose subject label callback throws during the agent's initial pick also leaves the host attached. Neither call returns a disposer to restore the default or remove the host.
- evidence: read
- severity: medium
- fix: packages/panel/src/mount.tsx
- size: function
- cause: global history changed before fallible setup
- confidence: sure

## Marks inside the mix-time window disappear during a slow ramp to a stop
- where: packages/panel/src/marks.ts:18 (marksOf)
- scenario: At host time zero, ramp from rate 0.5 to zero over 100 seconds and announce a mark for host time 40 seconds → the clock will reach the mark 16 seconds into mix time, but the panel only asks for the next 30 seconds of host time because the mix stops before reaching the 30-second mix-time cap. The mark should be shown from the start of the ramp.
- evidence: read
- severity: medium
- fix: packages/panel/src/marks.ts
- size: function
- cause: fallback uses mix-time duration as a host-time limit
- confidence: sure

## Reversing a mix can place a past mark ahead of the playhead
- where: packages/panel/src/marks.ts:22 (marksOf)
- scenario: A mix with retained history runs at rate 1 through host time 1000 and has an announced mark at host time 900. Set its rate to -1 at 1000 → the drive's conversion extrapolates its new negative rate backward and places the mark at mix time 1100. The mark occurred at mix time 900 and should stay there.
- evidence: read
- severity: medium
- fix: packages/panel/src/marks.ts, src/engine/time/transport/transport.ts
- size: design
- cause: current drive extrapolated over historical host timestamps
- confidence: sure

## An explicit channel name can overwrite a nested numeric plot series
- where: packages/panel/src/pose.ts:11 (flatten)
- scenario: A pose has a vector channel `position` and a separate scalar channel named `position[0]` → both values go into the same record entry, so one series disappears and the visible value depends on channel order. The panel should retain both values.
- evidence: read
- severity: low
- fix: packages/panel/src/pose.ts
- size: function
- cause: unescaped path delimiters in flat keys
- confidence: sure

## The pose reader drops numeric leaves from supported nested object channels
- where: packages/panel/src/pose.ts:14 (flatten)
- scenario: A custom object-valued channel `transform` contains `{ translation: { local: { x: 10 } } }` → the panel stops traversing at `local` and never plots `x`. Numeric leaves in supported object values should be plotted.
- evidence: read
- severity: low
- fix: packages/panel/src/pose.ts
- size: function
- cause: fixed depth cutoff silently truncates values
- confidence: sure

## Serving over a wire that disconnects during the initial snapshot leaks its listener
- where: packages/panel/src/wire.ts:75 (serve)
- scenario: Start serving an agent over a runtime port that disconnects before the first synchronous snapshot send. The port's send throws → serve exits after installing its wire listener and before returning the disposer. The agent has also added the snapshot callback to its subscriber set, so later events can keep attempting to send on the dead port.
- evidence: read
- severity: medium
- fix: packages/panel/src/wire.ts, packages/panel/src/agent.ts
- size: function
- cause: synchronous initial send can throw before subscription setup returns cleanup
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

<!-- done: 8 findings, files read: 8 -->
