// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MarkInfo } from '../src/protocol.js';
import { ChannelPlot } from '../src/ui/ChannelPlot.js';
import { ColorStrip, cellsOf } from '../src/ui/ColorStrip.js';
import { hueColor, voiceHue } from '../src/ui/hue.js';
import { Plan } from '../src/ui/Plan.js';

const mark = (at: number, voice: number, m: string, name: string, track = 'lead'): MarkInfo => ({
  at,
  mark: m,
  voice,
  name,
  track,
  tags: [],
});

const parse = (html: string) => {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host;
};

describe('ChannelPlot', () => {
  it('clips samples outside a given range to the plot', () => {
    const host = parse(
      renderToStaticMarkup(
        createElement(ChannelPlot, {
          label: 'x',
          times: [0, 100, 200, 300],
          series: [{ id: 'x', hue: 0, values: [0, 1, 2, 3] }],
          range: [100, 200],
          playhead: 150,
        }),
      ),
    );
    const path = host.querySelector('path.bp-plot-thick, path.bp-plot-thin') as Element;
    const group = path.closest('g[clip-path]') as Element;
    expect(group).not.toBeNull();
    const id = /url\(#(.+)\)/.exec(group.getAttribute('clip-path') ?? '')?.[1];
    const rect = host.querySelector(`[id="${id}"] rect`);
    expect(rect?.getAttribute('width')).toBe('320');
    expect(rect?.getAttribute('height')).toBe('90');
  });
});

it('draws values of any finite size inside the plot, on an axis labeled in their own size', () => {
  const max = Number.MAX_VALUE;
  for (const [values, tick] of [
    [[-1e308, 0, 1e308], /^-?[\d.]+e30[78]$/],
    [[1e308, 1e308, 1e308], /^[\d.]+e30[78]$/],
    [[-max, 0, max], /^-?[\d.]+e30[78]$/],
    [[1e300, 0, 2e300], /^[\d.]+e(299|300)$/],
  ] as const) {
    const host = parse(
      renderToStaticMarkup(
        createElement(ChannelPlot, {
          label: 'x',
          times: [0, 500, 1000],
          series: [{ id: 'x', hue: 0, values }],
          playhead: 0,
        }),
      ),
    );
    const d = host.querySelector('path.bp-plot-thin')?.getAttribute('d') ?? '';
    const ys = d
      .split(/[ML]/)
      .slice(1)
      .map((p) => Number(p.split(' ')[1]));
    expect(ys).toHaveLength(3);
    for (const y of ys) expect(y > 0 && y < 90).toBe(true);
    if (values[1] === 0 && values[0] < 0) expect(ys[1]).toBeCloseTo(45);
    const ticks = [...host.querySelectorAll('[data-plot-element="tick-label"][data-axis="y"]')].map(
      (t) => t.textContent ?? '',
    );
    expect(ticks.length).toBeGreaterThan(0);
    for (const t of ticks) if (t !== '0') expect(t).toMatch(tick);
  }
});

it('names every series whose line is under the pointer, in a shadow root too', async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const shadow = document.createElement('div').attachShadow({ mode: 'open' });
  document.body.append(shadow.host);
  const host = shadow.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const render = (last: number) =>
    act(async () =>
      root.render(
        createElement(ChannelPlot, {
          label: 'x',
          times: [0, 1000],
          series: [
            { id: 'solo', label: 'fade', hue: 0, values: [0, last] },
            { id: 'cross', hue: 90, values: [1, 0] },
            { id: 'mix', hue: 0, values: [0, 1], thick: true },
          ],
          playhead: 0,
        }),
      ),
    );
  try {
    await render(1);
    const traces = [...host.querySelectorAll('g[clip-path] > g > path')];
    const titles = () => traces.map((p) => p.querySelector('title')?.textContent);
    // Topmost first, as a browser answers.
    const move = (...hit: number[]) =>
      act(async () => {
        shadow.elementsFromPoint = () => hit.map((i) => traces[i] as Element);
        traces[hit[0] as number]?.dispatchEvent(new Event('pointermove', { bubbles: true }));
      });
    expect(titles()).toEqual(['fade', 'cross', 'mix']);
    const surface = host.querySelector('rect[pointer-events="all"]');
    shadow.elementsFromPoint = () => [];
    await act(async () =>
      surface?.dispatchEvent(new PointerEvent('pointermove', { bubbles: true })),
    );
    shadow.elementsFromPoint = () => traces.slice(1);
    await render(1.5);
    expect(titles()).toEqual(['fade', 'cross\nmix', 'cross\nmix']);
    shadow.elementsFromPoint = () => [];
    await render(1.6);
    expect(titles()).toEqual(['fade', 'cross', 'mix']);
    shadow.elementsFromPoint = () => traces.slice(1);
    await render(1.7);
    expect(titles()).toEqual(['fade', 'cross\nmix', 'cross\nmix']);
    await move(2, 0);
    expect(titles()).toEqual(['fade\nmix', 'cross', 'fade\nmix']);
    await move(2, 1, 0);
    expect(titles()).toEqual(Array(3).fill('fade\ncross\nmix'));
    let hits = 0;
    shadow.elementsFromPoint = () => {
      hits++;
      return traces.slice(1);
    };
    await render(2);
    expect(titles()).toEqual(['fade', 'cross\nmix', 'cross\nmix']);
    await act(async () =>
      traces[1]?.dispatchEvent(new PointerEvent('pointerout', { bubbles: true })),
    );
    expect(titles()).toEqual(['fade', 'cross', 'mix']);
    hits = 0;
    await render(3);
    expect(hits).toBe(0);
  } finally {
    await act(async () => root.unmount());
    shadow.host.remove();
  }
});

