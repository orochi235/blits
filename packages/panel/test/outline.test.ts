// @vitest-environment happy-dom
import { kit, mix, patch, sum } from '@msb235/blits';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { agent } from '../src/agent.js';
import type { Command, Event, Source } from '../src/protocol.js';
import { Panel } from '../src/ui/Panel.js';
import { serve, type Wire, wireSource } from '../src/wire.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Node's own `localStorage` is undefined without a file to keep it in, and hides the DOM's.
const stored = new Map<string, string>();
beforeEach(() =>
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
  }),
);

afterEach(() => {
  document.body.innerHTML = '';
  stored.clear();
  vi.unstubAllGlobals();
});

/** Every panel names itself. */
const viewer = expect.any(String);

async function open(docked: boolean, window = true) {
  const fns = new Set<(e: Event) => void>();
  const sent: Command[] = [];
  const source: Source = {
    subscribe(fn) {
      fns.add(fn);
      return () => fns.delete(fn);
    },
    send: (c) => sent.push(c),
  };
  localStorage.setItem('blits-panel:place', JSON.stringify({ x: 16, y: 16, open: window }));
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(createElement(Panel, { source, docked })));
  await act(async () => {
    for (const fn of fns) {
      fn({
        kind: 'mixes',
        mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
      });
      fn({ kind: 'picked', mix: 1, subject: null });
      fn({
        kind: 'subjects',
        subjects: [
          { id: 7, label: 'ball' },
          { id: 8, label: 'box' },
        ],
      });
    }
  });
  const row = [...host.querySelectorAll('.bp-item')].find((b) => b.textContent === 'ball');
  await act(async () => {
    row?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
  });
  expect(sent.at(-1)).toEqual({ kind: 'outline', subject: 7, viewer });
  const emit = (e: Event) => {
    for (const fn of [...fns]) fn(e);
  };
  return { host, root, sent, emit, source };
}

const lastArm = (sent: Command[]) => sent.filter((c) => c.kind === 'arm').at(-1);
const lastOutline = (sent: Command[]) => sent.filter((c) => c.kind === 'outline').at(-1);

describe("a hovered subject's outline", () => {
  it('clears when the filter hides its row', async () => {
    const { host, root, sent } = await open(true);
    const filter = host.querySelector('.bp-search') as HTMLInputElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
        filter,
        'box',
      );
      filter.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(lastOutline(sent)).toEqual({ kind: 'outline', subject: null, viewer });
    await act(async () => root.unmount());
  });

  it('stays while another row is tapped', async () => {
    const { host, root, sent } = await open(true);
    const box = [...host.querySelectorAll('.bp-item')].find((b) => b.textContent === 'box');
    await act(async () => {
      for (const kind of ['pointerover', 'pointerout'])
        box?.dispatchEvent(new PointerEvent(kind, { bubbles: true, pointerType: 'touch' }));
    });
    expect(lastOutline(sent)).toEqual({ kind: 'outline', subject: 7, viewer });
    await act(async () => root.unmount());
  });

  it('ends only the outline of the pointer that leaves', async () => {
    const { host, root, sent } = await open(true);
    const row = (label: string) =>
      [...host.querySelectorAll('.bp-item')].find((b) => b.textContent === label);
    const pointer = (kind: string, label: string, pointerId: number, pointerType: string) =>
      act(async () => {
        row(label)?.dispatchEvent(
          new PointerEvent(kind, { bubbles: true, pointerId, pointerType }),
        );
      });
    await pointer('pointerout', 'ball', 0, 'mouse');
    await pointer('pointerover', 'ball', 1, 'mouse');
    await pointer('pointerover', 'box', 2, 'pen');
    const pen = lastOutline(sent);
    expect(pen).toEqual({ kind: 'outline', subject: 8, viewer: expect.stringMatching(/:2$/) });
    await pointer('pointerout', 'box', 2, 'pen');
    expect(lastOutline(sent)).toEqual({ ...pen, subject: null });
    await pointer('pointerout', 'ball', 1, 'mouse');
    expect(lastOutline(sent)).toEqual({
      kind: 'outline',
      subject: null,
      viewer: expect.stringMatching(/:1$/),
    });
    await act(async () => root.unmount());
  });

  it('clears when the window collapses', async () => {
    const { host, root, sent } = await open(false);
    await act(async () => {
      (host.querySelector('button[title="collapse"]') as HTMLButtonElement).click();
    });
    expect(lastOutline(sent)).toEqual({ kind: 'outline', subject: null, viewer });
    await act(async () => root.unmount());
  });

  it('clears when the panel unmounts', async () => {
    const { root, sent } = await open(true);
    await act(async () => root.unmount());
    expect(lastOutline(sent)).toEqual({ kind: 'outline', subject: null, viewer });
  });
});

