// @vitest-environment happy-dom

import { kit, mix, patch, sum } from '@msb235/blits';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { messages, thrownLater } from '../../../test/later.js';
import { agent } from '../src/agent.js';
import type { Event } from '../src/protocol.js';

const K = kit<{ x: number }>({ x: sum() });
const still = patch<unknown, { x: number }>(100_000, () => ({ x: 1 }), { writes: ['x'] });

const queued = new Map<number, () => void>();
let next = 0;
/** Runs one animation frame, returning what its callbacks threw, then or later. */
const frame = () => {
  const run = [...queued.values()];
  queued.clear();
  const thrown: unknown[] = [];
  const later = thrownLater(() => {
    for (const fn of run)
      try {
        fn();
      } catch (err) {
        thrown.push(err);
      }
  });
  return [...thrown, ...later];
};
const disposers: (() => void)[] = [];
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    queued.set(++next, fn);
    return next;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => queued.delete(id));
});
afterEach(() => {
  for (const d of disposers.splice(0)) d();
  expect(queued.size).toBe(0);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

function setup(
  subjects: unknown[],
  opts: Parameters<typeof agent>[0] = {},
  labelOf?: () => string,
) {
  const m = mix<unknown, { x: number }>(K, { name: 'follow', ...(labelOf && { labelOf }) });
  disposers.push(() => m.close());
  m.plot([{}], new Float64Array([0, 0]));
  m.cue({ patch: still, subjects });
  m.cue({ patch: still, weight: () => 1, within: { x: 0, y: 0, r: 5 } });
  m.sync(0);
  return { m, ...watching(opts) };
}
/** An agent on the one mix there is. */
function watching(opts: Parameters<typeof agent>[0] = {}) {
  const a = agent(opts);
  disposers.push(() => a.dispose());
  const events: Event[] = [];
  a.subscribe((e) => events.push(e));
  a.send({ kind: 'mix', id: events.find((e) => e.kind === 'mixes')?.mixes[0]?.id as number });
  return { a, events };
}
const box = () => document.querySelector<HTMLElement>('[data-blits-panel="outline"]');
const circles = () => document.querySelector('[data-blits-panel="circles"]');
const lastOf = <K extends Event['kind']>(events: Event[], kind: K) =>
  [...events].reverse().find((e) => e.kind === kind) as Extract<Event, { kind: K }> | undefined;
const move = (el: Element) =>
  el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, composed: true }));
const under = (el: () => Element) => {
  document.elementFromPoint = el;
};

it('keeps circles where the page shows them while the mix is not synced', () => {
  let scrolled = 0;
  const { a } = setup([], { screen: (x, y) => ({ x, y: y - scrolled }) });
  expect(queued.size).toBe(0);
  a.send({ kind: 'circles', on: true });
  const before = circles()?.innerHTML;
  frame();
  expect(circles()?.innerHTML).toBe(before);
  scrolled = 40;
  frame();
  expect(circles()?.innerHTML).not.toBe(before);
  a.send({ kind: 'circles', on: false });
  expect(queued.size).toBe(0);
});

it('outlines what moves under a still pointer, and stops once the pointer leaves', () => {
  const one = document.body.appendChild(document.createElement('i'));
  const two = document.body.appendChild(document.createElement('b'));
  const left = new Map<unknown, number>([
    [one, 10],
    [two, 20],
  ]);
  const { a } = setup([one, two], {
    outline: (s) => new DOMRect(left.get(s), 0, 5, 5),
  });
  a.send({ kind: 'arm', on: true });
  expect(queued.size).toBe(0);
  let top: Element = one;
  under(() => top);
  move(one);
  left.set(one, 11);
  frame();
  expect(box()?.style.left).toBe('11px');
  top = two;
  frame();
  expect(box()?.style.left).toBe('20px');
  top = document.body;
  frame();
  expect(box()).toBeNull();
  top = two;
  frame();
  expect(box()).not.toBeNull();
  document.dispatchEvent(new PointerEvent('pointerout', { bubbles: true }));
  expect(box()).toBeNull();
  expect(queued.size).toBe(0);
});

