// @vitest-environment happy-dom
import { useScore } from '@pg/app/useScore';
import type { Composition, Group, Voice } from '@pg/blits/composition';
import { applyEdit } from '@pg/blits/score';
import { type Clip, type ClipEdit, ScoreLanes, type ScoreRows } from '@pg/widgets/ScoreLanes';
import { shownEnd } from '@pg/widgets/ScoreLanes/geometry';
import { tickTimes } from '@pg/widgets/ScoreLanes/Marks';
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
beforeEach(() => {
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

const keys = (id: string, over: Partial<Voice> = {}) =>
  voice({
    id,
    patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
    loop: false,
    ...over,
  });

/** Voice `a` of `c`, dragged by its `handle` for `ms`: the score before, as previewed, and released. */
function drag(c: Composition, handle: 'body' | 'passes' | 'fade in' | 'fade out', ms: number) {
  let now = c;
  let rows: ScoreRows = { clips: [], links: [] };
  let previews = 0;
  let previewed: ScoreRows | undefined;
  function Score() {
    const [held, setHeld] = useState(c);
    const { built, preview, clips, links, headers } = useScore(held, subjects);
    now = held;
    rows = { clips, links, headers };
    return createElement(ScoreLanes, {
      ...rows,
      duration: 4000,
      labelWidth: 0,
      playhead: 0,
      selected: 'a',
      onSelect: () => {},
      onScrub: () => {},
      onEdit: (e: ClipEdit) => setHeld(applyEdit(held, e, built)),
      previewEdit: (e: ClipEdit) => {
        previews++;
        const { clips, links, headers } = preview(e);
        previewed = { clips, links, headers };
        return previewed;
      },
    });
  }
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => root?.render(createElement(Score)));
  const svg = host.querySelector('svg[aria-label="score"]') as SVGSVGElement;
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 100 }) as DOMRect;
  const send = (el: Element, type: string, clientX: number) =>
    act(() => {
      const buttons = type === 'pointerup' ? 0 : 1;
      el.dispatchEvent(
        new PointerEvent(type, { bubbles: true, pointerId: 1, clientX, clientY: 40, buttons }),
      );
    });
  const drawn = () =>
    [...svg.querySelectorAll('polygon, path')].map(
      (el) => el.getAttribute('points') ?? el.getAttribute('d'),
    );
  const before = rows;
  const name = handle === 'body' ? 'polygon[aria-label^="a "]' : `[aria-label$=" ${handle}"]`;
  const from = svg.querySelector(name);
  if (!from) throw new Error(`no ${handle} to drag`);
  send(from, 'pointerdown', 500);
  send(svg, 'pointermove', 500 + ms / 4);
  const shown = drawn();
  expect(rows).toEqual(before);
  send(svg, 'pointermove', 500 + ms / 4);
  const made = previews;
  send(svg, 'pointerup', 500 + ms / 4);
  expect(drawn()).toEqual(shown);
  if (previewed) expect(previewed).toEqual(rows);
  return { before, after: rows, comp: now, made };
}
const clipOf = (r: ScoreRows, id = 'a') => r.clips.find((c) => c.id === id) as Clip;
const owned = (voices: Voice[], g: Partial<Group> = {}) => comp(voices, [group({ id: 'o', ...g })]);