it('lets an armed pick be turned off with no mix left on the page', async () => {
  const fns = new Set<(e: Event) => void>();
  const source: Source = {
    subscribe(fn) {
      fns.add(fn);
      fn({ kind: 'arming', on: true });
      return () => fns.delete(fn);
    },
    send: () => {},
  };
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(createElement(Panel, { source, docked: true })));
  const pick = host.querySelector(
    'button[title="pick a subject on the page"]',
  ) as HTMLButtonElement;
  expect(pick.disabled).toBe(false);
  await act(async () => root.unmount());
});

it('clears only the previous source’s outline when switching pages', async () => {
  const { root, sent } = await open(true);
  const fresh: Command[] = [];
  const replacement: Source = {
    subscribe(fn) {
      fn({ kind: 'subjects', subjects: [{ id: 42, label: 'new subject' }] });
      return () => {};
    },
    send(c) {
      fresh.push(c);
    },
  };
  try {
    await act(async () => {
      root.render(createElement(Panel, { docked: true, source: replacement }));
    });
    expect(lastOutline(sent)).toEqual({ kind: 'outline', subject: null, viewer });
    expect(fresh).toEqual([]);
  } finally {
    await act(async () => root.unmount());
  }
});

it('disarms picking when the floating panel collapses and returns keyboard focus', async () => {
  const { host, root, sent } = await open(false);
  const pick = host.querySelector<HTMLButtonElement>('button[title="pick a subject on the page"]');
  const collapse = host.querySelector<HTMLButtonElement>('button[title="collapse"]');
  await act(async () => pick?.click());
  const viewer = expect.any(String);
  expect(sent.at(-1)).toMatchObject({ kind: 'arm', on: true, seq: 1, viewer });
  await act(async () => {
    collapse?.focus();
    collapse?.click();
  });
  expect(lastArm(sent)).toMatchObject({ kind: 'arm', on: false, viewer: expect.any(String) });
  const pill = host.querySelector<HTMLButtonElement>('button[title="open"]');
  expect(document.activeElement).toBe(pill);
  await act(async () => pill?.click());
  expect(document.activeElement).toBe(host.querySelector('button[title="collapse"]'));
  await act(async () => root.unmount());
});

it('leaves no draw queued after an unmount whose disarming throws', async () => {
  const queued = new Map<number, unknown>();
  let id = 0;
  vi.stubGlobal('requestAnimationFrame', (fn: unknown) => {
    queued.set(++id, fn);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (n: number) => queued.delete(n));
  const m = mix<unknown, { x: number }>(kit({ x: sum() }), { name: 'panel-disarm-throws' });
  const page = agent();
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Panel, { source: page, docked: true })));
    await act(async () => {
      host.querySelector<HTMLButtonElement>('button[title="pick a subject on the page"]')?.click();
    });
    page.subscribe((e) => {
      if (e.kind === 'arming' && !e.on) throw new Error('disarm');
    });
    expect(queued.size).toBe(1);
    // The subscriber's error is thrown again on a microtask, past the unmount.
    const later: unknown[] = [];
    const real = globalThis.queueMicrotask;
    vi.stubGlobal('queueMicrotask', (fn: () => void) =>
      real(() => {
        try {
          fn();
        } catch (err) {
          later.push(err);
        }
      }),
    );
    await act(async () => root.unmount());
    expect(later).toEqual([new Error('disarm')]);
    expect(queued.size).toBe(0);
  } finally {
    page.dispose();
    m.close();
  }
});

