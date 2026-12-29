// @vitest-environment happy-dom
import {
  type Clip,
  type ClipEdit,
  type Header,
  ScoreLanes,
  type ScoreLanesProps,
} from '@pg/widgets/ScoreLanes';
import { linkTime } from '@pg/widgets/ScoreLanes/link';
import { tickTimes } from '@pg/widgets/ScoreLanes/Marks';
import { Arrangement, Controls, Groups } from '@pg/widgets/ScoreLanes/ScoreLanes.stories';

import { act, type ComponentType, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const forge = vi.hoisted(() => ({ args: {} as Record<string, unknown>, update: vi.fn() }));
vi.mock('@weasel-js/forge/preview-api', () => ({ useArgs: () => [forge.args, forge.update] }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let updateScore: (props: Partial<ScoreLanesProps>) => void;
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

// Reflect the edits whose rendering these widget-only fixtures exercise.
function editClips(clips: Clip[], edit: ClipEdit): Clip[] {
  return clips.map((clip) => {
    if (clip.id !== edit.clip) return clip;
    if (edit.kind === 'move') return { ...clip, start: edit.start };
    if (edit.kind === 'passes') return { ...clip, passes: edit.passes };
    if (edit.kind === 'fadeIn' || edit.kind === 'fadeOut') {
      return edit.kind === 'fadeIn' ? { ...clip, fadeIn: edit.ms } : { ...clip, fadeOut: edit.ms };
    }
    return clip;
  });
}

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
    previewEdit: (edit) => ({ ...all, clips: editClips([...all.clips], edit) }),
    ...props,
  };
  updateScore = (props) => {
    Object.assign(all, props);
    root?.render(createElement(ScoreLanes, { ...all }));
  };
  act(() => updateScore({}));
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
        buttons: type === 'pointerup' ? 0 : 1,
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

  it('ends a drag where the button that began it is released, with another still held', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    vi.spyOn(Element.prototype, 'hasPointerCapture').mockReturnValue(true);
    const release = vi
      .spyOn(Element.prototype, 'releasePointerCapture')
      .mockImplementation(() => {});
    const onEdit = vi.fn();
    const clips = [clip({ pass: 1000, passes: 1 })];
    const svg = mount({ clips, onEdit, labelWidth: 0 });
    pointer(svg.querySelector('polygon[aria-label^="a,"]') as Element, 'pointerdown', 100);
    pointer(svg, 'pointermove', 150, { buttons: 3 });
    pointer(svg, 'pointermove', 200, { button: 0, buttons: 2 });
    pointer(svg, 'pointermove', 400, { buttons: 2 });
    pointer(svg, 'pointerup', 400, { button: 2 });
    expect(onEdit.mock.calls).toEqual([[{ clip: 'a', kind: 'move', start: 400 }]]);

    act(() => root?.unmount());
    const onScrub = vi.fn();
    const onScrubbing = vi.fn();
    const strips = mount({ onScrub, onScrubbing, open: false, labelWidth: 0 });
    pointer(strips, 'pointerdown', 100);
    pointer(strips, 'pointermove', 200, { button: 0, buttons: 2 });
    pointer(strips, 'pointermove', 400, { buttons: 2 });
    pointer(strips, 'pointerup', 400, { button: 2 });
    expect(release.mock.calls).toEqual([[1], [1]]);
    expect(onScrub.mock.calls).toEqual([[400], [800]]);
    expect(onScrubbing.mock.calls).toEqual([[true], [false]]);
  });

  it('keeps the selection from a second pointer while a drag is held', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onSelect = vi.fn();
    const h = { id: 'h', lane: 1, depth: 0, label: 'h', hue: 40, start: 0, end: 1000 };
    const svg = mount({ clips: [clip({})], headers: [h], onSelect });
    pointer(svg.querySelector('polygon[aria-label^="a,"]') as Element, 'pointerdown', 200);
    const headerBar = svg.querySelector('polygon[aria-label^="h,"]') as Element;
    pointer(svg, 'pointerdown', 900, { pointerId: 2 });
    const press = () =>
      act(() => headerBar.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    press();
    expect(onSelect.mock.calls).toEqual([['a']]);
    pointer(svg, 'pointerup', 200);
    press();
    pointer(svg, 'pointerdown', 900);
    expect(onSelect.mock.calls).toEqual([['a'], ['h'], [null]]);
  });

  it('leaves the score free to scrub under a press on a locked body, which only selects', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onSelect = vi.fn();
    const onScrub = vi.fn();
    const svg = mount({ clips: [clip({ locked: true })], onSelect, onScrub, labelWidth: 0 });
    pointer(svg.querySelector('polygon[aria-label^="a,"]') as Element, 'pointerdown', 100);
    expect(onSelect.mock.calls).toEqual([['a']]);
    const ruler = svg.querySelector('[aria-label="playhead"]') as Element;
    pointer(ruler, 'pointerdown', 500, { pointerId: 2 });
    expect(onScrub.mock.calls).toEqual([[2000]]);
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

  // The view ends between two of the loop's passes, then on the end of one.
  it.each([6000, 7000])('leaves a loop open when a drag of its arrow returns, at %s ms', (ms) => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const clips = [clip({ start: 1000, pass: 600, passes: Number.POSITIVE_INFINITY })];
    const svg = mount({ clips, onEdit, duration: ms });
    const arrow = () => svg.querySelector('[aria-label="end a\'s loop"]') as Element;
    for (const back of [true, false]) {
      pointer(arrow(), 'pointerdown', 990);
      pointer(svg, 'pointermove', 600);
      if (back) pointer(svg, 'pointermove', 990);
      pointer(svg, 'pointerup', 990);
    }
    expect(onEdit).not.toHaveBeenCalled();
    expect(arrow()).not.toBeNull();
  });

  it.each([true, false])('leaves a loop open when its arrow is let go on another lane', (moves) => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const svg = mount({ clips: [clip({ passes: Number.POSITIVE_INFINITY })], onEdit });
    pointer(svg.querySelector('[aria-label="end a\'s loop"]') as Element, 'pointerdown', 990);
    if (moves) pointer(svg, 'pointermove', 990, { clientY: 90 });
    pointer(svg, 'pointerup', 990, { clientY: 90 });
    expect(onEdit).not.toHaveBeenCalled();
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

it('hides the hit ticks that lie before a clip cued partway through its pass', () => {
  const sought = clip({
    start: 2000,
    pass: 1000,
    passes: 0.5,
    into: 500,
    tickStart: -500,
    ticks: [250, 750],
  });
  expect(tickTimes(sought, 3000)).toEqual([2250]);
});

describe('links and the bars they are dragged between', () => {
  const header = (h: Partial<Header>): Header => ({
    id: 'h',
    lane: 1,
    depth: 0,
    label: 'h',
    hue: 40,
    start: 1000,
    end: 3000,
    ...h,
  });
  /** Score ms to a pointer's x, with no label column. */
  const at = (ms: number) => ms / 4;
  const drop = (rows: Partial<ScoreLanesProps>, ms: number, clientY = 82) => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const a = clip({ pass: 1000, passes: 1 });
    const svg = mount({ labelWidth: 0, onEdit, ...rows, clips: [a, ...(rows.clips ?? [])] });
    pointer(svg.querySelector('polygon[aria-label^="a,"]') as Element, 'pointerdown', 10, {
      altKey: true,
    });
    pointer(svg, 'pointerup', at(ms), { clientY });
    return onEdit.mock.calls[0]?.[0]?.link?.to;
  };

  it('takes a drop where a row’s bar is drawn, at the nearer edge of it', () => {
    expect(drop({ headers: [header({ entry: 500 })] }, 750)).toEqual({ clip: 'h', edge: 'start' });
    act(() => root?.unmount());
    const late = { headers: [header({ entry: 2400 })] };
    expect(drop(late, 2500)).toEqual({ clip: 'h', edge: 'start' });
    act(() => root?.unmount());
    expect(drop(late, 1500)).toBeUndefined();
    act(() => root?.unmount());
    expect(drop({ headers: [header({ end: 1000 })] }, 1012)).toEqual({ clip: 'h', edge: 'end' });
  });

  it.each([
    ['above the clip', false, 61],
    ['below the clip', false, 97],
    ['above the header', true, 72],
    ['below the header', true, 91],
    ['above the clip fade', false, 79],
  ] as const)('leaves the anchor alone when dropped %s', (_, isHeader, y) => {
    const rows = isHeader
      ? { headers: [header({ start: 0 })] }
      : { clips: [clip({ id: 'b', lane: 1, fadeIn: 500 })] };
    expect(drop({ ...rows, laneHeight: 48 }, 100, y)).toBeUndefined();
  });

  it('offers no end on a row that never ends, however near the view’s edge', () => {
    const open = clip({ id: 'b', label: 'b', lane: 1, passes: Infinity });
    expect(drop({ clips: [open] }, 3900)).toEqual({ clip: 'b', edge: 'start' });
    act(() => root?.unmount());
    const cut = { ...open, cut: { at: 3000, fade: 0 } };
    expect(drop({ clips: [cut] }, 2900)).toEqual({ clip: 'b', edge: 'end' });
    act(() => root?.unmount());
    expect(drop({ headers: [header({ end: Infinity })] }, 3900)).toEqual({
      clip: 'h',
      edge: 'start',
    });
  });

  it.each([
    ['open', { pass: 0, passes: Infinity }],
    ['cut', { pass: 0, passes: Infinity, cut: { at: 2000, fade: 0 } }],
    ['fixed', { stops: [] }],
  ])(
    'drags an end link or a move from the right edge of a clip with no passes to edit (%s)',
    (_, c) => {
      vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
      const onEdit = vi.fn();
      const h = header({ start: 0 });
      const svg = mount({ labelWidth: 0, onEdit, clips: [clip(c)], headers: [h] });
      const edge = () => svg.querySelector('[aria-label="a fade in"]')?.previousElementSibling;
      expect(svg.querySelector('[aria-label="a passes"], [aria-label="end a\'s loop"]')).toBeNull();
      pointer(edge() as Element, 'pointerdown', 500, { altKey: true });
      pointer(svg, 'pointerup', 10, { clientY: 85 });
      pointer(edge() as Element, 'pointerdown', 500);
      pointer(svg, 'pointerup', 525);
      expect(onEdit.mock.calls.map(([e]) => e)).toEqual([
        {
          clip: 'a',
          kind: 'link',
          link: { from: { clip: 'a', edge: 'end' }, to: { clip: 'h', edge: 'start' } },
        },
        { clip: 'a', kind: 'move', start: 100 },
      ]);
    },
  );

  it('takes no drop on a row waiting for its placement', () => {
    const b = { id: 'b', label: 'b', lane: 1 };
    expect(drop({ clips: [clip(b)] }, 200)).toEqual({ clip: 'b', edge: 'start' });
    act(() => root?.unmount());
    expect(drop({ clips: [clip({ ...b, pending: true })] }, 200)).toBeUndefined();
  });

  it('drags a link from the nearer edge of a header’s drawn bar', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const clips = [clip({ pass: 1000, passes: 1 })];
    const svg = mount({ labelWidth: 0, onEdit, clips, headers: [header({ entry: 2400 })] });
    const bar = svg.querySelector('polygon[aria-label^="h,"]') as Element;
    pointer(bar, 'pointerdown', at(2450), { altKey: true });
    pointer(svg, 'pointerup', 10);
    expect(onEdit.mock.calls[0]?.[0]?.link.from).toEqual({ clip: 'h', edge: 'start' });
  });

  it.each([
    [1200, 'start'],
    [3900, 'end'],
  ])('drags a link from the nearer edge of an open header, at %s ms', (ms, edge) => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onEdit = vi.fn();
    const svg = mount({
      labelWidth: 0,
      onEdit,
      clips: [clip({ pass: 1000, passes: 1 })],
      headers: [header({ end: Infinity })],
    });
    const bar = svg.querySelector('polygon[aria-label^="h,"]') as Element;
    pointer(bar, 'pointerdown', at(ms), { altKey: true });
    pointer(svg, 'pointerup', 10);
    expect(onEdit.mock.calls[0]?.[0]?.link.from).toEqual({ clip: 'h', edge });
  });

  it('draws no link to a header waiting for its placement', () => {
    const link = { from: { clip: 'h', edge: 'start' }, to: { clip: 'a', edge: 'end' } } as const;
    const svg = mount({ clips: [clip({})], links: [link], headers: [header({})] });
    expect(svg.querySelector('path[d^="M"]')).not.toBeNull();
    act(() => updateScore({ headers: [header({ pending: true })] }));
    expect(svg.querySelector('path[d^="M"]')).toBeNull();
  });
});

