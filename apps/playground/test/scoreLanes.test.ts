// @vitest-environment happy-dom
import { type Clip, ScoreLanes, type ScoreLanesProps } from '@pg/widgets/ScoreLanes';
import { linkTime } from '@pg/widgets/ScoreLanes/link';
import { tickTimes } from '@pg/widgets/ScoreLanes/Marks';

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

const clip = (c: Partial<Clip>): Clip => ({
  id: 'a',
  lane: 0,
  label: 'a',
  hue: 200,
  start: 0,
  pass: 500,
  passes: 2,
  fadeIn: 0,
  fadeOut: 0,
  spread: 0,
  freezeBefore: false,
  freezeAfter: false,
  ...c,
});

function mount(props: Partial<ScoreLanesProps>) {
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  const all: ScoreLanesProps = {
    clips: [],
    links: [],
    duration: 4000,
    playhead: 0,
    selected: null,
    onSelect: () => {},
    onEdit: () => {},
    onScrub: () => {},
    ...props,
  };
  act(() => root?.render(createElement(ScoreLanes, all)));
  const svg = host.querySelector('svg[aria-label="score"]') as SVGSVGElement;
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 100 }) as DOMRect;
  return svg;
}
const pointer = (el: Element, type: string, clientX: number, init: PointerEventInit = {}) =>
  act(() => {
    el.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        clientX,
        clientY: 40,
        ...init,
      }),
    );
  });