describe('a drag shows what its release makes', () => {
  it('moves a clip with its marks, fades and hits, and what waits on them', () => {
    const c = comp([
      keys('a', {
        start: 400,
        loop: true,
        fade: { in: 800, out: 400 },
        marks: { x: 200 },
        hits: [{ at: 100, event: 'hit' }],
      }),
      keys('b', { anchor: { start: { of: 'a', mark: 'x' } } }),
    ]);
    const { before, after } = drag(c, 'body', 400);
    expect(clipOf(after)).toMatchObject({ start: 800, marks: { in: 1600 }, inner: [{ at: 1000 }] });
    expect(tickTimes(clipOf(after), 2000)).toEqual([900, 1900]);
    expect(clipOf(after, 'b').start).toBe(clipOf(before, 'b').start + 400);
  });
  it('leaves an end anchored elsewhere where it is as the clip moves', () => {
    const c = comp([
      keys('z', { loop: 3 }),
      keys('a', { start: 800, loop: true, anchor: { end: { of: 'z', mark: 'end' } } }),
    ]);
    const { before, after } = drag(c, 'body', -400);
    expect(clipOf(after).start).toBe(400);
    expect(clipOf(after).marks?.end).toBe(clipOf(before).marks?.end);
  });
  it('leaves a fixed end where it is as its fade out is shortened', () => {
    const c = comp([
      keys('a', { fade: { out: 400 }, freeze: 'after', anchor: { end: 1400 } }),
      keys('b', { anchor: { start: { after: 'a' } } }),
    ]);
    const { after } = drag(c, 'fade out', -200);
    expect(clipOf(after).marks).toMatchObject({ out: 1200, end: 1400 });
    expect(clipOf(after, 'b').start).toBe(1400);
  });
  it('removes passes only while the in that another clip waits on is still reached', () => {
    const waited = (loop: number) =>
      comp([
        keys('a', { loop, fade: { in: 1500 } }),
        keys('b', { anchor: { start: { of: 'a', mark: 'in' } } }),
      ]);
    const { after } = drag(waited(3), 'passes', -1000);
    expect(clipOf(after).passes).toBe(2);
    expect(clipOf(after, 'b').start).toBe(1500);
    act(() => root?.unmount());
    // One pass ends before the fade in does, so blits would give no `in` and never start `b`.
    const c = waited(2);
    const kept = drag(c, 'passes', -1000);
    expect(kept.comp).toBe(c);
    expect(clipOf(kept.after).passes).toBe(2);
    expect(clipOf(kept.after, 'b').start).toBe(1500);
  });
  it('draws the hits of the loops booked, not of staggered passes', () => {
    const c = comp([
      keys('a', {
        loop: 2,
        patch: { kind: 'keys', period: 600, stops: [{ at: 0, delta: { glow: 1 } }] },
        stagger: { code: '(s) => s.col * 200' },
        hits: [{ at: 100, event: 'hit' }],
      }),
    ]);
    const { before, after } = drag(c, 'passes', -600);
    expect(tickTimes(clipOf(before), 4000)).toEqual([100, 700]);
    expect(clipOf(after).passes).toBeCloseTo(5 / 3);
    expect(tickTimes(clipOf(after), 4000)).toEqual([100]);
  });
  it('keeps the turn of a fade in that its fade out interrupts, dragged right', () => {
    const patch = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };
    const c = comp([keys('a', { patch, fade: { in: 1000, out: 200 } })]);
    const right = drag(c, 'fade in', 200);
    expect(right.comp).toBe(c);
    expect(clipOf(right.after).fadePeak).toMatchObject({ at: 500 });
    act(() => root?.unmount());
    expect(drag(c, 'fade in', -200).comp.voices[0]?.fade.in).toBe(300);
  });
  it('takes the clips that wait on its end along', () => {
    const c = comp([
      keys('a'),
      keys('b', { anchor: { start: { after: 'a' } } }),
      keys('c', { anchor: { start: { after: 'b' } } }),
    ]);
    const { after } = drag(c, 'passes', 1000);
    expect(after.clips.map((x) => x.start)).toEqual([0, 2000, 3000]);
  });
  it('takes a group’s bar along as its last member grows, and what waits on the group', () => {
    const c = owned([keys('a', { owner: 'o' }), keys('b', { anchor: { start: { after: 'o' } } })]);
    const { before, after } = drag(c, 'passes', 1000);
    expect([before, after].map((r) => r.headers?.[0]?.end)).toEqual([1000, 2000]);
    expect(clipOf(after, 'b').start).toBe(2000);
  });
  it('holds a clip at a group’s fixed end, and moves an end that follows its members', () => {
    const moved = (g: Partial<Group>) =>
      shownEnd(clipOf(drag(owned([keys('a', { owner: 'o', loop: 2 })], g), 'body', 800).after));
    expect(moved({ anchor: { end: 1800 } })).toBe(1800);
    act(() => root?.unmount());
    expect(moved({})).toBe(2800);
  });
  it('works a preview out once while the drag makes the same edit', () => {
    expect(drag(comp([keys('a')]), 'passes', 1000).made).toBe(1);
  });
});

it.each([true, false])(
  'drops a replaced composition’s drag when the opening changes: %s',
  (opening) => {
    const first = comp([keys('a', { start: 400 })]);
    const next = comp([keys('a', { start: 900 })]);
    const edit = vi.fn();
    const preview = vi.fn();
    const host = document.body.appendChild(document.createElement('div'));
    root = createRoot(host);
    function Score({ composition, opened }: { composition: Composition; opened: number }) {
      const { clips, links, headers } = useScore(composition, subjects, opened);
      return createElement(ScoreLanes, {
        key: opened,
        revision: composition,
        clips,
        links,
        headers,
        duration: 4000,
        labelWidth: 0,
        playhead: 0,
        selected: 'a',
        onSelect: () => {},
        onScrub: () => {},
        onEdit: edit,
        previewEdit: preview,
      });
    }
    const render = (composition: Composition, opened: number) =>
      act(() => root?.render(createElement(Score, { composition, opened })));
    const svg = () => host.querySelector('svg[aria-label="score"]') as SVGSVGElement;
    const send = (el: Element, type: string, x: number) =>
      act(() =>
        el.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerId: 1,
            clientX: x,
            clientY: 40,
            buttons: type === 'pointerup' ? 0 : 1,
          }),
        ),
      );
    render(first, 0);
    svg().getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 100 }) as DOMRect;
    const body = () => svg().querySelector('polygon[aria-label^="a "]') as SVGPolygonElement;
    send(body(), 'pointerdown', 150);
    render(next, opening ? 1 : 0);
    send(svg(), 'pointermove', 250);
    send(svg(), 'pointerup', 250);
    expect(preview).not.toHaveBeenCalled();
    expect(edit).not.toHaveBeenCalled();
    expect(body().getAttribute('points')).toMatch(/^225,/);
  },
);
