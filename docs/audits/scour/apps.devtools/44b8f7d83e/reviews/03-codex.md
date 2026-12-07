## A superseded attach can leave its relay port open indefinitely
- where: apps/devtools/src/pair.ts:144 (pair, attach)
- scenario: The relay port opens but no acknowledgement arrives. The user closes DevTools or the tab starts another attach while the same document is still alive. The pending port is never put in `page`, so neither path closes it. Its relay listener stays registered until the document or worker goes away.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: function
- cause: pending port has no teardown owner
- confidence: sure

## A slower superseded start can dispose the newer attach's agent
- where: apps/devtools/src/page.ts:19 (start)
- scenario: Two attaches target the same document, such as opening DevTools while the tab finishes loading. The earlier attach sends its start script first, but it executes after the newer one starts. The stale start disposes the new agent, then the stale worker continuation ends its own agent. The current attach is left without an agent even though its port can stay connected.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts, apps/devtools/src/page.ts
- size: design
- cause: agent replacement ignores attach order
- confidence: likely

## Attach waits indefinitely for a silent relay
- where: apps/devtools/src/pair.ts:144 (pair, attach)
- scenario: The relay port opens but the page agent does not acknowledge the token. An open port never triggers the disconnect failure handler, so the panel can sit blank on its initial attach or retain stale attached state on a reattach. It should report the failed handshake and release the port and agent.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: function
- cause: handshake has no deadline
- confidence: sure

## Loading the rest of an already attached document resets the inspector
- where: apps/devtools/src/pair.ts:193 (pair)
- scenario: A page creates its mixes while an image or other resource is still loading. The user opens the panel, attaches, and holds a mix. When the resource finishes, the tab's complete notification starts another attach to the same document. The old agent is disposed, releasing the hold and discarding the selection even though the inspected document never changed.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: function
- cause: load completion unconditionally replaces the current attachment
- confidence: sure

## A canceled reload leaves history controls stuck
- where: apps/devtools/src/pair.ts:45 (mark)
- scenario: On an edited page with a beforeunload confirmation, click Reload with history and choose to stay. The storage write has already happened, and location.reload() can return without throwing even though the navigation is canceled. No new document attaches and no refusal is sent, leaving the history button disabled and the mark out of step with the running page.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts, apps/devtools/src/status.ts
- size: design
- cause: reload request is treated as a confirmed navigation
- confidence: sure

## A throw while wiring the agent leaves it running without a teardown handle
- where: apps/devtools/src/page.ts:32 (start)
- scenario: A mix's subject-label callback succeeds when the agent initially picks the sole mix and throws on the next enumeration during serve's initial subscription. The start fails before assigning live. The worker's token cleanup then finds no agent, leaving its timer, registry and mix watchers, and the wire's message listener installed.
- evidence: read
- severity: low
- fix: apps/devtools/src/page.ts, packages/panel/src/wire.ts
- size: function
- cause: initial subscription can throw before both cleanup handles are captured
- confidence: sure

## Two panel connections can operate the same agent while both appear attached
- where: apps/devtools/src/page.ts:25 (start)
- scenario: Open two panel pages targeting the same inspected tab. The second replaces the first agent, but the first relay port stays open. Commands from the first panel still reach the new agent because the listener ignores the relay port id, and the relay sends the new agent's events to both panels. Either panel can change the other's selected mix or release its hold.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts, apps/devtools/src/relay.ts, apps/devtools/src/pair.ts
- size: design
- cause: agent ownership gates teardown only
- confidence: sure

## A disconnect during the handshake send can bypass attach cleanup
- where: apps/devtools/src/pair.ts:170 (pair, attach)
- scenario: Chrome returns a port but it is already disconnected when the worker posts the handshake, such as when the target document disappears during attachment. If postMessage throws, it escapes the attach's recovery path and rejects the fire-and-forget promise. The worker does not immediately report the failed attach or attempt token cleanup, relying on a subsequent disconnect notification or navigation.
- evidence: read
- severity: low
- fix: apps/devtools/src/pair.ts
- size: line
- cause: handshake send outside failure handler
- confidence: likely

## Files read

apps/devtools/src/devtools.ts
apps/devtools/src/link.ts
apps/devtools/src/names.ts
apps/devtools/src/page.ts
apps/devtools/src/pair.ts
apps/devtools/src/panel.css
apps/devtools/src/panel.tsx
apps/devtools/src/relay.ts
apps/devtools/src/start.ts
apps/devtools/src/status.ts
apps/devtools/src/worker.ts

<!-- done: 8 findings, files read: 11 -->