describe('ColorStrip', () => {
  const half = ['rgb(255 0 0 / 0.5)'];
  it('shows the last sample at the right edge', () => {
    const cells = cellsOf([0, 50, 100], [['a'], ['b'], ['c']], (t) => t, 100);
    expect(cells.map((c) => [c.x0, c.x1, c.colors[0]])).toEqual([
      [0, 50, 'a'],
      [50, 99, 'b'],
      [99, 100, 'c'],
    ]);
  });
  it('leaves the last pixel to the sample before one that starts at the right edge and runs on', () => {
    const cells = cellsOf([0, 100, 200], [['red'], ['green'], ['blue']], (t) => t, 100);
    expect(cells).toEqual([{ x0: 0, x1: 100, colors: ['red'] }]);
  });
  it('never paints two samples over one pixel', () => {
    const times = Array.from({ length: 720 }, (_, i) => i * (1000 / 60));
    const colors = times.map(() => half);
    const cells = cellsOf(times, colors, (t) => (t / 12_000) * 320, 320);
    for (let i = 1; i < cells.length; i++)
      expect(cells[i]?.x0).toBeGreaterThanOrEqual(cells[i - 1]?.x1 as number);
    expect(cells.every((c) => c.x1 > c.x0)).toBe(true);
  });
});

it('a missing color sample clears any earlier sample in its pixel', () => {
  const times = [9, 10.1, 10.8, 12];
  const cells = cellsOf(times, [['green'], ['red'], undefined, ['blue']], (t) => t, 320);
  expect(cells).toEqual([
    { x0: 9, x1: 10, colors: ['green'] },
    { x0: 12, x1: 13, colors: ['blue'] },
  ]);
});

it('a final sample before the range does not paint even a partial pixel', () => {
  expect(cellsOf([99.5], [['red']], (t) => t - 100, 320)).toEqual([]);
  expect(cellsOf([99.5, 101], [['red'], ['blue']], (t) => t - 100, 320)[0]).toEqual({
    x0: 0,
    x1: 1,
    colors: ['red'],
  });
});

it('merges adjacent voice marks and keeps the final tooltip inside plan geometry', () => {
  const host = parse(
    renderToStaticMarkup(
      createElement(Plan, {
        marks: [
          { at: 0, mark: 'start', voice: 1, name: 'first', track: 'lead', tags: [] },
          { at: 50, mark: 'end', voice: 1, name: 'first', track: 'lead', tags: [] },
          { at: 50, mark: 'start', voice: 2, name: 'second', track: 'lead', tags: [] },
          { at: 90, mark: 'end', voice: 2, name: 'second', track: 'lead', tags: [] },
          { at: 100, mark: 'start', voice: 3, name: 'edge', track: 'lead', tags: [] },
          { at: 101, mark: 'start', voice: 4, name: 'beyond', track: 'lead', tags: [] },
          { at: 100, mark: null, voice: null, name: 'long announcement', track: null, tags: [] },
        ],
        voices: [],
        range: [0, 100],
        playhead: 40,
        width: 320,
      }),
    ),
  );
  const middle = host.querySelectorAll('line.bp-plan-tick[x1="160"] title');
  expect(middle).toHaveLength(1);
  expect(middle[0]?.textContent).toMatch(/first end.*\nsecond start/);
  expect(host.querySelector('[aria-label^="beyond"]')).toBeNull();
  expect(host.querySelector('[aria-label^="edge:"]')).toBeNull();
  expect(host.querySelector('line.bp-plan-tick[x1="320"] title')?.textContent).toContain('edge');
  expect(host.querySelector('line.bp-plan-said title')?.textContent).toContain('long announcement');
  expect([...host.querySelectorAll('text')].map((t) => t.textContent)).not.toContain(
    'long announcement',
  );
});

