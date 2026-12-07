## A lost handshake leaves the panel waiting indefinitely

- where: apps/devtools/src/pair.ts:164 (attach)
- scenario: The relay port opens but the page never returns the token acknowledgement, for example after the page's own message handling stops delivery of the token event. The port remains open, so the panel receives neither an attached nor an unreachable status and waits until a later navigation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: handshake has no deadline
- confidence: sure

## Closing the panel before acknowledgement can leave the page agent running

- where: apps/devtools/src/pair.ts:193 (pair)
- scenario: Close DevTools after the worker sends its token but before the tab delivers an acknowledgement. The disconnect handler only closes the acknowledged port stored in page. If acknowledgement is lost, the pending port stays open and the page agent and its listeners survive closing DevTools. A replacement attach likewise has no reference with which to close an older pending port.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending attach port is untracked
- confidence: sure

## Losing the tab port during the initial send can reject the attach without cleanup

- where: apps/devtools/src/pair.ts:170 (attach)
- scenario: The inspected document navigates as the worker opens its relay port. If the handshake send throws because the port is already disconnected, the exception escapes the async attach. Its callers discard the promise, so this path reports no status and never requests token-scoped cleanup unless a separate disconnect callback arrives.
- evidence: read
- severity: low
- fix:
- size: line
- cause: handshake send outside failure handler
- confidence: likely

## Cancelling a page's reload prompt leaves the history button disabled

- where: apps/devtools/src/pair.ts:184 (pair)
- scenario: On a page with unsaved edits and a beforeunload confirmation, click Reload with history and cancel the reload. location.reload() returns without throwing, so the mark remains set, but the current document keeps running without the requested history. No replacement attach or refusal arrives, leaving the history button disabled in the current panel.
- evidence: read
- severity: medium
- fix: apps/devtools/src/status.ts
- size: design
- cause: reload request treated as completed navigation
- confidence: sure

## Reattaching to a document can silently drop commands while the panel still shows it as attached

- where: apps/devtools/src/pair.ts:92 (attach)
- scenario: Open the panel on a document that can already be inspected while a slow resource keeps it loading. When the tab reaches complete, the worker disconnects the existing port and clears page before the replacement handshake. A pause or step pressed during the new attach is silently dropped by the optional send while the old panel remains visible and enabled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacing an active port without publishing the state transition
- confidence: sure

## A superseded panel still controls the replacement agent

- where: apps/devtools/src/page.ts:25 (start)
- scenario: Two panel connections overlap on the same document and the newer start replaces the original agent. The original panel port remains acknowledged. Its commands still reach the new agent because the page wire accepts down messages from either relay port, and the relay sends the new agent's output to both.
- evidence: read
- severity: medium
- fix: apps/devtools/src/relay.ts, apps/devtools/src/pair.ts
- size: design
- cause: ownership checked for disconnect but omitted from protocol traffic
- confidence: sure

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

<!-- done: 6 findings, files read: 11 -->