it('finds a subject inside a shadow root under a still pointer', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const shadow = host.attachShadow({ mode: 'open' });
  const card = shadow.appendChild(document.createElement('section'));
  const inner = card.appendChild(document.createElement('span'));
  Object.assign(shadow, { elementFromPoint: () => inner });
  const { a } = setup([card], { outline: () => new DOMRect(1, 1, 1, 1) });
  a.send({ kind: 'arm', on: true });
  under(() => host);
  move(document.body);
  frame();
  expect(box()).not.toBeNull();
});

it('goes on after the app’s own pick, outline or screen throws, leaving nothing drawn', () => {
  const el = document.body.appendChild(document.createElement('i'));
  let bad = '';
  const or = <T>(name: string, value: T): T => {
    if (bad === name) throw new Error(name);
    return value;
  };
  const { a } = setup([el], {
    pick: () => or('pick', el),
    outline: () => or('outline', new DOMRect(1, 1, 1, 1)),
    screen: (x, y) => or('screen', { x, y }),
  });
  under(() => document.body);
  a.send({ kind: 'circles', on: true });
  a.send({ kind: 'arm', on: true });
  move(el);
  for (const name of ['pick', 'outline', 'screen']) {
    bad = name;
    expect(frame()).toEqual([new Error(name)]);
    expect(name === 'screen' ? circles() : box()).toBeNull();
    bad = '';
    expect(frame()).toEqual([]);
    expect(box()).not.toBeNull();
    expect(circles()).not.toBeNull();
  }
});

it('takes what covers a subject for a miss, by pointer, by frame and by click', () => {
  const card = document.body.appendChild(document.createElement('section'));
  const menu = document.body.appendChild(document.createElement('menu'));
  const { a, events } = setup([card], { outline: () => new DOMRect(1, 1, 1, 1) });
  document.elementsFromPoint = () => [menu, card, document.body];
  under(() => menu);
  a.send({ kind: 'arm', on: true });
  move(menu);
  expect(box()).toBeNull();
  frame();
  expect(box()).toBeNull();
  events.length = 0;
  menu.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  expect(events.map((e) => e.kind)).toEqual(['arming']);
});

it('outlines a hovered subject only while it has a box on the page', () => {
  const el = document.body.appendChild(document.createElement('i'));
  const { a, events } = setup([el]);
  const id = lastOf(events, 'subjects')?.subjects[0]?.id as number;
  // As a browser answers for `display: none`.
  const rects = vi.spyOn(el, 'getClientRects').mockReturnValue([] as unknown as DOMRectList);
  a.send({ kind: 'outline', subject: id });
  expect(box()).toBeNull();
  rects.mockRestore();
  frame();
  expect(box()).not.toBeNull();
});

it('hovers and picks what is under a captured pointer, not what captured it', () => {
  const slider = document.body.appendChild(document.createElement('i'));
  const card = document.body.appendChild(document.createElement('b'));
  const { a, events } = setup([slider, card], {
    outline: (s) => new DOMRect(s === card ? 20 : 10, 0, 5, 5),
  });
  under(() => card);
  a.send({ kind: 'arm', on: true });
  move(slider);
  expect(box()?.style.left).toBe('20px');
  slider.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  const picked = lastOf(events, 'picked')?.subject;
  const listed = lastOf(events, 'subjects')?.subjects;
  expect(listed?.find((s) => s.id === picked)?.label).toBe('b');
});

it('hovers what the panel uncovers under a still pointer', () => {
  const card = document.body.appendChild(document.createElement('b'));
  const panel = document.body.appendChild(document.createElement('div'));
  const { a, events } = setup([card], { ignore: panel, outline: () => new DOMRect(1, 1, 1, 1) });
  let top: Element = panel;
  under(() => top);
  a.send({ kind: 'arm', on: true });
  move(panel);
  frame();
  expect(box()).toBeNull();
  top = card;
  frame();
  expect(box()).not.toBeNull();
  // A pointer let go over the panel, with the page's element still capturing it.
  top = panel;
  events.length = 0;
  card.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  expect(events).toEqual([]);
});