it('meets a clip’s fades where it has no placed marks', () => {
  const cue = clip({ start: 100, fadeIn: 250, fadeOut: 350 });
  expect(linkTime(cue, 'start', 'in', 4000)).toBe(350);
  expect(linkTime(cue, 'end', 'out', 4000)).toBe(1100);
  expect(linkTime({ ...cue, marks: { in: 425, out: 1200 } }, 'start', 'in', 4000)).toBe(425);
});

it('meets the placed end over the longer bar of a staggered clip, held to the score', () => {
  const staggered = clip({ passes: 3, marks: { end: 1000 } });
  expect(linkTime(staggered, 'end', undefined, 4000)).toBe(1000);
  expect(linkTime(staggered, 'end', undefined, 800)).toBe(800);
  expect(linkTime(clip({ passes: Infinity }), 'end', undefined, 4000)).toBe(4000);
});

it('falls back to the fades as the bar draws them, and to no coast an open loop never has', () => {
  const led = clip({ start: 100, lead: 200, fadeIn: 250 });
  expect(linkTime(led, 'start', 'in', 4000)).toBe(350);
  const cut = clip({ pass: 1900, passes: 1, fadeOut: 500, cut: { at: 2200, fade: 100 } });
  expect(linkTime(cut, 'end', 'out', 4000)).toBe(1900);
  expect(linkTime({ ...cut, passes: 2 }, 'end', 'out', 4000)).toBe(2100);
  expect(linkTime(cut, 'end', 'coast', 4000)).toBe(1900);
  expect(linkTime(clip({ passes: Infinity }), 'end', 'coast', 4000)).toBeUndefined();
});

