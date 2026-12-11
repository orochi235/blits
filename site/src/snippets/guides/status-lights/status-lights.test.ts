// @vitest-environment happy-dom
import { css, mix, oklab, watched } from '@msb235/blits';
import { QueryClient } from '@tanstack/react-query';
import { createHistory } from '@weasel-js/history';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../../../live/test-clock';
import { LIGHT, type Light, type LightPose, statusLights } from './lights';
import { watchQueries } from './queries';
import { watchSocket } from './socket';

const light = (): Light => ({ el: document.createElement('span') });

function make() {
  const m = mix<Light, LightPose>(LIGHT, { history: { ms: 1000, tape: createHistory } });
  m.sync(0);
  return { m, lights: statusLights(m) };
}

it('sets the listing’s shared tint and follows the key when the cache uses a custom hash', async () => {
  const undo = fakeClock();
  const jobs = light().el;
  const inbox = light().el;
  const client = new QueryClient({
    defaultOptions: { queries: { queryKeyHashFn: (key) => String(key[0]), gcTime: Infinity } },
  });
  vi.stubGlobal('jobs', jobs);
  vi.stubGlobal('inbox', inbox);
  vi.stubGlobal('queryClient', client);
  let stop: (() => void) | undefined;
  try {
    ({ stop } = await import('./app'));
    const mix = watched()
      .entries()
      .find((entry) => entry.name === 'status lights')?.mix;
    if (mix === undefined) throw new Error('missing status lights mix');
    expect.soft(mix.tape).toBeDefined();
    await vi.advanceTimersByTimeAsync(300);
    let complete!: (value: string) => void;
    const reply = new Promise<string>((resolve) => {
      complete = resolve;
    });
    const request = client.fetchQuery({ queryKey: ['jobs'], queryFn: () => reply });
    expect.soft(mix.voices('busy:0')).toHaveLength(1);
    complete('done');
    await request;
    await vi.advanceTimersByTimeAsync(300);
    expect.soft(jobs.style.getPropertyValue('--tint')).toBe(css(oklab(0x2fb86a)));
    expect.soft(inbox.style.getPropertyValue('--tint')).toBe(css(oklab(0x8a94a3)));
    expect.soft(Number(jobs.style.getPropertyValue('--flash'))).toBeGreaterThan(0);
    if (mix.tape !== undefined) {
      const at = mix.now;
      mix.seek(at - 50);
      expect(mix.now).toBeCloseTo(at - 50);
    } else stop = () => mix.close();
  } finally {
    stop?.();
    client.clear();
    vi.unstubAllGlobals();
    undo();
  }
});

it('changes pulsing without restarting the existing tint transition', () => {
  const { m, lights } = make();
  const item = light();
  try {
    m.probe(item);
    lights.show(item, 'success', false);
    m.sync(100);
    m.probe(item);
    lights.show(item, 'success', true);
    m.sync(250);
    expect(css(m.probe(item).tint)).toBe(css(oklab(0x2fb86a)));
  } finally {
    m.close();
  }
});

it('uses the restored pulse after a seek and stops it on an idle update', () => {
  const { m, lights } = make();
  const item = light();
  try {
    m.sync(50);
    lights.show(item, 'pending', true);
    m.sync(100);
    m.sync(200);
    lights.show(item, 'success', false);
    m.sync(500);
    expect(m.voices('busy:0')).toHaveLength(0);
    m.seek(100);
    const [restored] = m.voices('busy:0');
    expect(restored?.state).toBe('live');
    lights.show(item, 'pending', true);
    expect(m.voices('busy:0')).toEqual([restored]);
    lights.show(item, 'success', false);
    expect(restored?.state).toBe('fading');
  } finally {
    m.close();
  }
});

function fetching() {
  const client = new QueryClient();
  const query = client.getQueryCache().build(client, {
    queryKey: ['jobs'],
    gcTime: Infinity,
  });
  query.setState({ status: 'success', fetchStatus: 'fetching', data: 'old data' });
  return { client, query };
}

it('lets go of its busy pulse when the cache watcher is removed', () => {
  const { m, lights } = make();
  const { client, query } = fetching();
  const item = light();
  const stop = watchQueries(client, lights, () => item);
  try {
    m.sync(10);
    const [pulse] = m.voices('busy:0');
    expect(pulse?.state).toBe('live');
    stop();
    expect(pulse?.state).toBe('fading');
    query.setState({ status: 'success', fetchStatus: 'fetching' });
    expect(m.voices('busy:0')).toEqual([pulse]);
  } finally {
    stop();
    client.clear();
    m.close();
  }
});

it('stops the old light pulsing when a query moves to a new light', () => {
  const { m, lights } = make();
  const { client, query } = fetching();
  let item = light();
  const stop = watchQueries(client, lights, () => item);
  try {
    m.sync(10);
    const [old] = m.voices('busy:0');
    expect(old?.state).toBe('live');
    item = light();
    query.setState({ status: 'success', fetchStatus: 'fetching' });
    expect(old?.state).toBe('fading');
    m.sync(20);
    const [next] = m.voices('busy:1');
    expect(next?.state).toBe('live');
    query.setState({ status: 'success', fetchStatus: 'idle' });
    expect(next?.state).toBe('fading');
  } finally {
    stop();
    client.clear();
    m.close();
  }
});

function socketAt(readyState: number) {
  return Object.assign(new EventTarget(), { readyState }) as unknown as WebSocket;
}

it('shows the connected state on a socket that was already open', () => {
  const show = vi.fn();
  const stop = watchSocket(socketAt(WebSocket.OPEN), { show, flash: vi.fn() }, light());
  expect(show).toHaveBeenCalledWith(expect.anything(), 'success', false);
  stop();
});

it('keeps failures red after an abnormal close and makes clean closes paused', () => {
  const socket = socketAt(WebSocket.CONNECTING);
  const show = vi.fn();
  const stop = watchSocket(socket, { show, flash: vi.fn() }, light());
  socket.dispatchEvent(new Event('error'));
  socket.dispatchEvent(new CloseEvent('close', { wasClean: false, code: 1006 }));
  expect(show).toHaveBeenLastCalledWith(expect.anything(), 'error', false);
  socket.dispatchEvent(new CloseEvent('close', { wasClean: true, code: 1011 }));
  expect(show).toHaveBeenLastCalledWith(expect.anything(), 'error', false);
  socket.dispatchEvent(new CloseEvent('close', { wasClean: true, code: 1000 }));
  expect(show).toHaveBeenLastCalledWith(expect.anything(), 'paused', false);
  stop();
});

it('detaches every listener without closing a socket shared by another view', () => {
  const socket = socketAt(WebSocket.CONNECTING);
  const show = vi.fn();
  const flash = vi.fn();
  const other = vi.fn();
  socket.addEventListener('message', other);
  const stop = watchSocket(socket, { show, flash }, light());
  socket.dispatchEvent(new MessageEvent('message'));
  expect(flash).toHaveBeenCalledTimes(1);
  stop();
  for (const event of ['open', 'close', 'error', 'message']) socket.dispatchEvent(new Event(event));
  expect(show).not.toHaveBeenCalled();
  expect(flash).toHaveBeenCalledTimes(1);
  expect(other).toHaveBeenCalledTimes(2);
});