it('still disarms on collapse after a late report that an earlier pick was canceled', async () => {
  const { host, root, sent, emit } = await open(false);
  const press = (title: string) =>
    act(async () => host.querySelector<HTMLButtonElement>(`button[title="${title}"]`)?.click());
  // Armed, canceled, and armed again, all before the page answers.
  for (let i = 0; i < 3; i++) await press('pick a subject on the page');
  const arms = sent.filter((c) => c.kind === 'arm');
  const viewer = arms[0]?.viewer as string;
  expect(arms).toMatchObject([
    { kind: 'arm', on: true, seq: 1, viewer },
    { kind: 'arm', on: false },
    { kind: 'arm', on: true, seq: 3, viewer },
  ]);
  await act(async () => {
    emit({ kind: 'arming', on: true, seq: 1, viewer });
    emit({ kind: 'arming', on: false, seq: 1, viewer });
  });
  await press('collapse');
  expect(lastArm(sent)).toMatchObject({ kind: 'arm', on: false, viewer });
  await act(async () => root.unmount());
});

describe('a pick the page has not answered yet', () => {
  async function armed() {
    const panel = await open(false);
    const pick = panel.host.querySelector<HTMLButtonElement>(
      'button[title="pick a subject on the page"]',
    ) as HTMLButtonElement;
    await act(async () => pick.click());
    const arm = panel.sent.at(-1);
    const viewer = (arm?.kind === 'arm' && arm.viewer) as string;
    return {
      ...panel,
      viewer,
      press: () => act(async () => pick.click()),
      shows: () => pick.getAttribute('aria-pressed'),
      hear: (...events: Event[]) =>
        act(async () => {
          for (const e of events) panel.emit(e);
        }),
    };
  }

  it('is canceled by a second press, whatever older news arrives', async () => {
    const { root, sent, viewer, press, shows, hear } = await armed();
    expect(shows()).toBe('true');
    await press();
    expect(sent.at(-1)).toMatchObject({ kind: 'arm', on: false });
    expect(shows()).toBe('false');
    await hear({ kind: 'arming', on: false });
    await hear({ kind: 'arming', on: true, seq: 1, viewer });
    expect(shows()).toBe('false');
    await hear({ kind: 'arming', on: false, seq: 1, viewer });
    // The page's word stands again.
    await hear({ kind: 'arming', on: true, seq: 1, viewer: 'other' });
    expect(shows()).toBe('true');
    await act(async () => root.unmount());
  });

  it('is still ended as the panel closes, after an opening state older than it', async () => {
    const { root, sent, viewer, shows, hear } = await armed();
    await hear({ kind: 'arming', on: false });
    expect(shows()).toBe('true');
    await hear({ kind: 'arming', on: true, seq: 1, viewer });
    await act(async () => root.unmount());
    expect(lastArm(sent)).toMatchObject({ kind: 'arm', on: false, viewer });
  });

  it('gives way to the page’s word once the connection is renewed', async () => {
    const { host, root, sent, viewer, press, shows, hear } = await armed();
    await hear({ kind: 'renewed' });
    expect(shows()).toBe('false');
    // It did arrive, and the cancel sent after it did not.
    await hear({ kind: 'arming', on: true, seq: 1, viewer });
    await press();
    await hear({ kind: 'renewed' }, { kind: 'arming', on: true, seq: 1, viewer });
    expect(shows()).toBe('true');
    const collapse = host.querySelector<HTMLButtonElement>('button[title="collapse"]');
    await act(async () => collapse?.click());
    expect(lastArm(sent)).toMatchObject({ kind: 'arm', on: false, viewer });
    // Nor did that one.
    sent.length = 0;
    await hear({ kind: 'renewed' }, { kind: 'arming', on: true, seq: 1, viewer });
    expect(sent).toMatchObject([{ kind: 'arm', on: false, viewer }]);
    await act(async () => root.unmount());
  });

  it('follows an agent too old to say whose arm it answers', async () => {
    const { root, sent, shows, hear } = await armed();
    await hear({ kind: 'arming', on: true });
    expect(shows()).toBe('true');
    await hear({ kind: 'arming', on: false });
    expect(shows()).toBe('false');
    sent.length = 0;
    await act(async () => root.unmount());
    expect(sent.filter((c) => c.kind === 'arm')).toEqual([]);
  });
});