const plan = (marks: MarkInfo[]) =>
  parse(
    renderToStaticMarkup(
      createElement(Plan, { marks, voices: [], range: [0, 320], playhead: 0, width: 320 }),
    ),
  );

describe('a voice that runs past the axis', () => {
  it('is drawn over its visible stretch alone, bar and arrow under one title', () => {
    const host = plan([
      mark(-50, 1, 'start', 'before', 'a'),
      mark(100, 2, 'start', 'inside', 'b'),
      mark(318, 3, 'start', 'late', 'c'),
    ]);
    const drawn = ['before', 'inside', 'late'].map((name) => {
      const g = host.querySelector(`[aria-label^="${name}:"]`);
      const bar = g?.querySelector('rect');
      return [
        bar ? [bar.getAttribute('x'), bar.getAttribute('width')] : null,
        g?.querySelector('path')?.getAttribute('d'),
        [...(g?.querySelectorAll('title') ?? [])].map((t) => t.textContent),
      ];
    });
    expect(drawn).toEqual([
      [['0', '314'], 'M314 12l6 3.5l-6 3.5z', ['before: no end known: plays on']],
      [['100', '214'], 'M314 12l6 3.5l-6 3.5z', ['inside: no end known: plays on']],
      [null, 'M318 12l2 3.5l-2 3.5z', ['late: no end known: plays on']],
    ]);
  });

  it('keeps its arrow clear of the one on the next row', () => {
    const host = plan([mark(10, 1, 'start', 'one'), mark(20, 2, 'start', 'two')]);
    const [one, two] = ['one', 'two'].map((name) => {
      const g = host.querySelector(`[aria-label^="${name}:"]`) as Element;
      const row = Number(/ (\d+)\)/.exec(g.parentElement?.getAttribute('transform') ?? '')?.[1]);
      const [, top, half] =
        /^M\S+ (\S+)l\S+ (\S+)l/.exec(g.querySelector('path')?.getAttribute('d') ?? '') ?? [];
      return { top: row + Number(top), bottom: row + Number(top) + 2 * Number(half) };
    }) as [{ top: number; bottom: number }, { top: number; bottom: number }];
    expect(two.top).toBeGreaterThanOrEqual(one.bottom);
  });
});

it('draws each voice on a shared track in its own hue, as the weight plot does', () => {
  const host = plan([
    mark(10, 1, 'start', 'one'),
    mark(100, 1, 'end', 'one'),
    mark(100, 2, 'start', 'two'),
    mark(200, 2, 'end', 'two'),
  ]);
  const hue = (id: number) => hueColor(voiceHue(id));
  expect([...host.querySelectorAll('.bp-plan-bar')].map((bar) => bar.getAttribute('fill'))).toEqual(
    [hue(1), hue(2)],
  );
  expect(
    [...host.querySelectorAll('.bp-plan-tick')].map((tick) => tick.getAttribute('stroke')),
  ).toEqual([hue(1), 'var(--wzl-fg-muted)', hue(2)]);
});

it('gives a voice canceled before it began its ticks and no bar', () => {
  const cut = (at: number, m: string): MarkInfo => ({
    ...mark(at, 1, m, 'cut'),
    unplayed: true as const,
  });
  for (const marks of [
    [cut(50, 'out'), cut(50, 'end')],
    [mark(50, 1, 'end', 'cut'), mark(100, 1, 'start', 'cut')],
  ]) {
    const host = plan(marks);
    expect(host.querySelector('.bp-plan-bar')).toBeNull();
    expect(host.querySelector('[aria-label^="cut:"]')).toBeNull();
    expect(host.querySelector('.bp-plan-tick[x1="50"] title')?.textContent).toContain('cut end');
  }
});