it('drops a click whose own `pick` disarmed picking, or armed it again', () => {
  const el = document.body.appendChild(document.createElement('i'));
  let during = () => {};
  const { a, events } = setup([el], {
    pick: () => {
      during();
      return el;
    },
  });
  under(() => el);
  const click = (then: () => void) => {
    a.send({ kind: 'arm', on: true });
    events.length = 0;
    during = then;
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });
    el.dispatchEvent(ev);
    return [ev.defaultPrevented, events.map((e) => (e.kind === 'arming' ? e.on : e.kind))];
  };
  const off = () => a.send({ kind: 'arm', on: false });
  const again = () => {
    off();
    a.send({ kind: 'arm', on: true });
  };
  expect(click(off)).toEqual([false, [false]]);
  expect(click(again)).toEqual([false, [false, true]]);
  const throwing = () => {
    again();
    throw new Error('pick');
  };
  expect(click(throwing)).toEqual([false, [false, true]]);
  expect(click(() => a.send({ kind: 'arm', on: true, viewer: 'other', seq: 1 }))).toEqual([
    false,
    [true],
  ]);
  expect(lastOf(events, 'arming')).toMatchObject({ on: true, viewer: 'other', seq: 1 });
});

it('says picking ended, and makes the pick, where the outline of a hovered row throws', () => {
  const el = document.body.appendChild(document.createElement('i'));
  let bad = false;
  const { a, events } = setup([el], {
    outline: () => {
      if (bad) throw new Error('outline');
      return new DOMRect(1, 1, 1, 1);
    },
  });
  under(() => el);
  a.send({
    kind: 'outline',
    subject: lastOf(events, 'subjects')?.subjects[0]?.id as number,
  });
  // A listener's error reaches the window, not the caller of `dispatchEvent`.
  const errors: unknown[] = [];
  const caught = (ev: ErrorEvent) => {
    ev.preventDefault();
    errors.push(ev.error);
  };
  window.addEventListener('error', caught);
  try {
    for (const end of [
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      new MouseEvent('click', { bubbles: true, detail: 1 }),
    ]) {
      bad = false;
      a.send({ kind: 'arm', on: true });
      events.length = 0;
      bad = true;
      try {
        el.dispatchEvent(end);
      } catch (err) {
        errors.push(err);
      }
      expect(events[0]).toEqual({ kind: 'arming', on: false });
    }
    expect(events.some((e) => e.kind === 'picked' && e.subject !== null)).toBe(true);
    expect(errors).toEqual([new Error('outline'), new Error('outline')]);
  } finally {
    window.removeEventListener('error', caught);
    bad = false;
  }
});

it('outlines the latest hover of the panels left, whichever panel’s ends', () => {
  const lefts = new Map<unknown, number>();
  const subjects = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];
  subjects.forEach((s, i) => {
    lefts.set(s, 10 * (i + 1));
  });
  const { a, events } = setup(subjects, {
    outline: (s) => new DOMRect(lefts.get(s), 0, 5, 5),
  });
  const id = (label: string) =>
    lastOf(events, 'subjects')?.subjects.find((s) => s.label === label)?.id as number;
  const hover = (viewer: string | undefined, label: string | null) =>
    a.send({
      kind: 'outline',
      subject: label === null ? null : id(label),
      ...(viewer === undefined ? {} : { viewer }),
    });
  const left = () => box()?.style.left;
  hover('one', 'a');
  hover('two', 'b');
  expect(left()).toBe('20px');
  hover('one', null);
  expect(left()).toBe('20px');
  hover('one', 'c');
  hover('one', null);
  expect(left()).toBe('20px');
  hover('two', null);
  expect(box()).toBeNull();
  // A panel too old to name itself clears whatever shows.
  hover('one', 'a');
  hover(undefined, 'b');
  hover(undefined, null);
  expect(box()).toBeNull();
  hover('one', null);
  expect(box()).toBeNull();
});

it('selects the subject of a page pick in another mix though the circles there cannot be drawn', () => {
  const el = document.body.appendChild(document.createElement('i'));
  let bad = false;
  const { a, events } = setup([el], {
    screen: (x, y) => {
      if (bad) throw new Error('screen');
      return { x, y };
    },
  });
  const other = mix<unknown, { x: number }>(K, { name: 'follow-other' });
  disposers.push(() => other.close());
  const idOf = (name: string) =>
    lastOf(events, 'mixes')?.mixes.find((m) => m.name === name)?.id as number;
  a.send({ kind: 'mix', id: idOf('follow-other') });
  a.send({ kind: 'circles', on: true });
  a.send({ kind: 'arm', on: true });
  under(() => el);
  bad = true;
  const errors = thrownLater(() =>
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })),
  );
  expect(messages(errors)).toEqual(['screen']);
  expect(lastOf(events, 'picked')).toMatchObject({
    mix: idOf('follow'),
    subject: expect.any(Number),
  });
  expect(circles()).toBeNull();
});

