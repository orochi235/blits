import type { Light, StatusLights } from './lights';

/** Shows the connection state and flashes on messages until the returned function is called. */
export function watchSocket(socket: WebSocket, lights: StatusLights, light: Light): () => void {
  const listeners = new AbortController();
  const { signal } = listeners;
  socket.addEventListener('open', () => lights.show(light, 'success', false), { signal });
  socket.addEventListener(
    'close',
    ({ wasClean }) => lights.show(light, wasClean ? 'paused' : 'error', false),
    { signal },
  );
  socket.addEventListener('error', () => lights.show(light, 'error', false), { signal });
  socket.addEventListener('message', () => lights.flash(light), { signal });
  if (socket.readyState === WebSocket.OPEN) lights.show(light, 'success', false);
  return () => listeners.abort();
}