it.each([true, false])(
  'draws tracks on the score time scale and clips faint samples after the playhead (open %s)',
  (open) => {
    const svg = mount({
      open,
      duration: 1000,
      playhead: 500,
      clips: [clip({})],
      tracks: new Map([
        [
          'a',
          {
            at: [0, 1000, 2000],
            length: 2000,
            weights: [1, 1, 1],
            colors: ['#ff000080', 'blue', 'green'],
          },
        ],
      ]),
    });
    const [first, last] = [...svg.querySelectorAll('svg[viewBox]')];
    expect(first?.getAttribute('viewBox')).toBe('0 0 0.5 1');
    expect(last?.getAttribute('viewBox')).toBe('0 0 0.5 1');
    expect(first?.parentElement?.getAttribute('clip-path')).toMatch(/-ahead\)$/);
    expect(last?.parentElement?.getAttribute('clip-path')).toMatch(/-played\)$/);
    const ahead = svg.querySelector('clipPath[id$="-ahead"] rect');
    const played = svg.querySelector('clipPath[id$="-played"] rect');
    expect(played?.getAttribute('x')).toBe('140');
    const cut = Number(played?.getAttribute('x')) + Number(played?.getAttribute('width'));
    expect(Number(ahead?.getAttribute('x'))).toBe(cut);
    expect(cut + Number(ahead?.getAttribute('width'))).toBe(1000);
  },
);

function mountStory(story: { render?: unknown }) {
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() => root?.render(createElement(story.render as ComponentType)));
  return document.body;
}

it.each(['arrangement', 'groups'])(
  'keeps the %s Controls playhead clamped and writes score scrubs back to Forge',
  (score) => {
    forge.update.mockClear();
    forge.args = { score, duration: 1000, playhead: 1300 };
    const host = mountStory(Controls);
    const ruler = host.querySelector('[role="slider"][aria-label="playhead"]');
    expect(ruler?.getAttribute('aria-valuenow')).toBe('1000');
    expect(forge.update).toHaveBeenCalledWith({ playhead: 1000 });
    act(() => ruler?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true })));
    expect(forge.update).toHaveBeenCalledWith({ playhead: 0 });
  },
);

it('keeps an in-range Forge playhead without sending an update', () => {
  forge.update.mockClear();
  forge.args = { score: 'arrangement', duration: 2000, playhead: 1300 };
  mountStory(Controls);
  expect(forge.update).not.toHaveBeenCalled();
});

it('commits an unlocked clip’s keyboard move in the Groups story', () => {
  const host = mountStory(Groups);
  const settle = host.querySelector('polygon[aria-label^="settle"]');
  expect(settle).not.toBeNull();
  const was = settle?.getAttribute('points');
  act(() =>
    settle?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })),
  );
  expect(host.querySelector('polygon[aria-label^="settle"]')?.getAttribute('points')).not.toBe(was);
});

it('previews a move under a group’s cut where its release puts it', () => {
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  const host = mountStory(Groups);
  const svg = host.querySelector('svg[aria-label="score"]') as SVGSVGElement;
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 100 }) as DOMRect;
  const settle = () => host.querySelector('polygon[aria-label^="settle"]');
  pointer(settle() as Element, 'pointerdown', 720);
  pointer(svg, 'pointermove', 960);
  const shown = settle()?.getAttribute('points');
  expect(shown).toBeTruthy();
  pointer(svg, 'pointerup', 960);
  expect(settle()?.getAttribute('points')).toBe(shown);
});

const key = (el: Element | null, value: string, shiftKey = false) =>
  act(() =>
    el?.dispatchEvent(new KeyboardEvent('keydown', { key: value, shiftKey, bubbles: true })),
  );

const numberAttr = (el: Element | null | undefined, name: string) =>
  Number(el?.getAttribute(name) ?? Number.NaN);

