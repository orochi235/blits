import type { Mix, Ticker } from '@msb235/blits';
import type { Light, LightPose, StatusLights } from './lights';

declare const m: Mix<Light, LightPose>;
declare const loop: Ticker;
declare const lights: StatusLights;
declare const light: Light;
declare const socket: WebSocket;
// ---
const change = (fn: () => void) => {
  m.sync(loop.now());
  fn();
};

socket.addEventListener('open', () => change(() => lights.show(light, 'success', false)));
socket.addEventListener('close', () => change(() => lights.show(light, 'paused', false)));
socket.addEventListener('error', () => change(() => lights.show(light, 'error', false)));
socket.addEventListener('message', () => change(() => lights.flash(light)));