it('disarms picking when a docked panel turns into the closed pill', async () => {
  const { host, root, source, sent } = await open(true, false);
  const pick = host.querySelector<HTMLButtonElement>('button[title="pick a subject on the page"]');
  await act(async () => pick?.click());
  expect(sent.at(-1)).toMatchObject({ kind: 'arm', on: true, seq: 1, viewer: expect.any(String) });
  await act(async () => root.render(createElement(Panel, { source, docked: false })));
  expect(host.querySelector('.bp-pill')).not.toBeNull();
  expect(lastArm(sent)).toMatchObject({ kind: 'arm', on: false, viewer: expect.any(String) });
  await act(async () => root.unmount());
});

it('tells a screen reader what is picked, and whether picking and circles are on', async () => {
  const { host, root, emit } = await open(true);
  const pressed = () =>
    ['◎ pick', '◯ circles'].map((name) =>
      [...host.querySelectorAll('button')]
        .find((b) => b.textContent === name)
        ?.getAttribute('aria-pressed'),
    );
  const current = () =>
    Array.from(host.querySelectorAll('.bp-item[aria-current="true"]'), (b) => b.textContent);
  expect(pressed()).toEqual(['false', 'false']);
  expect(current()).toEqual([]);
  await act(async () => {
    emit({ kind: 'arming', on: true });
    emit({ kind: 'circles', on: true });
    emit({ kind: 'picked', mix: 1, subject: 8 });
  });
  expect(pressed()).toEqual(['true', 'true']);
  expect(current()).toEqual(['box']);
  await act(async () => root.unmount());
});

/** A panel on a connection of its own. */
async function connected(
  a: ReturnType<typeof agent>,
  route: (from: 'page' | 'panel', deliver: () => void) => void = (_, deliver) => deliver(),
) {
  const ends = [new Set<(t: string) => void>(), new Set<(t: string) => void>()] as const;
  const end = (own: 0 | 1): Wire => ({
    send: (text) => {
      route(own === 0 ? 'page' : 'panel', () => {
        for (const fn of [...ends[own === 0 ? 1 : 0]]) fn(text);
      });
    },
    listen: (fn) => {
      ends[own].add(fn);
      return () => ends[own].delete(fn);
    },
  });
  const stop = serve(a, end(0));
  const source = wireSource(end(1));
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => root.render(createElement(Panel, { source, docked: true })));
  const pick = () =>
    act(async () =>
      host.querySelector<HTMLButtonElement>('button[title="pick a subject on the page"]')?.click(),
    );
  const close = async () => {
    await act(async () => root.unmount());
    source.close();
    stop();
  };
  return { host, pick, source, close };
}

it('leaves the pick another panel took over armed when the panel that lost it closes', async () => {
  const a = agent();
  const arming = () => {
    let on = false;
    a.subscribe((e) => {
      if (e.kind === 'arming') on = e.on;
    })();
    return on;
  };
  const first = await connected(a);
  const second = await connected(a);
  await first.pick();
  // The first panel's arm shows here too, so its button would turn it off: arm as an unaware one does.
  second.source.send({ kind: 'arm', on: true, seq: 1, viewer: 'second' });
  await first.close();
  expect(arming()).toBe(true);
  second.source.send({ kind: 'arm', on: false, viewer: 'second' });
  expect(arming()).toBe(false);
  await second.pick();
  await second.close();
  expect(arming()).toBe(false);
  a.dispose();
});