describe('ScoreLanes', () => {
  it('holds a drag on the score, which outlives the handle that began it', () => {
    const held: Element[] = [];
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(function (this: Element) {
      held.push(this);
    });
    const svg = mount({ clips: [clip({ passes: Number.POSITIVE_INFINITY })] });
    const arrow = svg.querySelector('[aria-label="end a\'s loop"]') as Element;
    pointer(arrow, 'pointerdown', 990);
    pointer(svg, 'pointermove', 600);
    expect(svg.querySelector('[aria-label="end a\'s loop"]')).toBeNull();
    expect(held).toEqual([svg]);
  });

  it('drops a drag that loses the pointer, with no edit', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const svg = mount({ clips: [clip({ passes: Number.POSITIVE_INFINITY })], onEdit });
    pointer(svg.querySelector('[aria-label="end a\'s loop"]') as Element, 'pointerdown', 990);
    pointer(svg, 'pointermove', 600);
    pointer(svg, 'lostpointercapture', 600);
    pointer(svg, 'pointermove', 700);
    pointer(svg, 'pointerup', 700);
    expect(onEdit).not.toHaveBeenCalled();
  });

  it.each([false, true])('reports the scrub lifetime when lanes are open=%s', (open) => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onScrubbing = vi.fn();
    const svg = mount({ onScrubbing, open });
    const ruler = svg.querySelector('[role="slider"]') as Element;
    pointer(open ? ruler : svg, 'pointerdown', 380);
    pointer(svg, 'pointermove', 450);
    pointer(svg, 'pointercancel', 450);
    expect(onScrubbing.mock.calls).toEqual([[true], [false]]);
  });

  it('scrubs to 0 when the pointer runs left of the time axis', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onScrub = vi.fn();
    const svg = mount({ onScrub });
    pointer(svg.querySelector('[aria-label="playhead"]') as Element, 'pointerdown', 500);
    pointer(svg, 'pointermove', 10);
    expect(onScrub).toHaveBeenLastCalledWith(0);
  });

  it('starts no edit or scrub from a secondary mouse button', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const onScrub = vi.fn();
    const svg = mount({ clips: [clip({})], onEdit, onScrub });
    pointer(svg.querySelector('[aria-label^="a,"]') as Element, 'pointerdown', 200, { button: 2 });
    pointer(svg, 'pointermove', 400, { button: -1 });
    pointer(svg, 'pointerup', 400, { button: 2 });
    pointer(svg.querySelector('[aria-label="playhead"]') as Element, 'pointerdown', 500, {
      button: 2,
    });
    expect(onEdit).not.toHaveBeenCalled();
    expect(onScrub).not.toHaveBeenCalled();
    act(() => root?.unmount());
    const strips = mount({ clips: [clip({})], onScrub, open: false });
    pointer(strips, 'pointerdown', 500, { button: 2 });
    expect(onScrub).not.toHaveBeenCalled();
  });

  it('keeps a gesture to the pointer that began it', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const svg = mount({ clips: [clip({})], onEdit });
    const body = svg.querySelector('[aria-label^="a,"]') as Element;
    pointer(body, 'pointerdown', 200);
    pointer(body, 'pointerdown', 300, { pointerId: 2 });
    pointer(svg, 'pointermove', 900, { pointerId: 2 });
    pointer(svg, 'pointerup', 900, { pointerId: 2 });
    expect(onEdit).not.toHaveBeenCalled();
    pointer(svg, 'pointermove', 400);
    pointer(svg, 'pointerup', 400);
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit.mock.calls[0]?.[0]).toMatchObject({ kind: 'move' });

    act(() => root?.unmount());
    const onScrub = vi.fn();
    const strips = mount({ clips: [clip({})], onScrub, open: false });
    pointer(strips, 'pointerdown', 500);
    pointer(strips, 'pointerdown', 700, { pointerId: 2 });
    pointer(strips, 'pointerup', 700, { pointerId: 2 });
    pointer(strips, 'pointermove', 300);
    expect(onScrub).toHaveBeenCalledTimes(2);
  });

  it('scrubs to where the pointer is let go', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onScrub = vi.fn();
    const svg = mount({ onScrub, labelWidth: 0 });
    pointer(svg.querySelector('[aria-label="playhead"]') as Element, 'pointerdown', 100);
    pointer(svg, 'pointerup', 500);
    expect(onScrub).toHaveBeenLastCalledWith(2000);
    act(() => root?.unmount());
    const strips = mount({ onScrub, open: false, labelWidth: 0 });
    pointer(strips, 'pointerdown', 100);
    pointer(strips, 'pointerup', 750);
    expect(onScrub).toHaveBeenLastCalledWith(3000);
  });

  it('groups a dropped label only over the label column', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const clips = [clip({}), clip({ id: 'b', label: 'b', lane: 1 })];
    const svg = mount({ clips, onEdit });
    const label = () => [...svg.querySelectorAll('text')].find((t) => t.textContent === 'a');
    // Two lanes: 96 units tall in a 100 px box, so lane 1 is y 60..96.
    pointer(label() as Element, 'pointerdown', 20, { clientY: 40 });
    pointer(svg, 'pointerup', -30, { clientY: 80 });
    expect(onEdit).not.toHaveBeenCalled();
    pointer(label() as Element, 'pointerdown', 20, { clientY: 40 });
    pointer(svg, 'pointerup', 30, { clientY: 80 });
    expect(onEdit).toHaveBeenCalledWith({ clip: 'a', kind: 'group', with: 'b' });
  });

  it('commits a clip drag where the pointer is let go', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const svg = mount({ clips: [clip({ pass: 1000, passes: 1 })], onEdit, labelWidth: 0 });
    const body = () => svg.querySelector('[aria-label^="a,"]') as Element;
    pointer(body(), 'pointerdown', 100);
    pointer(svg, 'pointermove', 200);
    pointer(svg, 'pointerup', 350);
    expect(onEdit).toHaveBeenLastCalledWith({ clip: 'a', kind: 'move', start: 1000 });
    pointer(body(), 'pointerdown', 100);
    pointer(svg, 'pointerup', 150);
    expect(onEdit).toHaveBeenLastCalledWith({ clip: 'a', kind: 'move', start: 200 });
    expect(onEdit).toHaveBeenCalledTimes(2);
  });

  it('ends an open loop when its arrow is clicked, as Enter does', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const svg = mount({ clips: [clip({ passes: Number.POSITIVE_INFINITY })], onEdit });
    pointer(svg.querySelector('[aria-label="end a\'s loop"]') as Element, 'pointerdown', 990);
    pointer(svg, 'pointerup', 990);
    expect(onEdit).toHaveBeenCalledWith({ clip: 'a', kind: 'passes', passes: 1 });
  });

  it('keeps a link on the clip it anchors to while that clip is dragged', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const clips = [clip({ pass: 1000, passes: 1 }), clip({ id: 'b', label: 'b', lane: 1 })];
    const links = [
      { from: { clip: 'b', edge: 'start' as const }, to: { clip: 'a', edge: 'end' as const } },
    ];
    const svg = mount({ clips, links, labelWidth: 0 });
    const link = () => svg.querySelector('path[d^="M"]')?.getAttribute('d') ?? '';
    expect(link().startsWith('M250 ')).toBe(true);
    pointer(svg.querySelector('[aria-label^="a,"]') as Element, 'pointerdown', 100);
    pointer(svg, 'pointermove', 200);
    expect(link().startsWith('M350 ')).toBe(true);
  });

  it('draws no link to a named mark its clip no longer has', () => {
    const clips = [clip({}), clip({ id: 'b', label: 'b', lane: 1 })];
    const to = (mark: string) => ({ clip: 'a', edge: 'end' as const, mark });
    const from = { clip: 'b', edge: 'start' as const };
    const svg = mount({ clips, links: [{ from, to: to('peak') }] });
    expect(svg.querySelector('path[d^="M"]')).toBeNull();
    act(() => root?.unmount());
    const unfixed = mount({ clips, links: [{ from, to: to('out') }] });
    expect(unfixed.querySelector('path[d^="M"]')).not.toBeNull();
  });

  it('draws a track whose samples share a time with no duplicate keys', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    mount({
      clips: [clip({})],
      tracks: new Map([
        [
          'a',
          { at: [0, 0, 500], length: 1000, weights: [1, 1, 1], colors: ['red', 'blue', 'green'] },
        ],
      ]),
    });
    expect(error).not.toHaveBeenCalled();
  });
});

