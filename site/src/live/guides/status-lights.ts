import { css, type Handle, mix, patch } from '@msb235/blits';
import { hashKey, onlineManager, type Query, QueryClient } from '@tanstack/react-query';
import {
  LIGHT,
  type Light,
  type LightPose,
  statusLights,
} from '../../snippets/guides/status-lights/lights';
import { watchQueries } from '../../snippets/guides/status-lights/queries';
import { demo } from '../demo';
import { frameTime, hasFuture } from '../loop';
import { recordedControls } from '../play';

/** The queries, and how long the pretend server takes over each, ms of mix time. */
const QUERIES = [
  { name: 'jobs', wait: 1800 },
  { name: 'inbox', wait: 700 },
  { name: 'builds', wait: 3200 },
] as const;

/** A status in words. It writes no channel, and is cued frozen, so the mix can sleep under it. */
const status = patch<Light, LightPose>(1, () => ({}), { writes: [] });

interface Request {
  press: Handle<Light>;
  reply?: Handle<Light>;
  delivered: boolean;
}

function button(label: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  return b;
}

export default demo((d) => {
  const { root } = d;
  const rig = document.createElement('div');
  rig.className = 'rig';
  const list = document.createElement('div');
  list.className = 'status-list';
  const row = document.createElement('div');
  row.className = 'rig-row';
  const failing = button('Replies fail');
  const offline = button('Offline');
  failing.ariaPressed = 'false';
  row.append(failing, offline);
  rig.append(list, row);
  root.append(rig);
  d.stops(() => rig.remove());

  const names = new Map<Light, string>();
  const m = mix<Light, LightPose>(
    LIGHT,
    d.options('status lights', { labelOf: (l: Light) => names.get(l) }),
  );
  d.closes(m);
  m.sync(frameTime());

  const client = new QueryClient();
  const byQuery = new Map<string, Light>();
  const states = new Map<string, HTMLElement>();
  const booker = m.book<() => void>({
    clock: () => performance.now(),
    ahead: 0,
    late: Number.POSITIVE_INFINITY,
    tag: 'reply',
    take: (item) => {
      if ('hit' in item) item.event();
      return undefined;
    },
  });
  d.stops(() => booker.cancel());
  let fails = false;
  const pending = new Map<string, Request>();
  const life = { stopped: false };
  const controls = recordedControls(d, m);
  const cancel = (name: string, request: Request) => {
    if (pending.get(name) === request && !request.delivered)
      return client.cancelQueries({ queryKey: [name], exact: true });
  };
  // A new cue may cut off parked presses whose old handles have no further frames.
  const discard = () => {
    for (const [name, request] of pending)
      if (request.press.state === 'done' || request.reply?.state === 'done')
        void cancel(name, request);
  };
  const fetchIt = (name: string, wait: number) => {
    if (life.stopped || controls.locked()) return;
    const older = pending.get(name);
    if (older !== undefined) {
      if (m.voices('request').includes(older.press)) return;
      const canceled = cancel(name, older);
      if (canceled !== undefined)
        void canceled.then(() => {
          fetchIt(name, wait);
          d.repaint();
        });
      return;
    }

    const press = m.cue({
      patch: status,
      subjects: [],
      freeze: 'after',
      name: `Fetch ${name}`,
      tags: ['request'],
    });
    const request: Request = { press, delivered: false };
    pending.set(name, request);
    discard();
    void client
      .fetchQuery({
        queryKey: [name],
        retry: false,
        gcTime: Number.POSITIVE_INFINITY,
        queryFn: ({ signal }) =>
          new Promise<number>((resolve, reject) => {
            let unwait: (() => void) | undefined;
            const abort = () => {
              unwait?.();
              reject(signal.reason);
            };
            const send = () => {
              if (pending.get(name) !== request || request.delivered || signal.aborted) {
                if (!hasFuture(m)) {
                  const query = client.getQueryCache().find({ queryKey: [name] });
                  if (query !== undefined) refreshStatus(query);
                }
                return;
              }
              request.delivered = true;
              signal.removeEventListener('abort', abort);
              if (fails) reject(new Error('the server said no'));
              else resolve(m.now);
            };
            signal.addEventListener('abort', abort, { once: true });
            unwait = controls.whenUnlocked(() => {
              if (signal.aborted || life.stopped) return;
              const reply = m.cue({
                patch: patch<Light, LightPose>(wait + 1, () => ({}), { writes: [] }),
                subjects: [],
                start: m.timestamp,
                tags: ['reply'],
                name: `${name} reply`,
                hits: [{ at: wait, event: send }],
              });
              request.reply = reply;
              void reply.done.then(() => cancel(name, request));
              discard();
            });
          }),
      })
      .catch(() => {})
      .finally(() => {
        if (pending.get(name) !== request) return;
        pending.delete(name);
        if (!life.stopped)
          controls.whenUnlocked(() => {
            if (m.voices('request').includes(press)) press.fade({ over: 0 });
          });
      });
  };

  for (const { name, wait } of QUERIES) {
    const line = document.createElement('div');
    line.className = 'status-row';
    const el = document.createElement('span');
    el.className = 'status-light';
    const label = document.createElement('span');
    label.textContent = name;
    const state = document.createElement('span');
    state.className = 'status-state';
    const fetcher = button('Fetch');
    fetcher.setAttribute('aria-label', `Fetch ${name}`);
    controls.on(fetcher, 'click', () => fetchIt(name, wait));
    const actions = document.createElement('span');
    actions.className = 'rig-row';
    actions.append(fetcher);
    line.append(el, label, state, actions);
    list.append(line);
    const light: Light = { el };
    names.set(light, name);
    byQuery.set(hashKey([name]), light);
    states.set(hashKey([name]), state);
  }

  const lights = statusLights(m);
  const dirty = new Set<Query>();
  const mayShow = (query: Query) => {
    if (!controls.locked()) return true;
    dirty.add(query);
    controls.whenUnlocked(flushStatus);
    return false;
  };
  const queryWatch = watchQueries(
    client,
    lights,
    (query) => byQuery.get(hashKey(query.queryKey)),
    mayShow,
  );
  d.stops(queryWatch);
  function refreshStatus(query: Query) {
    queryWatch.refresh(query);
    showStatus(query);
  }
  function flushStatus() {
    for (const query of dirty) refreshStatus(query);
    dirty.clear();
  }
  // Each status is a voice that draws nothing and plays until the next one, so a seek back puts the
  // text back with the light.
  const said = new WeakMap<Handle<Light>, string>();
  const saying = (key: string) =>
    m.voices(`state:${key}`).findLast((voice) => voice.state !== 'fading');
  const showStatus = (query: Query) => {
    const key = hashKey(query.queryKey);
    if (!states.has(key)) return;
    const text = `${query.state.status}, ${query.state.fetchStatus}`;
    const last = saying(key);
    if (last !== undefined && said.get(last) === text) return;
    last?.fade({ over: 0 });
    const voice = m.cue({
      patch: status,
      subjects: [],
      freeze: 'after',
      name: text,
      tags: [`state:${key}`],
    });
    said.set(voice, text);
  };
  d.stops(
    client.getQueryCache().subscribe(({ query }) => {
      if (mayShow(query)) showStatus(query);
    }),
  );

  d.on(failing, 'click', () => {
    fails = !fails;
    failing.ariaPressed = String(fails);
  });
  // A mounted client carries on the fetches that waited while offline.
  client.mount();
  const showOnline = (online: boolean) => {
    offline.ariaPressed = String(!online);
  };
  showOnline(onlineManager.isOnline());
  // The setting this demo changed, to put back. Every demo and the browser share the manager, so a
  // change made elsewhere since is left alone.
  let before: boolean | undefined;
  d.stops(
    onlineManager.subscribe((online) => {
      before = undefined;
      showOnline(online);
    }),
  );
  controls.on(offline, 'click', () => {
    const was = before ?? onlineManager.isOnline();
    onlineManager.setOnline(!onlineManager.isOnline());
    before = was;
  });
  d.stops(() => {
    life.stopped = true;
    client.unmount();
    client.clear();
    if (before !== undefined) onlineManager.setOnline(before);
  });

  const pose = m.pose();
  d.frame(
    m,
    (now) => m.sync(now),
    () => {
      controls.paint();
      for (const [key, el] of states) {
        const voice = saying(key);
        const text = (voice && said.get(voice)) ?? 'not fetched';
        if (el.textContent !== text) el.textContent = text;
      }
      for (const light of byQuery.values()) {
        const { el } = light;
        m.probe(light, pose);
        el.style.setProperty('--tint', css(pose.tint));
        el.style.setProperty('--gain', `${pose.gain}`);
        el.style.setProperty('--flash', `${pose.flash}`);
      }
    },
    { sleep: () => !hasFuture(m) },
  );

  for (const { name, wait } of QUERIES) fetchIt(name, wait);
});