it('leaves the outline another panel shows as the panel hovered before it closes', async () => {
  const name = 'panel-outline-viewers';
  const m = mix<unknown, { x: number }>(kit({ x: sum() }), { name });
  const subjects = [{ name: 'left' }, { name: 'right' }];
  m.cue({ patch: patch(1000, () => ({ x: 1 }), { writes: ['x'] }), subjects });
  m.sync(0);
  const a = agent({
    outline: (s) => new DOMRect(s === subjects[0] ? 10 : 20, 0, 5, 5),
  });
  const left = () =>
    document.querySelector<HTMLElement>('[data-blits-panel="outline"]')?.style.left;
  const first = await connected(a);
  const second = await connected(a);
  const hover = (panel: typeof first, label: string) =>
    act(async () => {
      [...panel.host.querySelectorAll('.bp-item')]
        .find((b) => b.textContent === label)
        ?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerId: 1 }));
    });
  try {
    await hover(first, 'left');
    await hover(second, 'right');
    expect(left()).toBe('20px');
    await first.close();
    expect(left()).toBe('20px');
    await second.close();
    expect(left()).toBeUndefined();
  } finally {
    a.dispose();
    m.close();
  }
});

it('keeps the newest hover across panels when a different pointer leaves', async () => {
  const name = 'panel-outline-viewers';
  const m = mix<unknown, { x: number }>(kit({ x: sum() }), { name });
  const subjects = [{ name: 'left' }, { name: 'right' }];
  m.cue({ patch: patch(1000, () => ({ x: 1 }), { writes: ['x'] }), subjects });
  m.sync(0);
  const a = agent({
    outline: (s) => new DOMRect(s === subjects[0] ? 10 : 20, 0, 5, 5),
  });
  const left = () =>
    document.querySelector<HTMLElement>('[data-blits-panel="outline"]')?.style.left;
  const first = await connected(a);
  const second = await connected(a);
  const pointer = (panel: typeof first, label: string, pointerId: number, kind = 'pointerover') =>
    act(async () => {
      [...panel.host.querySelectorAll('.bp-item')]
        .find((b) => b.textContent === label)
        ?.dispatchEvent(new PointerEvent(kind, { bubbles: true, pointerId }));
    });
  try {
    await pointer(first, 'left', 1);
    await pointer(first, 'right', 2);
    await pointer(second, 'right', 1);
    await pointer(first, 'right', 2, 'pointerout');
    expect(left()).toBe('20px');
    await second.close();
    expect(left()).toBe('10px');
    await first.close();
    expect(left()).toBeUndefined();
  } finally {
    a.dispose();
    m.close();
  }
});

it('moves a stationary pointer outline to a replacement source with the same row', async () => {
  const { host, root, sent } = await open(true);
  const row = host.querySelector('.bp-item');
  const fresh: Command[] = [];
  const replacement: Source = {
    subscribe(fn) {
      fn({ kind: 'subjects', subjects: [{ id: 7, label: 'ball' }] });
      return () => {};
    },
    send(c) {
      fresh.push(c);
    },
  };
  try {
    await act(async () => root.render(createElement(Panel, { docked: true, source: replacement })));
    expect(host.querySelector('.bp-item')).toBe(row);
    expect(lastOutline(sent)).toEqual({ kind: 'outline', subject: null, viewer });
    expect(lastOutline(fresh)).toEqual({ kind: 'outline', subject: 7, viewer });
  } finally {
    await act(async () => root.unmount());
  }
});

it('keeps teardown ownership while a pick cancel is unanswered', async () => {
  const { host, root, sent, emit } = await open(true);
  const pick = host.querySelector<HTMLButtonElement>('button[title="pick a subject on the page"]');
  await act(async () => pick?.click());
  const arm = lastArm(sent);
  await act(async () =>
    emit({ kind: 'arming', on: true, seq: arm?.seq, viewer: arm?.viewer } as Event),
  );
  await act(async () => pick?.click());
  await act(async () => root.unmount());
  expect(lastArm(sent)).toMatchObject({ kind: 'arm', on: false, viewer: arm?.viewer });
});

it('keeps another panel’s unanswered pick when a viewer leaves', async () => {
  const { host, root, source, emit } = await open(true);
  const second = createRoot(document.body.appendChild(document.createElement('div')));
  await act(async () => second.render(createElement(Panel, { source, docked: true })));
  await act(async () =>
    emit({
      kind: 'mixes',
      mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
    }),
  );
  const pick = host.querySelector<HTMLButtonElement>('button[title="pick a subject on the page"]');
  await act(async () => pick?.click());
  await act(async () => second.unmount());
  expect(pick?.getAttribute('aria-pressed')).toBe('true');
  await act(async () => root.unmount());
});

