import type { Light, StatusLights } from './lights';

/** Shows the connection state and flashes on messages until the returned function is called. */
export function watchSocket(
  socket: WebSocket,
  lights: Pick<StatusLights, 'show' | 'flash'>,
  light: Light,
): () => void {
  const listeners = new AbortController();
  const { signal } = listeners;
  socket.addEventListener('open', () => lights.show(light, 'success', false), { signal });
  socket.addEventListener(
    'close',
    ({ wasClean, code }) =>
      lights.show(
        light,
        wasClean && (code === 1000 || code === 1001 || code === 1005) ? 'paused' : 'error',
        false,
      ),
    { signal },
  );
  socket.addEventListener('error', () => lights.show(light, 'error', false), { signal });
  socket.addEventListener('message', () => lights.flash(light), { signal });
  const state = socket.readyState;
  lights.show(
    light,
    state === WebSocket.OPEN ? 'success' : state === WebSocket.CONNECTING ? 'pending' : 'paused',
    false,
  );
  return () => listeners.abort();
}
