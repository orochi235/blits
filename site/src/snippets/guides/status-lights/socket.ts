import type { Light, StatusLights } from './lights';

declare const lights: StatusLights;
declare const light: Light;
declare const socket: WebSocket;
// ---
socket.addEventListener('open', () => lights.show(light, 'success', false));
socket.addEventListener('close', () => lights.show(light, 'paused', false));
socket.addEventListener('error', () => lights.show(light, 'error', false));
socket.addEventListener('message', () => lights.flash(light));