it('keeps a cancel pending when another viewer’s arm arrives', async () => {
  const { host, root, sent, emit } = await open(true);
  const pick = host.querySelector<HTMLButtonElement>('button[title="pick a subject on the page"]');
  await act(async () => pick?.click());
  const arm = lastArm(sent);
  await act(async () =>
    emit({ kind: 'arming', on: true, seq: arm?.seq, viewer: arm?.viewer } as Event),
  );
  await act(async () => pick?.click());
  await act(async () => emit({ kind: 'arming', on: true, seq: 1, viewer: 'other' }));
  expect(pick?.getAttribute('aria-pressed')).toBe('false');
  await act(async () => root.unmount());
});

it('keeps the latest arm owned after a legacy agent answers three toggles', async () => {
  const { host, root, sent, emit } = await open(true);
  const pick = host.querySelector<HTMLButtonElement>('button[title="pick a subject on the page"]');
  for (let i = 0; i < 3; i++) await act(async () => pick?.click());
  const viewer = lastArm(sent)?.viewer;
  for (const on of [true, false, true]) await act(async () => emit({ kind: 'arming', on }));
  await act(async () => root.unmount());
  expect(lastArm(sent)).toMatchObject({ kind: 'arm', on: false, viewer });
});

it('toggles circles back off before the first reply', async () => {
  const { host, root, sent, emit } = await open(true);
  await act(async () =>
    emit({
      kind: 'voices',
      voices: [
        { id: 1, name: 'ring', track: null, weight: 1, state: 'live', bounded: true, tags: [] },
      ],
    }),
  );
  const circles = host.querySelector<HTMLButtonElement>(
    'button[title="draw each bounded voice’s circle on the page"], button[title^="draw each bounded"]',
  );
  for (let i = 0; i < 2; i++) await act(async () => circles?.click());
  expect(sent.filter((c) => c.kind === 'circles').map((c) => c.on)).toEqual([true, false]);
  await act(async () => root.unmount());
});

it('waits for its own cancel reply across two delayed connections', async () => {
  const m = mix(kit({ x: sum() }), { name: 'delayed pick' });
  const page = agent();
  const replies: (() => void)[] = [];
  let delayed = false;
  const first = await connected(page, (from, deliver) => {
    if (delayed && from === 'page') replies.push(deliver);
    else deliver();
  });
  const second = await connected(page);
  const pick = first.host.querySelector('button[title="pick a subject on the page"]');
  try {
    await first.pick();
    delayed = true;
    await act(async () =>
      second.source.send({ kind: 'arm', on: true, viewer: 'another viewer', seq: 1 }),
    );
    await first.pick();
    expect(pick?.getAttribute('aria-pressed')).toBe('false');
    await act(async () => replies.shift()?.());
    expect(pick?.getAttribute('aria-pressed')).toBe('false');
    await act(async () => {
      for (const reply of replies.splice(0)) reply();
    });
    expect(pick?.getAttribute('aria-pressed')).toBe('false');
  } finally {
    await first.close();
    await second.close();
    page.dispose();
    m.close();
  }
});

it('takes back its arm on unmount after the wire drops its cancel', async () => {
  const m = mix(kit({ x: sum() }), { name: 'delayed pick' });
  const page = agent();
  let drop = false;
  const panel = await connected(page, (from, deliver) => {
    if (drop && from === 'panel') drop = false;
    else deliver();
  });
  let armed = false;
  const off = page.subscribe((event) => {
    if (event.kind === 'arming') armed = event.on;
  });
  try {
    await panel.pick();
    drop = true;
    await panel.pick();
    expect(armed).toBe(true);
    await panel.close();
    expect(armed).toBe(false);
  } finally {
    off();
    page.dispose();
    m.close();
  }
});