describe('with no frame made', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('hears of a hold another panel takes and frees, and nothing while nothing changes', () => {
    const { a, events } = setup([]);
    const { a: b, events: heard } = watching();
    vi.advanceTimersByTime(500);
    a.send({ kind: 'hold', on: true });
    vi.advanceTimersByTime(500);
    expect(lastOf(heard, 'hold')?.hold.state).toBe('elsewhere');
    a.send({ kind: 'hold', on: false });
    vi.advanceTimersByTime(500);
    expect(lastOf(heard, 'hold')?.hold.state).toBe('free');
    events.length = 0;
    heard.length = 0;
    vi.advanceTimersByTime(5000);
    expect([...events, ...heard]).toEqual([]);
    b.dispose();
  });

  it('lists a bounded voice cued on a paused mix, with its marks, and draws its circle', () => {
    const { a, m, events } = setup([]);
    a.send({ kind: 'circles', on: true });
    m.rate = 0;
    expect(circles()?.querySelectorAll('path').length).toBe(1);
    const v = m.cue({ patch: still, weight: () => 1, within: { x: 50, y: 0, r: 5 } });
    vi.advanceTimersByTime(500);
    frame();
    expect(lastOf(events, 'voices')?.voices.map((x) => x.id)).toContain(v.id);
    expect(lastOf(events, 'marks')?.marks.map((x) => x.voice)).toContain(v.id);
    expect(circles()?.querySelectorAll('path').length).toBe(2);
  });

  it('follows circles only while the picked mix has one, and again once one is cued', () => {
    const { a, m, events } = setup([]);
    const plain = mix<unknown, { x: number }>(K, { name: 'follow-unbounded' });
    disposers.push(() => plain.close());
    plain.plot([{}], new Float64Array([0, 0]));
    plain.cue({ patch: still });
    plain.sync(0);
    a.send({ kind: 'circles', on: true });
    expect(circles()).not.toBeNull();
    const idOf = (name: string) =>
      lastOf(events, 'mixes')?.mixes.find((x) => x.name === name)?.id as number;
    a.send({ kind: 'mix', id: idOf('follow-unbounded') });
    expect(circles()).toBeNull();
    expect(queued.size).toBe(0);
    const v = plain.cue({ patch: still, weight: () => 1, within: { x: 0, y: 0, r: 5 } });
    vi.advanceTimersByTime(500);
    expect(circles()?.querySelectorAll('path').length).toBe(1);
    expect(queued.size).toBe(1);
    v.fade({ over: 0 });
    plain.sync(16);
    vi.advanceTimersByTime(500);
    frame();
    expect(circles()).toBeNull();
    expect(queued.size).toBe(0);
    a.send({ kind: 'mix', id: idOf('follow') });
    expect(circles()?.querySelectorAll('path').length).toBe(1);
    m.close();
    expect(circles()).toBeNull();
  });

  it('sends the voices and the hold though the labels throw', () => {
    let bad = false;
    const { a, m, events } = setup([{}], {}, () => {
      if (bad) throw new Error('label');
      return 's';
    });
    a.send({ kind: 'circles', on: false });
    bad = true;
    const v = m.cue({ patch: still });
    m.grid = 20;
    const errors = thrownLater(() => vi.advanceTimersByTime(500));
    expect(messages(errors)).toEqual(['label']);
    expect(lastOf(events, 'voices')?.voices.map((x) => x.id)).toContain(v.id);
    expect(lastOf(events, 'hold')?.hold.grid).toBe(20);
    expect(lastOf(events, 'mixes')?.mixes[0]?.grid).toBe(20);
  });
});

it('draws the circle of a ball over two axes, by the axes the mix has now', () => {
  const { a, m, events } = setup([]);
  m.cue({ patch: still, weight: () => 1, within: { x: 10, r: 5 } });
  m.cue({ patch: still, weight: () => 1, within: { x: 10, y: 0, z: 3, r: 5 } });
  a.send({ kind: 'circles', on: true });
  const plotted = (axes: 1 | 2 | 3) => {
    m.plot([{}], new Float64Array(axes), { axes });
    frame();
    a.send({ kind: 'circles', on: true });
    const listed = lastOf(events, 'voices')?.voices.filter((v) => v.circled).length;
    const drawn = [...document.querySelectorAll('[data-blits-panel="circles"] path')];
    expect(drawn.length).toBe(listed);
    return drawn.map((p) => p.getAttribute('d')?.split('L')[0]);
  };
  expect(plotted(2)).toEqual(['M5 0', 'M15 0', 'M15 0']);
  expect(plotted(1)).toEqual([]);
  expect(plotted(3)).toEqual([]);
  expect(plotted(2)).toEqual(['M5 0', 'M15 0', 'M15 0']);
});