it('keeps the full fade range when the clip extends past the viewport', () => {
  const svg = mount({
    duration: 1000,
    clips: [clip({ start: 900, pass: 1000, passes: 1, fadeIn: 300 })],
  });
  const fade = svg.querySelector('[aria-label="a fade in"]');
  expect(fade?.getAttribute('aria-valuenow')).toBe('300');
  expect(fade?.getAttribute('aria-valuemax')).toBe('1000');
});

it('gives touching fade handles separate hit regions and paints them over the pass handle', () => {
  const svg = mount({ clips: [clip({ fadeIn: 1000 })] });
  const begin = svg.querySelector('[aria-label="a fade in"]');
  const end = svg.querySelector('[aria-label="a fade out"]');
  const passes = svg.querySelector('[aria-label="a passes"]');
  expect(begin?.getAttribute('cx')).toBe(end?.getAttribute('cx'));
  expect(begin?.getAttribute('cy')).not.toBe(end?.getAttribute('cy'));
  expect(passes?.compareDocumentPosition(end as Element)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

it.each([
  { start: 3000, passes: 1 },
  { start: 3000, passes: Infinity },
  { passes: 0, stops: [] },
  { passes: Infinity, stops: [] },
])('hides an out-of-view or nonoperable pass handle (%o)', (props) => {
  const svg = mount({ duration: 2000, clips: [clip(props)] });
  expect(svg.querySelector('[aria-label="a passes"], [aria-label="end a\'s loop"]')).toBeNull();
});

it.each([
  [{ into: 375, passes: 0.25, stops: [0.25, 1.25] }, '0.25', '0.25', '1.25'],
  [{ passes: Infinity, cut: { at: 1500, fade: 0 } }, '3', '1', '3'],
] as const)(
  'gives fractional and cut pass positions usable slider values',
  (props, now, min, max) => {
    const svg = mount({ clips: [clip(props)] });
    const passes = svg.querySelector('[aria-label="a passes"]');
    expect(passes?.getAttribute('aria-valuenow')).toBe(now);
    expect(passes?.getAttribute('aria-valuemin')).toBe(min);
    expect(passes?.getAttribute('aria-valuemax')).toBe(max);
  },
);

const group = { id: 'g', label: 'group', lane: 0, depth: 0, start: 2000, end: 3000, hue: 0 };
it('keeps an off-score label keyboard-selectable and omits unsupported folding', () => {
  const onSelect = vi.fn();
  const svg = mount({ duration: 1000, headers: [group], onSelect });
  expect(svg.querySelector('[aria-label="fold group"]')).toBeNull();
  const label = svg.querySelector('text[role="button"]');
  expect(label?.getAttribute('tabindex')).toBe('0');
  act(() => label?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  expect(onSelect).toHaveBeenCalledWith('g');
});

it('leaves the interior selectable and suppresses the solo trace on skipped clips', () => {
  const svg = mount({
    clips: [clip({ skipped: true })],
    tracks: new Map([
      ['a', { at: [0, 500], length: 1000, weights: [1, 1], channel: 'gain', values: [0, 1] }],
    ]),
  });
  expect(
    svg.querySelector('polygon[aria-label$=", skipped"]')?.getAttribute('pointer-events'),
  ).toBe('all');
  expect(svg.querySelector('path[d]')).toBeNull();
  expect(svg.textContent).not.toContain('gain');
});

it('renders coincident hits and repeated inner mark labels without duplicate keys', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  mount({
    headers: [
      {
        ...group,
        start: 0,
        ticks: [100, 100],
        inner: [
          { at: 100, label: 'repeat' },
          { at: 200, label: 'repeat' },
          { at: 200, label: 'repeat' },
        ],
      },
    ],
  });
  expect(error).not.toHaveBeenCalled();
});

it('includes hits at the viewport edge and retains every hit in the visible passes', () => {
  const edge = clip({ pass: 1000, passes: 1, ticks: [500, 1000] });
  expect(tickTimes(edge, 500)).toEqual([500]);
  expect(tickTimes(edge, 1000)).toEqual([500]);
  const looping = clip({ pass: 200, passes: Infinity, ticks: [10, 50, 150] });
  expect(tickTimes(looping, 20000)).toHaveLength(300);
});

it('draws preview links at fade boundaries before a compiled mark is available', () => {
  const cue = clip({ start: 100, fadeIn: 250, fadeOut: 350 });
  expect(linkTime(cue, 'start', 'in', 4000, 0)).toBe(350);
  expect(linkTime(cue, 'end', 'out', 4000, 0)).toBe(1100);
  expect(linkTime({ ...cue, marks: { in: 425, out: 1200 } }, 'start', 'in', 4000, 10)).toBe(435);
});