it('stops sending teardown offs once the page confirms a lost arm never took', async () => {
  const { host, root, sent, emit } = await open(false);
  await act(async () =>
    host.querySelector<HTMLButtonElement>('button[title^="pick a subject"]')?.click(),
  );
  await act(async () => host.querySelector<HTMLButtonElement>('button[title="collapse"]')?.click());
  const off = lastArm(sent);
  expect(off).toMatchObject({ on: false, viewer });
  expect(off?.request).toBeDefined();
  if (off?.request === undefined) throw new Error('missing teardown request');
  const answer = off.request;
  await act(async () => emit({ kind: 'arming', on: false, answer }));
  await act(async () => root.unmount());
  expect(lastArm(sent)).toBe(off);
});

it.each([true, false])(
  'restores only surviving row hovers when a renewal is batched: %s',
  async (batched) => {
    const { host, root, sent, emit } = await open(true);
    const row = host.querySelector('.bp-item');
    const snapshot = () => {
      emit({ kind: 'picked', mix: 1, subject: null });
      emit({ kind: 'subjects', subjects: [{ id: 7, label: 'ball' }] });
    };
    const before = sent.length;
    await act(async () => {
      emit({ kind: 'renewed' });
      if (batched) snapshot();
    });
    if (!batched) await act(async () => snapshot());
    const outlines = sent.slice(before).filter((command) => command.kind === 'outline');
    expect(outlines.map((command) => command.subject)).toEqual(batched ? [null, 7] : [null]);
    if (batched) expect(host.querySelector('.bp-item')).toBe(row);
    await act(async () => root.unmount());
  },
);

it('takes back a teardown off on reopening, then disarms the newly confirmed arm', async () => {
  const { host, root, sent, emit } = await open(false);
  const press = (title: string) =>
    act(async () => host.querySelector<HTMLButtonElement>(`button[title="${title}"]`)?.click());
  await press('pick a subject on the page');
  await press('collapse');
  await press('open');
  expect(
    host.querySelector('button[title="pick a subject on the page"]')?.getAttribute('aria-pressed'),
  ).toBe('false');
  await press('pick a subject on the page');
  const arm = lastArm(sent);
  expect(arm).toMatchObject({ on: true });
  if (!arm?.request || arm.viewer === undefined) throw new Error('missing arm request');
  const { viewer, seq, request: answer } = arm;
  await act(async () => emit({ kind: 'arming', on: true, viewer, seq, answer }));
  await press('collapse');
  expect(lastArm(sent)).toMatchObject({ on: false, viewer });
  expect(lastArm(sent)).not.toBe(arm);
  await act(async () => root.unmount());
});

it('keeps a leaving viewer’s circles toggle until a newer reply settles it', async () => {
  const { host, root, source, sent, emit } = await open(true);
  const otherHost = document.body.appendChild(document.createElement('div'));
  const other = createRoot(otherHost);
  await act(async () => other.render(createElement(Panel, { source, docked: true })));
  await act(async () =>
    emit({
      kind: 'voices',
      voices: [
        { id: 1, name: 'ring', track: null, weight: 1, state: 'live', bounded: true, tags: [] },
      ],
    }),
  );
  const button = (container: HTMLElement) =>
    container.querySelector<HTMLButtonElement>('button[title^="draw each bounded"]');
  await act(async () => button(host)?.click());
  await act(async () => root.unmount());
  expect(button(otherHost)?.getAttribute('aria-pressed')).toBe('true');
  await act(async () => button(otherHost)?.click());
  const off = sent.at(-1);
  expect(off).toMatchObject({ kind: 'circles', on: false });
  if (off?.kind !== 'circles' || off.request === undefined)
    throw new Error('missing circles request');
  const answer = off.request;
  await act(async () => emit({ kind: 'circles', on: false, answer }));
  expect(button(otherHost)?.getAttribute('aria-pressed')).toBe('false');
  await act(async () => other.unmount());
});

it('reverses an in-flight hold and consumes a refused numbered request', async () => {
  const { host, root, sent, emit } = await open(true);
  const press = (title: string) =>
    act(async () => host.querySelector<HTMLButtonElement>(`button[title="${title}"]`)?.click());
  await press('hold the clock');
  await press('free the clock');
  expect(sent.filter((command) => command.kind === 'hold').map((command) => command.on)).toEqual([
    true,
    false,
  ]);
  await press('hold the clock');
  const command = sent.at(-1);
  if (command?.kind !== 'hold' || command.request === undefined)
    throw new Error('missing hold request');
  const answer = command.request;
  const hold = { state: 'elsewhere', now: 0, rate: 1, reach: 0 } as const;
  await act(async () => emit({ kind: 'hold', hold, answer: null }));
  expect(host.querySelector('button[title="free the clock"]')).not.toBeNull();
  await act(async () => emit({ kind: 'hold', hold, answer }));
  expect(host.querySelector('button[title="held elsewhere: try again"]')).not.toBeNull();
  await act(async () => root.unmount());
});