const control = (svg: SVGSVGElement, name: string) => svg.querySelector(`[aria-label="${name}"]`);

it('keeps the fade-out control available after its fade grows beyond the score', () => {
  let clips = [clip({ fadeOut: 250 })];
  const svg = mount({
    clips,
    duration: 2000,
    onEdit: (edit) => {
      clips = editClips(clips, edit);
      updateScore({ clips });
    },
  });
  const fade = control(svg, 'a fade out');
  key(fade, 'ArrowRight', true);
  expect(control(svg, 'a fade out')).toBe(fade);
  expect(fade?.getAttribute('aria-valuetext')).toBe('1250 ms');
  key(fade, 'ArrowLeft', true);
  expect(fade?.getAttribute('aria-valuetext')).toBe('250 ms');
});

it('clamps pre-roll and group-cut fade-in handles to their visible clip extents', () => {
  const svg = mount({
    clips: [
      clip({ start: -300, fadeIn: 100 }),
      clip({
        id: 'b',
        label: 'b',
        lane: 1,
        start: 1500,
        passes: Infinity,
        fadeIn: 1200,
        cut: { at: 2200, fade: 0 },
      }),
    ],
    duration: 4000,
  });
  expect(numberAttr(control(svg, 'a fade in'), 'cx')).toBeGreaterThanOrEqual(140);
  const cutFade = control(svg, 'b fade in');
  expect(numberAttr(cutFade, 'cx')).toBeCloseTo(140 + (860 * 2200) / 4000);
  expect(numberAttr(cutFade, 'aria-valuemax')).toBe(700);
});

it.each([clip({ fadeIn: 1000 }), clip({ start: 900, fadeIn: 300, cut: { at: 1000, fade: 0 } })])(
  'gives the pass and fade handles distinct targets in a minimum-height lane',
  (raw) => {
    const svg = mount({ duration: 1000, laneHeight: 16, clips: [raw] });
    const passes = control(svg, 'a passes');
    const rect = passes?.querySelector('rect') ?? passes;
    const x = numberAttr(rect, 'x') + numberAttr(rect, 'width') / 2;
    const y = numberAttr(rect, 'y') + numberAttr(rect, 'height') / 2;
    for (const name of ['a fade in', 'a fade out']) {
      const fade = control(svg, name);
      if (!fade) continue;
      expect(Math.hypot(x - numberAttr(fade, 'cx'), y - numberAttr(fade, 'cy'))).toBeGreaterThan(
        numberAttr(fade, 'r'),
      );
    }
  },
);

it('puts fade out on the slope onset instead of its far end', () => {
  const svg = mount({ clips: [clip({ fadeOut: 250 })], duration: 4000, labelWidth: 0 });
  expect(numberAttr(control(svg, 'a fade out'), 'cx')).toBe(250);
});

it('supports Home and End for both pass count and a bounded fade', () => {
  const onEdit = vi.fn();
  const svg = mount({ clips: [clip({ fadeIn: 150, stops: [1, 2, 4] })], onEdit });
  for (const name of ['a passes', 'a fade in']) {
    key(control(svg, name), 'Home');
    key(control(svg, name), 'End');
  }
  expect(onEdit.mock.calls.flat()).toEqual([
    { clip: 'a', kind: 'passes', passes: 1 },
    { clip: 'a', kind: 'passes', passes: 4 },
    { clip: 'a', kind: 'fadeIn', ms: 0 },
    { clip: 'a', kind: 'fadeIn', ms: 1000 },
  ]);
});

it('clears a fade with Home where nothing bounds it, and leaves it with End', () => {
  const onEdit = vi.fn();
  const open = { id: 'b', label: 'b', lane: 1, passes: Infinity, fadeIn: 150 };
  const svg = mount({ clips: [clip({ fadeOut: 250 }), clip(open)], onEdit });
  for (const name of ['a fade out', 'b fade in']) {
    key(control(svg, name), 'End');
    key(control(svg, name), 'Home');
  }
  expect(onEdit.mock.calls.flat()).toEqual([
    { clip: 'a', kind: 'fadeOut', ms: 0 },
    { clip: 'b', kind: 'fadeIn', ms: 0 },
  ]);
});

it('keeps the same focusable control when a loop is ended by keyboard', () => {
  let clips = [clip({ passes: Infinity })];
  const svg = mount({
    clips,
    onEdit: (edit) => {
      clips = editClips(clips, edit);
      updateScore({ clips });
    },
  });
  const loop = control(svg, "end a's loop");
  key(loop, 'Enter');
  expect(control(svg, 'a passes')).toBe(loop);
  key(loop, 'ArrowRight');
  expect(loop?.getAttribute('aria-valuenow')).toBe('2');
});

it('keeps the open-loop arrow away from an editable fade near the edge', () => {
  const svg = mount({
    duration: 1000,
    laneHeight: 16,
    clips: [clip({ start: 1000, passes: Infinity })],
  });
  const arrow = control(svg, "end a's loop");
  const inner = arrow?.querySelector('[transform]') ?? arrow;
  const transform = inner?.getAttribute('transform');
  const arrowX = Number(transform?.match(/translate\(([^ ]+)/)?.[1]);
  const fade = control(svg, 'a fade in');
  const scale = Number(transform?.match(/scale\(([^)]+)\)/)?.[1] ?? 1);
  expect(arrowX + 16 * scale).toBeLessThanOrEqual(numberAttr(fade, 'cx') - numberAttr(fade, 'r'));
});

it('shows a continuation arrow that is no control for an open loop without stops', () => {
  const svg = mount({ clips: [clip({ passes: Infinity, stops: [] })] });
  expect(control(svg, "end a's loop")).toBeNull();
  expect(svg.querySelector('g[aria-hidden="true"] g[transform]')).not.toBeNull();
});

it('keeps off-score clips selectable through the lane label without an empty body button', () => {
  const onSelect = vi.fn();
  const onEdit = vi.fn();
  const svg = mount({ duration: 1000, clips: [clip({ start: 2000 })], onSelect, onEdit });
  const label = svg.querySelector('text[role="button"]');
  expect(svg.querySelector('polygon[role="button"]')).toBeNull();
  expect(label?.getAttribute('tabindex')).toBe('0');
  key(label, 'Enter');
  key(label, 'ArrowRight');
  expect(onSelect).toHaveBeenCalledWith('a');
  expect(onEdit).not.toHaveBeenCalled();
});