it('waits for two-dimensional positions before drawing an around voice', () => {
  const m = mix<unknown, { x: number }>(K);
  disposers.push(() => m.close());
  const v = m.cue({ patch: still, weight: m.around({ x: 20, y: 20, r: 10 }) });
  const { a, events } = watching();
  a.send({ kind: 'circles', on: true });
  const circled = () =>
    lastOf(events, 'voices')?.voices.find((voice) => voice.id === v.id)?.circled;
  expect(circled()).toBe(false);
  expect(circles()).toBeNull();
  m.plot([{}], new Float64Array([20, 20]));
  a.send({ kind: 'circles', on: true });
  expect(circled()).toBe(true);
  expect(circles()).not.toBeNull();
});

it('publishes a circle toggle before a screen callback’s toggle', () => {
  let during = () => {};
  const { a, events } = setup([], {
    screen: (x, y) => {
      during();
      return { x, y };
    },
  });
  during = () => {
    during = () => {};
    a.send({ kind: 'circles', on: false });
  };
  events.length = 0;
  a.send({ kind: 'circles', on: true });
  expect(events.filter((e) => e.kind === 'circles').map((e) => e.on)).toEqual([true, false]);
  expect(circles()).toBeNull();
});

it.each([false, true])(
  'keeps the replacement circles when the old screen mapping throws: %s',
  (bad) => {
    let during = () => {};
    const { a, m, events } = setup([], {
      screen: (x, y) => {
        during();
        return { x, y };
      },
    });
    m.cue({ patch: still, weight: () => 1, within: { x: 20, y: 0, r: 5 } });
    const other = mix<unknown, { x: number }>(K, { name: 'replacement' });
    disposers.push(() => other.close());
    other.plot([{}], new Float64Array([0, 0]));
    for (const x of [100, 200])
      other.cue({ patch: still, weight: () => 1, within: { x, y: 0, r: 5 } });
    const id = lastOf(events, 'mixes')?.mixes.find((mix) => mix.name === 'replacement')
      ?.id as number;
    a.send({ kind: 'circles', on: true });
    during = () => {
      during = () => {};
      a.send({ kind: 'mix', id });
      if (bad) throw new Error('screen');
    };
    expect(messages(frame())).toEqual(bad ? ['screen'] : []);
    expect(
      [...(circles()?.querySelectorAll('path') ?? [])].map(
        (p) => p.getAttribute('d')?.split(' ')[0],
      ),
    ).toEqual(['M105', 'M205']);
  },
);

it('picks the clicked subject before a label callback’s newer pick', () => {
  const el = document.body.appendChild(document.createElement('i'));
  let during = () => {};
  const { a, events } = setup([el, 'other'], {}, () => {
    during();
    return 'subject';
  });
  const [clicked, other] = lastOf(events, 'subjects')?.subjects ?? [];
  under(() => el);
  a.send({ kind: 'arm', on: true });
  events.length = 0;
  during = () => {
    during = () => {};
    a.send({ kind: 'subject', id: other?.id as number });
  };
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  expect(events.filter((e) => e.kind === 'picked').map((e) => e.subject)).toEqual([
    clicked?.id,
    other?.id,
  ]);
});

it('clears the overlay when the selected mix closes from its screen mapping', () => {
  let during = () => {};
  const { a, m, events } = setup([], {
    screen: (x, y) => {
      during();
      return { x, y };
    },
  });
  during = () => {
    during = () => {};
    m.close();
  };
  events.length = 0;
  a.send({ kind: 'circles', on: true });
  expect(events.filter((e) => e.kind === 'circles' || e.kind === 'picked')).toEqual([
    { kind: 'circles', on: true },
    { kind: 'picked', mix: null, subject: null },
  ]);
  expect(circles()).toBeNull();
});