it('draws the playhead only inside the span a plot shows, its ends included', () => {
  const at = (playhead: number) => {
    const shared = { label: 'x', times: [0, 1000], range: [200, 800] as const, playhead };
    const plots = [
      createElement(ChannelPlot, { ...shared, series: [{ id: 'x', hue: 0, values: [0, 1] }] }),
      createElement(ColorStrip, { ...shared, colors: [['red'], ['blue']] }),
    ];
    return plots.map(
      (plot) =>
        /<line class="bp-(?:plot|strip)-playhead" x1="([^"]+)"/.exec(
          renderToStaticMarkup(plot),
        )?.[1],
    );
  };
  expect([199, 200, 500, 800, 801].map(at)).toEqual([
    [undefined, undefined],
    ['0', '0'],
    ['160', '160'],
    ['320', '320'],
    [undefined, undefined],
  ]);
});

it('paints color samples in axis order even after the clock turns around', () => {
  const paint = (times: number[], colors: string[]) =>
    cellsOf(
      times,
      colors.map((c) => [c]),
      (t) => t / 10,
      200,
    );
  const ascending = paint([0, 1000, 2000], ['red', 'lime', 'blue']);
  expect(paint([2000, 1000, 0], ['blue', 'lime', 'red'])).toEqual(ascending);
  expect(paint([0, 2000, 1000, 1000], ['red', 'blue', 'green', 'lime'])).toEqual(ascending);
});

it('sets the rightmost sample in the last partial pixel', () => {
  for (const width of [0.5, 320.5]) {
    const cells = cellsOf([0, width], [['red'], ['blue']], (t) => t, width);
    expect(cells.at(-1)).toEqual({ x0: Math.floor(width), x1: width, colors: ['blue'] });
  }
});

it('leaves the latest color visible underneath the playhead time', () => {
  const line = (time: number, playhead: number) =>
    parse(
      renderToStaticMarkup(
        createElement(ColorStrip, {
          label: 'x',
          times: [0, time],
          colors: [['red'], ['blue']],
          range: [0, 640],
          playhead,
        }),
      ),
    )
      .querySelector('.bp-strip-playhead')
      ?.getAttribute('x1');
  expect([321, 322, 322.5, 323, 324].map((time) => line(321, time))).toEqual([
    '161.5',
    '161.5',
    '161.5',
    '161.5',
    '162',
  ]);
  expect(line(640, 640)).toBe('320.5');
  expect(line(321, 100)).toBe('50');
});

it('keeps visible cancellation ticks without consuming a bar row', () => {
  const paint = (marks: MarkInfo[]) =>
    parse(
      renderToStaticMarkup(
        createElement(Plan, {
          marks,
          voices: [],
          range: [0, 75],
          playhead: 50,
        }),
      ),
    );
  const legacy = [mark(50, 1, 'end', 'cut'), mark(100, 1, 'start', 'cut')];
  const current = [mark(50, 1, 'out', 'cut'), mark(100, 1, 'end', 'cut')].map(
    (m): MarkInfo => ({
      ...m,
      unplayed: true,
    }),
  );
  for (const cut of [legacy, current]) {
    const alone = paint(cut);
    expect(alone.querySelector('.bp-plan-tick title')?.textContent).toContain('cut');
    expect(alone.querySelector('svg')?.getAttribute('height')).toBe('30');
    const shared = paint([...cut, mark(0, 2, 'start', 'playing'), mark(75, 2, 'end', 'playing')]);
    expect(shared.querySelector('svg')?.getAttribute('height')).toBe('30');
    expect(shared.querySelectorAll('.bp-plan-bar')).toHaveLength(1);
  }
});

it('truncates lane names at whole graphemes', () => {
  for (const [name, prefix] of [
    ['Caffé latte', 'Caff'],
    ['abc👩‍💻 tail', 'abc👩‍💻'],
  ] as const) {
    expect(
      plan([mark(300, 1, 'start', 'voice', name)]).querySelector('.bp-plan-name')?.textContent,
    ).toBe(`${prefix}…`);
  }
});

it('fits joined emoji tick labels and truncates full-width lane text', () => {
  const name = '日'.repeat(35);
  const host = plan([
    mark(0, 1, 'start', 'voice', name),
    { at: 275, voice: null, mark: null, name: '🎬👩‍🎨', track: null, tags: [] },
  ]);
  expect(host.querySelector('.bp-plan-name')?.textContent).toBe(`${'日'.repeat(30)}…`);
  expect(host.querySelector('g[aria-label] > title')?.textContent).toBe(name);
  expect(
    [...host.querySelectorAll('.bp-plan-text')].some((el) => el.textContent === '🎬👩‍🎨'),
  ).toBe(true);
});