it('puts the selected menu inside the SVG even with its label column collapsed', () => {
  const svg = mount({ clips: [clip({})], selected: 'a', labelWidth: 0 });
  const menu = svg.querySelector('foreignObject');
  expect(numberAttr(menu, 'x')).toBeGreaterThanOrEqual(0);
  expect(numberAttr(menu, 'x') + numberAttr(menu, 'width')).toBeLessThanOrEqual(1000);
});

it('starts the tail hatch at time zero when the whole clip precedes the score', () => {
  const svg = mount({ clips: [clip({ start: -2000, freezeAfter: true })] });
  expect(numberAttr(svg.querySelector('rect[mask]'), 'x')).toBe(140);
});

it('hatches a clip none of whose passes show, unless it takes no subject to hold', () => {
  const held = clip({ start: 1000, passes: 0, empty: true, freezeBefore: true, freezeAfter: true });
  const svg = mount({ clips: [held] });
  expect(svg.querySelectorAll('rect[mask]')).toHaveLength(2);
  act(() => updateScore({ clips: [{ ...held, unmatched: true }] }));
  expect(svg.querySelectorAll('rect[mask]')).toHaveLength(0);
});

it('keeps a skipped outline selectable without exposing its edit controls', () => {
  const onSelect = vi.fn();
  const onEdit = vi.fn();
  const svg = mount({ clips: [clip({ skipped: true })], onSelect, onEdit });
  const body = svg.querySelector('polygon[role="button"]');
  key(body, 'Enter');
  key(body, 'ArrowRight');
  expect(onSelect).toHaveBeenCalledWith('a');
  expect(onEdit).not.toHaveBeenCalled();
  for (const name of ['a passes', 'a fade in', 'a fade out']) expect(control(svg, name)).toBeNull();
});

it('gives a clip with no bar no fade or pass control, but keeps its label and menu', () => {
  const empty = clip({ passes: 0, fadeIn: 200, empty: true, stops: [1, 2] });
  const svg = mount({ clips: [empty], selected: 'a' });
  for (const name of ['a passes', 'a fade in', 'a fade out']) expect(control(svg, name)).toBeNull();
  expect(svg.querySelector('text[role="button"]')).not.toBeNull();
  expect(svg.querySelector('foreignObject')).not.toBeNull();
});

it('previews the fade clamp while a pass is being removed', () => {
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  let clips = [clip({ pass: 1000, passes: 2, fadeIn: 1400 })];
  const svg = mount({
    clips,
    labelWidth: 0,
    onEdit: (edit) => {
      clips = editClips(clips, edit);
      updateScore({ clips });
    },
  });
  pointer(control(svg, 'a passes') as Element, 'pointerdown', 500);
  pointer(svg, 'pointermove', 250);
  expect(control(svg, 'a fade in')?.getAttribute('aria-valuetext')).toBe('1000 ms');
  pointer(svg, 'pointerup', 250);
  expect(control(svg, 'a fade in')?.getAttribute('aria-valuetext')).toBe('1000 ms');
});

it.each([false, true])(
  'keeps the ruler and line inside a fractional score when open=%s',
  (open) => {
    const onScrub = vi.fn();
    const svg = mount({ open, playhead: 1300, duration: 1000.6, onScrub });
    const ruler = svg.querySelector('[role="slider"]');
    expect(ruler?.getAttribute('aria-valuenow')).toBe('1000.6');
    expect(ruler?.getAttribute('aria-valuemax')).toBe('1000.6');
    expect(svg.querySelector('line[x1="1000"][y1="0"]')).not.toBeNull();
    act(() => ruler?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })));
    expect(onScrub).toHaveBeenCalledWith(1000.6);
  },
);

it('anchors the last ruler label inside the score', () => {
  const svg = mount({ duration: 5000 });
  const label = [...svg.querySelectorAll('[role="slider"] text')].find(
    (t) => t.textContent === '5s',
  );
  expect(label?.getAttribute('text-anchor')).toBe('end');
  expect(Number(label?.getAttribute('x'))).toBeLessThan(1000);
});

it('shows announced labels and their lines down the collapsed score', () => {
  const svg = mount({
    open: false,
    duration: 2000,
    clips: [clip({})],
    marks: [
      { at: 1500, label: 'curtain' },
      { at: 2500, label: 'outside' },
    ],
  });
  const label = [...svg.querySelectorAll('text')].find((t) => t.textContent === 'curtain');
  const line = label?.parentElement?.querySelector('line');
  expect(line?.getAttribute('x1')).toBe('785');
  expect(line?.getAttribute('y2')).toBe('31');
  expect(svg.textContent).not.toContain('outside');
});

it('does not paint a played layer for a skipped collapsed clip', () => {
  const svg = mount({
    open: false,
    clips: [clip({ skipped: true })],
    playhead: 500,
    tracks: new Map([['a', { at: [0, 500], length: 1000, weights: [1, 1] }]]),
  });
  const polygons = svg.querySelectorAll('polygon');
  expect(polygons).toHaveLength(1);
  expect(polygons[0]?.getAttribute('fill')).toBe('none');
  expect(svg.querySelector('path')).toBeNull();
});

it('shows the extent and fades of an unsampled collapsed header', () => {
  const svg = mount({
    open: false,
    duration: 4000,
    headers: [{ ...group, start: 500, end: 3500, fadeIn: 500, fadeOut: 500 }],
  });
  const polygons = [...svg.querySelectorAll('polygon')];
  const points = polygons.map((p) => p.getAttribute('points'));
  expect(points).toEqual(['247.5,29 355,24 785,24 892.5,29', '247.5,29 355,24 785,24 892.5,29']);
});

it('draws no collapsed bar for a row waiting for its placement', () => {
  const svg = mount({ open: false, clips: [clip({})] });
  expect(svg.querySelector('polygon')).not.toBeNull();
  act(() => updateScore({ clips: [clip({ pending: true })] }));
  expect(svg.querySelector('polygon')).toBeNull();
});

