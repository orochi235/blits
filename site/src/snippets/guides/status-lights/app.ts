import type { QueryClient } from '@tanstack/react-query';

declare const jobs: HTMLElement;
declare const inbox: HTMLElement;
declare const queryClient: QueryClient;

// ---
import { css, mix, ticker } from '@msb235/blits';
import { hashKey } from '@tanstack/react-query';
import { createHistory } from '@weasel-js/history';
import { LIGHT, type Light, type LightPose, statusLights } from './lights';
import { watchQueries } from './queries';

const m = mix<Light, LightPose>(LIGHT, {
  name: 'status lights',
  history: { ms: 10_000, tape: createHistory },
});
const loop = ticker({ now: () => performance.now() });
const remove = loop.add(m);

const byQuery = new Map<string, Light>([
  [hashKey(['jobs']), { el: jobs }],
  [hashKey(['inbox']), { el: inbox }],
]);

const painted = ['--tint', '--gain', '--flash'];
const restore = [...new Set([jobs, inbox])].map((el) => {
  const saved = painted.map((name) => ({
    name,
    value: el.style.getPropertyValue(name),
    priority: el.style.getPropertyPriority(name),
  }));
  return () => {
    for (const { name, value, priority } of saved) el.style.setProperty(name, value, priority);
  };
});

const pose = m.pose();
const paint = () => {
  for (const light of byQuery.values()) {
    m.probe(light, pose);
    light.el.style.setProperty('--tint', css(pose.tint));
    light.el.style.setProperty('--gain', `${pose.gain}`);
    light.el.style.setProperty('--flash', `${pose.flash}`);
  }
};
const undraw = loop.after(paint);
// A seek shows at once, even while no frame runs.
const unseek = m.onSeek(paint);

m.sync(loop.now());
const lights = statusLights(m);
const unwatch = watchQueries(queryClient, lights, (query) => byQuery.get(hashKey(query.queryKey)));

// When the view unmounts, detach it from the shared client and stop its mix.
export function stop() {
  unwatch();
  undraw();
  unseek();
  remove();
  m.close();
  for (const reset of restore.splice(0)) reset();
  byQuery.clear();
}