it('shades and labels the side the mix is running toward', () => {
  for (const [backward, left, width, label] of [
    [false, '255', '65', '1.30s'],
    [true, '0', '255', '5.10s'],
  ] as const) {
    const host = parse(
      renderToStaticMarkup(
        createElement(Plan, {
          marks: [],
          voices: [],
          range: [0, 6400],
          playhead: 5000,
          ahead: backward ? [0, 5100] : [5100, 6400],
        }),
      ),
    );
    expect(host.querySelector('.bp-plan-playhead')?.getAttribute('x1')).toBe('250');
    const shade = host.querySelector('.bp-plan-ahead');
    expect(shade?.getAttribute('x')).toBe(left);
    expect(shade?.getAttribute('width')).toBe(width);
    expect(host.querySelector('figcaption')?.textContent).toContain(label);
  }
});

it('fits lane and tick labels using the actual SVG text advances when available', async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const proto = Object.getPrototypeOf(
    document.createElementNS('http://www.w3.org/2000/svg', 'text'),
  );
  const old = Object.getOwnPropertyDescriptor(proto, 'getComputedTextLength');
  const segments = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  let measurements = 0;
  Object.defineProperty(proto, 'getComputedTextLength', {
    configurable: true,
    value(this: SVGElement) {
      measurements++;
      const unit = this.classList.contains('bp-plan-name') ? 12 : 15;
      return Array.from(segments.segment(this.textContent ?? '')).length * unit;
    },
  });
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const name = '日'.repeat(35);
  const marks = [
    mark(0, 1, 'start', 'voice', name),
    { at: 275, voice: null, mark: null, name: '🎬👩‍🎨', track: null, tags: [] },
  ];
  const render = (playhead: number) =>
    act(async () =>
      root.render(createElement(Plan, { marks, voices: [], range: [0, 320], playhead })),
    );
  try {
    await render(0);
    expect(host.querySelector('.bp-plan-name')?.textContent).toBe(`${'日'.repeat(25)}…`);
    expect(
      [...host.querySelectorAll('.bp-plan-text')].some((el) => el.textContent === '🎬👩‍🎨'),
    ).toBe(true);
    const first = measurements;
    await render(1);
    expect(measurements).toBe(first);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    if (old === undefined) Reflect.deleteProperty(proto, 'getComputedTextLength');
    else Object.defineProperty(proto, 'getComputedTextLength', old);
  }
});

it('exposes full plan marks and spans in a disclosure that stays open as time moves', async () => {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const name = 'A long lane name that cannot fit across the plan';
  const marks: MarkInfo[] = [
    mark(0, 1, 'start', 'Open voice', name),
    mark(50, 1, 'first', 'Open voice', name),
    mark(50.1, 1, 'second', 'Open voice', name),
    { ...mark(60, 2, 'end', 'Canceled voice', name), unplayed: true },
    ...Array.from({ length: 12 }, (_, i) =>
      mark(100 + i, i + 3, 'start', `Voice ${i + 3}`, `Lane ${i + 2}`),
    ),
    { at: 320, voice: null, mark: null, name: 'Announcement at the edge', track: null, tags: [] },
  ];
  const render = (playhead: number) =>
    act(async () =>
      root.render(createElement(Plan, { marks, voices: [], range: [0, 320], playhead })),
    );
  try {
    await render(0);
    expect(host.querySelector('svg')?.textContent).not.toContain('Lane 13');
    const details = host.querySelector('details') as HTMLDetailsElement;
    expect(details?.open).toBe(false);
    expect(details.querySelector('ul')).toBeNull();
    await act(async () => {
      details.open = true;
      details.dispatchEvent(new Event('toggle'));
    });
    for (const label of [
      'Announcement at the edge',
      name,
      'Open voice first at',
      'Open voice second at',
      'no end known',
      'Canceled voice end at',
      'Lane 13',
    ])
      expect(details.textContent).toContain(label);
    await render(100);
    expect(host.querySelector('details')).toBe(details);
    expect(details.open).toBe(true);
    expect(details.textContent).toContain('Lane 13');
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