it('keeps a collapsed scrub active across callback updates and ends it when the view changes', () => {
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  const started = vi.fn();
  const latest = vi.fn();
  const svg = mount({ open: false, onScrubbing: started });
  pointer(svg, 'pointerdown', 250);
  act(() => updateScore({ playhead: 500, onScrubbing: latest }));
  expect(started.mock.calls).toEqual([[true]]);
  expect(latest).not.toHaveBeenCalled();
  act(() => updateScore({ open: true }));
  expect(latest.mock.calls).toEqual([[false]]);
});

it('takes no property its marks object inherits for a named mark', () => {
  expect(linkTime(clip({ marks: { in: 200 } }), 'start', 'constructor', 4000)).toBeUndefined();
});

describe('a click no pointer made, as assistive technology sends', () => {
  const rows = {
    clips: [
      clip({ passes: Infinity }),
      clip({ id: 'b', label: 'b', lane: 1, start: 9000 }), // out of view, so its label is the button
    ],
    headers: [
      { id: 'h', lane: 2, depth: 0, label: 'h', hue: 40, start: 0, end: 1000 },
      { id: 'i', lane: 3, depth: 0, label: 'i', hue: 40, start: 8000, end: 9000 },
    ],
  };
  const click = (el: Element | null, detail = 0) =>
    act(() => el?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail })));

  it('selects a clip or header, by its bar or label, and ends an open loop', () => {
    const onSelect = vi.fn();
    const onEdit = vi.fn();
    const svg = mount({ ...rows, onSelect, onEdit });
    for (const id of ['a', 'b', 'h', 'i'])
      click(svg.querySelector(`[role="button"][aria-label^="${id},"]`));
    expect(onSelect.mock.calls).toEqual([['a'], ['b'], ['h'], ['i']]);
    click(control(svg, "end a's loop"));
    expect(onEdit.mock.calls).toEqual([[{ clip: 'a', kind: 'passes', passes: 1 }]]);
  });

  it('acts once for a press and the click that follows it, and not under a drag', () => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
    const onSelect = vi.fn();
    const onEdit = vi.fn();
    const svg = mount({ ...rows, onSelect, onEdit });
    const arrow = control(svg, "end a's loop");
    pointer(arrow as Element, 'pointerdown', 990);
    click(arrow);
    click(svg.querySelector('polygon[aria-label^="h,"]'));
    expect(onEdit).not.toHaveBeenCalled();
    pointer(svg, 'pointerup', 990);
    click(arrow, 1);
    expect(onSelect.mock.calls).toEqual([['a']]);
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});

/** Whether pressing `value` on `el` leaves the browser its default: the page scrolling. */
const scrolls = (el: Element | null, value: string) => {
  const e = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true });
  act(() => el?.dispatchEvent(e));
  return !e.defaultPrevented;
};

it('keeps the page still for every key that scrubs the ruler', () => {
  const onScrub = vi.fn();
  const svg = mount({ onScrub, playhead: 1000 });
  const ruler = control(svg, 'playhead');
  for (const k of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'])
    expect(scrolls(ruler, k)).toBe(false);
  expect(scrolls(ruler, 'PageDown')).toBe(true);
  expect(onScrub.mock.calls.flat()).toEqual([900, 1100, 900, 1100, 0, 4000]);
});

it('selects a group by a click on its bar or label, whatever made it, and by no other button', () => {
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  const onSelect = vi.fn();
  const late = { ...group, id: 'late', label: 'late', lane: 1, start: 9000, end: 9500 };
  const svg = mount({ headers: [{ ...group, start: 0 }, late], onSelect });
  const text = (of: string) => [...svg.querySelectorAll('text')].find((t) => t.textContent === of);
  const bar = svg.querySelector('polygon[aria-label^="group,"]') as Element;
  const targets = [bar, text('group') as Element, text('late') as Element];
  for (const el of [svg, ...targets]) {
    pointer(el, 'pointerdown', 300, { button: 2, buttons: 2 });
    pointer(el, 'pointerup', 300, { button: 2 });
  }
  expect(onSelect).not.toHaveBeenCalled();
  for (const detail of [0, 1])
    for (const el of targets) {
      if (detail === 1) {
        pointer(el, 'pointerdown', 300);
        pointer(el, 'pointerup', 300);
      }
      act(() => el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail })));
    }
  expect(onSelect.mock.calls.flat()).toEqual(['g', 'g', 'late', 'g', 'g', 'late']);
  onSelect.mockClear();
  pointer(bar, 'pointerdown', 300, { altKey: true });
  pointer(svg, 'pointerup', 600);
  expect(onSelect.mock.calls).toEqual([['g']]);
});

it('keeps the page still at a slider’s bounds, and lets it scroll from a clip that cannot move', () => {
  const onEdit = vi.fn();
  const clips = [
    clip({ passes: 1, stops: [1], locked: true }),
    clip({ id: 'b', label: 'b', lane: 1, passes: Infinity }),
  ];
  const svg = mount({ clips, onEdit });
  for (const k of ['ArrowDown', 'ArrowUp'])
    expect(scrolls(control(svg, 'a passes'), k)).toBe(false);
  expect(scrolls(control(svg, 'a fade out'), 'End')).toBe(false);
  expect(scrolls(control(svg, 'b fade in'), 'End')).toBe(false);
  expect(onEdit).not.toHaveBeenCalled();
  const body = svg.querySelector('polygon[aria-label^="a,"]');
  for (const k of ['ArrowDown', 'Home']) expect(scrolls(body, k)).toBe(true);
  expect(onEdit).not.toHaveBeenCalled();
});

it('selects a group or clip that starts as the score ends by its label, having no bar to draw', () => {
  const onSelect = vi.fn();
  const svg = mount({
    duration: 2000,
    clips: [clip({ start: 2000, lane: 1 })],
    headers: [group],
    onSelect,
  });
  expect(svg.querySelector('polygon[role="button"]')).toBeNull();
  for (const name of ['group,', 'a,']) {
    const label = svg.querySelector(`text[role="button"][aria-label^="${name}"]`);
    expect(label?.getAttribute('tabindex')).toBe('0');
    key(label, 'Enter');
  }
  expect(onSelect.mock.calls).toEqual([['g'], ['a']]);
});

