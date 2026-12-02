import { css, mix, ticker } from '@msb235/blits';
import { hashKey, type QueryClient } from '@tanstack/react-query';
import { LIGHT, type Light, type LightPose, statusLights } from './lights';
import { watchQueries } from './queries';

declare const jobs: HTMLElement;
declare const inbox: HTMLElement;
declare const queryClient: QueryClient;
// ---
const m = mix<Light, LightPose>(LIGHT, { name: 'status lights' });
const loop = ticker({ now: () => performance.now() });
loop.add(m);

const byQuery = new Map<string, Light>([
  [hashKey(['jobs']), { el: jobs }],
  [hashKey(['inbox']), { el: inbox }],
]);

const pose = m.pose();
loop.after(() => {
  for (const light of byQuery.values()) {
    m.probe(light, pose);
    light.el.style.background = css(pose.tint);
    light.el.style.opacity = `${pose.gain}`;
    light.el.style.setProperty('--flash', `${pose.flash}`);
  }
});

m.sync(loop.now());
const lights = statusLights(m);
watchQueries(
  queryClient,
  lights,
  (query) => byQuery.get(query.queryHash),
  () => m.sync(loop.now()),
);