it.each(['filter', 'leave', 'unmount'])(
  'clears both pointer outlines after one throws on %s',
  async (when) => {
    const { host, root, sent, source, emit } = await open(true);
    const [ball, box] = host.querySelectorAll('.bp-item');
    await act(async () => {
      box?.dispatchEvent(
        new PointerEvent('pointerover', { bubbles: true, pointerId: 2, pointerType: 'pen' }),
      );
    });
    const first = new Error('clear failed');
    let defer = false;
    let thrown = false;
    const tasks: (() => void)[] = [];
    const queue = globalThis.queueMicrotask;
    const microtasks = vi.spyOn(globalThis, 'queueMicrotask').mockImplementation((task) => {
      if (defer) {
        defer = false;
        tasks.push(task);
      } else queue(task);
    });
    vi.spyOn(source, 'send').mockImplementation((command) => {
      sent.push(command);
      if (!thrown && command.kind === 'outline' && command.subject === null) {
        thrown = true;
        defer = true;
        throw first;
      }
    });
    const before = sent.length;
    try {
      await act(async () => {
        if (when === 'filter') {
          const filter = host.querySelector('.bp-search') as HTMLInputElement;
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
            filter,
            'absent',
          );
          filter.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (when === 'leave') {
          ball?.dispatchEvent(new PointerEvent('pointerout', { bubbles: true }));
          emit({ kind: 'subjects', subjects: [] });
        } else root.unmount();
      });
      expect(sent.slice(before).filter((command) => command.kind === 'outline')).toEqual([
        { kind: 'outline', subject: null, viewer: expect.stringMatching(/:0$/) },
        { kind: 'outline', subject: null, viewer: expect.stringMatching(/:2$/) },
      ]);
      expect(tasks).toHaveLength(1);
      expect(tasks[0]).toThrow(first);
    } finally {
      microtasks.mockRestore();
      if (when !== 'unmount') await act(async () => root.unmount());
    }
  },
);

it('does not refresh the clicked mix if the row outline disposes the picker', () => {
  const row = { name: 'standing row' };
  const target = document.body.appendChild(document.createElement('button'));
  const labels = vi.fn(() => 'clicked subject');
  const first = mix<unknown, { x: number }>(kit({ x: sum() }), { name: 'hovered mix' });
  const second = mix<unknown, { x: number }>(kit({ x: sum() }), {
    name: 'clicked mix',
    labelOf: labels,
  });
  first.cue({ patch: patch(1000, () => ({ x: 1 }), { writes: ['x'] }), subjects: [row] });
  second.cue({ patch: patch(1000, () => ({ x: 1 }), { writes: ['x'] }), subjects: [target] });
  first.sync(0);
  second.sync(0);
  let disarm = false;
  const page = agent({
    outline: () => {
      if (disarm) page.dispose();
      return new DOMRect(1, 1, 10, 10);
    },
  });
  let mixId: number | undefined;
  let subjectId: number | undefined;
  const off = page.subscribe((event) => {
    if (event.kind === 'mixes') mixId = event.mixes.find((m) => m.name === 'hovered mix')?.id;
    if (event.kind === 'subjects') subjectId = event.subjects[0]?.id;
  });
  try {
    page.send({ kind: 'mix', id: mixId as number });
    page.send({ kind: 'outline', subject: subjectId as number, viewer: 'hover' });
    page.send({ kind: 'arm', on: true, viewer: 'pick' });
    labels.mockClear();
    disarm = true;
    target.click();
    expect(labels).not.toHaveBeenCalled();
  } finally {
    off();
    page.dispose();
    first.close();
    second.close();
  }
});