it('holds a group’s heading to the label column, clear of a fallen span’s status', () => {
  const long = { ...group, start: 0, label: 'Entrance and settle · span', depth: 3 };
  const svg = mount({ headers: [long, { ...long, id: 'f', lane: 1, fell: true }] });
  const widths = [...svg.querySelectorAll('text')]
    .filter((t) => t.textContent === long.label)
    .map((t) => t.getAttribute('clip-path')?.slice(5, -1))
    .map((id) => numberAttr(svg.querySelector(`[id="${id}"] rect`), 'width'));
  expect(widths[0]).toBe(140);
  const status = [...svg.querySelectorAll('text')].find((t) => t.textContent === 'fell');
  expect(widths[1]).toBeLessThan(numberAttr(status, 'x') - 'fell'.length * 7);
});

it.each([
  [32, 140],
  [32, 60],
  [3, 140],
])('keeps the brackets of %i overlapping groups inside a %i-unit label column', (n, labelWidth) => {
  const clips = Array.from({ length: 2 * n }, (_, i) =>
    clip({ id: `${i}`, label: `${i}`, lane: i, group: `g${i % n}` }),
  );
  const svg = mount({ clips, labelWidth });
  const tips = [...svg.querySelectorAll('path[d*=" V"]')].map((p) =>
    Number(p.getAttribute('d')?.match(/^M([^ ]+)/)?.[1]),
  );
  expect(new Set(tips).size).toBe(n);
  expect(Math.max(...tips)).toBe(labelWidth - 8);
  expect(Math.min(...tips)).toBeGreaterThanOrEqual(-1e-9);
  if (n === 3) expect(tips).toEqual([132, 127, 122]);
});

it('draws a loop’s hits to the end of a long score, thinned only where they would run together', () => {
  const loop = { passes: Infinity, tickStart: 0, tickPasses: Infinity, ticks: [0] };
  const notches = (c: Partial<Clip>) => {
    const svg = mount({ duration: 60_000, clips: [clip({ ...loop, ...c })] });
    const xs = [...svg.querySelectorAll('path[d$="Z"]')].map((p) =>
      Number(p.getAttribute('d')?.match(/ L([^ ]+)/)?.[1]),
    );
    act(() => root?.unmount());
    return xs;
  };
  expect(notches({ pass: 250 })).toHaveLength(241);
  expect(notches({ pass: 250, tickStart: undefined })).toHaveLength(241);
  const short = notches({ pass: 0.5 });
  expect(short.length).toBeLessThan(300);
  expect(short.at(-1)).toBeGreaterThan(996);
});

it('marks the score for link drags only while Alt is held, so that touches scroll it otherwise', () => {
  const svg = mount({ headers: [{ ...group, start: 0 }] });
  const send = (e: Event) => act(() => window.dispatchEvent(e));
  const held = () => svg.hasAttribute('data-linking');
  expect(held()).toBe(false);
  for (const release of [new KeyboardEvent('keyup', { key: 'Alt' }), new Event('blur')]) {
    send(new KeyboardEvent('keydown', { key: 'Alt', altKey: true }));
    expect(held()).toBe(true);
    send(release);
    expect(held()).toBe(false);
  }
});

it.each([
  ['a placed out', { fadeIn: 400, fadePeak: { at: 400, weight: 0.4 }, marks: { out: 400 } }],
  ['a group’s cut', { fadeIn: 1000 }],
])('lengthens no fade in past %s, by pointer or key, and shortens it from there', (_, c) => {
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  const onEdit = vi.fn();
  const cut = { at: 400, fade: 0 };
  const svg = mount({ clips: [clip({ passes: Infinity, cut, ...c })], onEdit, labelWidth: 0 });
  const fade = () => control(svg, 'a fade in') as Element;
  expect(numberAttr(fade(), 'cx')).toBe(100);
  pointer(fade(), 'pointerdown', 100);
  pointer(svg, 'pointerup', 150);
  for (const k of ['ArrowRight', 'ArrowUp', 'End']) key(fade(), k);
  expect(onEdit).not.toHaveBeenCalled();
  key(fade(), 'ArrowLeft');
  pointer(fade(), 'pointerdown', 100);
  pointer(svg, 'pointerup', 50);
  expect(onEdit.mock.calls.flat()).toEqual([
    { clip: 'a', kind: 'fadeIn', ms: 300 },
    { clip: 'a', kind: 'fadeIn', ms: 200 },
  ]);
});

it.each([true, false])('shows both names of two marks at one time, open=%s', (open) => {
  const marks = [
    { at: 500, label: 'mark 1' },
    { at: 500, label: 'mark 2' },
  ];
  const svg = mount({ open, marks, headers: [{ ...group, start: 0, inner: marks }] });
  const texts = [...svg.querySelectorAll('text')].map((t) => t.textContent);
  expect(texts.filter((t) => t === 'mark 1 · mark 2')).toHaveLength(open ? 2 : 1);
  expect(svg.querySelectorAll('[aria-hidden] > line')).toHaveLength(open ? 4 : 2);
});

it.each([true, false])('makes room on the ruler for a mark’s name as rendered, open=%s', (open) => {
  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  let wide = 11;
  for (let at = text; at; at = Object.getPrototypeOf(at))
    if (Object.hasOwn(at, 'getComputedTextLength'))
      vi.spyOn(at, 'getComputedTextLength').mockImplementation(function (this: SVGTextElement) {
        const n = this.textContent?.length ?? 0;
        return n * (this.closest('[role="slider"]') ? 6 : wide);
      });
  const fonts = new EventTarget();
  Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
  const svg = mount({ open, duration: 6000, marks: [{ at: 1330, label: '開始時刻' }] });
  const ticks = () => [...svg.querySelectorAll('[role="slider"] text')].map((t) => t.textContent);
  expect(ticks()).not.toContain('1s');
  wide = 6;
  act(() => fonts.dispatchEvent(new Event('loadingdone')));
  expect(ticks()).toContain('1s');
  Reflect.deleteProperty(document, 'fonts');
});

it('keeps browser navigation chords available on the ruler, clip, and handle', () => {
  const onEdit = vi.fn();
  const onScrub = vi.fn();
  const svg = mount({ clips: [clip({ start: 500 })], onEdit, onScrub });
  const targets = [
    control(svg, 'playhead'),
    svg.querySelector('polygon[aria-label^="a,"]'),
    control(svg, 'a passes'),
  ];
  for (const target of targets) {
    expect(target).not.toBeNull();
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
      for (const key of ['ArrowLeft', 'Home', 'End']) {
        const event = new KeyboardEvent('keydown', {
          key,
          [modifier]: true,
          bubbles: true,
          cancelable: true,
        });
        act(() => target?.dispatchEvent(event));
        expect(event.defaultPrevented).toBe(false);
      }
    }
  }
  expect(onEdit).not.toHaveBeenCalled();
  expect(onScrub).not.toHaveBeenCalled();
});

it('allows a collapsed touch swipe to scroll and seeks on a tap or horizontal drag', () => {
  const onScrub = vi.fn();
  const onScrubbing = vi.fn();
  const svg = mount({ clips: [clip({})], open: false, onScrub, onScrubbing });
  const touch = { pointerType: 'touch' };
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  pointer(svg, 'pointerdown', 200, touch);
  pointer(svg, 'pointermove', 203, { ...touch, clientY: 60 });
  pointer(svg, 'pointerup', 203, { ...touch, clientY: 60 });
  expect(onScrub).not.toHaveBeenCalled();
  expect(onScrubbing).not.toHaveBeenCalled();
  pointer(svg, 'pointerdown', 200, touch);
  pointer(svg, 'pointerup', 200, touch);
  expect(onScrub).toHaveBeenCalledTimes(1);
  pointer(svg, 'pointerdown', 200, touch);
  pointer(svg, 'pointermove', 240, touch);
  pointer(svg, 'pointerup', 250, touch);
  expect(onScrub).toHaveBeenCalledTimes(3);
  expect(onScrubbing.mock.calls).toEqual([[true], [false], [true], [false]]);
});

function storyBar(host: HTMLElement, name: string) {
  const bar = host.querySelector(`polygon[aria-label^="${name} ·"]`);
  if (!bar) throw new Error(`Missing ${name} bar`);
  return bar;
}

function barX(bar: Element, end = false) {
  const xs = (bar.getAttribute('points') ?? '')
    .split(' ')
    .map((point) => Number(point.split(',')[0]));
  return end ? Math.max(...xs) : Math.min(...xs);
}

function storyPointerBox(host: HTMLElement) {
  const svg = host.querySelector('svg[aria-label="score"]') as SVGSVGElement;
  const height = Number(svg.getAttribute('viewBox')?.split(' ')[3]);
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height }) as DOMRect;
  return svg;
}

it('keeps the authored fade after reducing and restoring a pass in Arrangement', () => {
  const host = mountStory(Arrangement);
  key(storyBar(host, 'wave'), 'Enter');
  const svg = storyPointerBox(host);
  const fade = control(svg, 'wave · keys fade in');
  const passes = control(svg, 'wave · keys passes');
  expect(fade).not.toBeNull();
  expect(passes).not.toBeNull();
  key(fade, 'ArrowRight', true);
  key(fade, 'ArrowRight');
  key(fade, 'ArrowRight');
  expect(fade?.getAttribute('aria-valuetext')).toBe('1500 ms');
  key(passes, 'ArrowLeft');
  key(passes, 'ArrowRight');
  expect(fade?.getAttribute('aria-valuetext')).toBe('1500 ms');
});

it('ends the open Arrangement loop where its end link lands', () => {
  const host = mountStory(Arrangement);
  const svg = storyPointerBox(host);
  key(storyBar(host, 'pulse'), 'Enter');
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  const loop = svg.querySelector('[aria-label^="end pulse"]') as Element;
  expect(loop).not.toBeNull();
  const settle = storyBar(host, 'settle');
  const x = barX(settle);
  const ys = (settle.getAttribute('points') ?? '')
    .split(' ')
    .map((point) => Number(point.split(',')[1]));
  pointer(loop, 'pointerdown', 995, { altKey: true });
  pointer(svg, 'pointerup', x + 2, { clientY: (Math.min(...ys) + Math.max(...ys)) / 2 });
  expect(barX(storyBar(host, 'pulse'), true)).toBeCloseTo(x, 1);
});

it('keeps the drawn Groups member within its span after adding a pass', () => {
  const host = mountStory(Groups);
  expect(storyBar(host, 'intro').getAttribute('aria-label')).toContain('fell');
  expect(storyBar(host, 'flash').getAttribute('aria-label')).toContain('skipped');
  key(storyBar(host, 'turn'), 'Enter');
  const svg = storyPointerBox(host);
  const passes = control(svg, 'turn · keys passes');
  expect(passes).not.toBeNull();
  key(passes, 'ArrowRight');
  expect(barX(storyBar(host, 'turn'), true)).toBeLessThanOrEqual(
    barX(storyBar(host, 'intro'), true),
  );
});

it('leaves fitted starts under the span when a Groups member is linked', () => {
  const host = mountStory(Groups);
  const svg = storyPointerBox(host);
  const rise = storyBar(host, 'rise');
  const turn = storyBar(host, 'turn');
  const ys = (turn.getAttribute('points') ?? '')
    .split(' ')
    .map((point) => Number(point.split(',')[1]));
  const links = () =>
    [...svg.querySelectorAll('path[d*=" C "]')].map((path) => path.getAttribute('d'));
  const before = links();
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  pointer(rise, 'pointerdown', barX(rise) + 2, { altKey: true });
  pointer(svg, 'pointerup', barX(turn) + 2, { clientY: (Math.min(...ys) + Math.max(...ys)) / 2 });
  expect(links()).toEqual(before);
});
