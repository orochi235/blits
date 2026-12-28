// @vitest-environment happy-dom
import { toHex } from '@msb235/blits';
import { hexOf } from '@pg/blits/color';
import type { PatchSource } from '@pg/blits/composition';
import { deskOf, litDesk, readoutOf } from '@pg/blits/desk';
import { flowOf } from '@pg/blits/flow';
import type { Mixed } from '@pg/blits/kit';
import { PRESETS } from '@pg/blits/presets';
import crossfade from '@pg/blits/presets/crossfade';
import ownerFade from '@pg/blits/presets/owner-fade';
import { writesOf } from '@pg/blits/writes';
import { bracketText, clipped, layoutOf, MIN_PITCH } from '@pg/widgets/MixerDesk/layout';
import { MixerDesk, type MixerDeskProps } from '@pg/widgets/MixerDesk/MixerDesk';
import type { Desk } from '@pg/widgets/MixerDesk/types';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { comp, group, voice } from './helpers';

const deskFor = (c: Parameters<typeof flowOf>[0], faulted?: Set<string>) =>
  deskOf(c, flowOf(c, faulted));
const glow: PatchSource = { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] };

describe('deskOf', () => {
  it('draws the crossfade preset', () => {
    expect(deskFor(crossfade)).toEqual({
      buses: [
        { id: 'scale', label: 'scale', rule: expect.any(String) },
        { id: 'color', label: 'color', rule: expect.any(String) },
      ],
      strips: [
        expect.objectContaining({ id: 'warm', taps: ['scale', 'color'] }),
        expect.objectContaining({ id: 'cool', taps: ['scale', 'color'] }),
      ],
    });
  });

  it('taps what each voice writes, in every preset', () => {
    for (const { comp: c } of PRESETS) {
      const desk = deskFor(c);
      for (const v of c.voices)
        expect(desk.strips.find((s) => s.id === v.id)?.taps).toEqual(writesOf(v.patch));
    }
  });

  it('brackets an owner over the voices it holds', () => {
    expect(deskFor(ownerFade).groups).toEqual([
      expect.objectContaining({ id: 'band', first: 'bob', last: 'swell', depth: 0 }),
    ]);
  });

  it('keeps a group together and nests brackets, leaving out a group that holds nothing', () => {
    const c = comp(
      [
        voice({ id: 'a', patch: glow, owner: 'inner' }),
        voice({ id: 'loose', patch: glow }),
        voice({ id: 'b', patch: glow, owner: 'outer' }),
        voice({ id: 'c', patch: glow, owner: 'inner' }),
      ],
      [group({ id: 'outer' }), group({ id: 'inner', owner: 'outer' }), group({ id: 'empty' })],
    );
    const desk = deskFor(c);
    expect(desk.strips.map((s) => s.id)).toEqual(['a', 'c', 'b', 'loose']);
    expect(desk.groups?.map((g) => [g.id, g.first, g.last, g.depth])).toEqual([
      ['outer', 'a', 'b', 0],
      ['inner', 'a', 'c', 1],
    ]);
  });

  it('marks a faulted voice', () => {
    const c = comp([voice({ id: 'a', patch: glow })]);
    expect(deskFor(c, new Set(['a'])).strips[0]?.faulted).toBe(true);
  });
});

const pose: Mixed = {
  offset: [12, -3.25],
  turn: 0.5,
  scale: 1.2,
  color: [0, 0, 0, 0],
  opacity: 1,
  glow: 0,
};

describe('litDesk', () => {
  it('lights strips and groups by weight, 0 for one the mix lacks', () => {
    const lit = litDesk(deskFor(ownerFade), {
      full: pose,
      weights: new Map([
        ['bob', 0.5],
        ['band', 0.25],
      ]),
    });
    expect(lit.strips.map((s) => s.level)).toEqual([0.5, 0, 0]);
    expect(lit.groups?.[0]?.level).toBe(0.25);
  });

  it('leaves the desk unlit with no sample', () => {
    const desk = deskFor(crossfade);
    expect(litDesk(desk, undefined)).toBe(desk);
  });

  it('prints each channel with fixed places, and a color with its swatch', () => {
    expect(readoutOf('offset', pose)).toEqual({ value: '12.0, -3.3' });
    expect(readoutOf('scale', pose)).toEqual({ value: '1.20' });
    expect(readoutOf('color', pose)).toEqual({ value: 'none' });
    const red = readoutOf('color', { ...pose, color: [0.627955, 0.224863, 0.125846, 1] });
    expect(red.value).toMatch(/^#f[ef]0000$/);
    expect(red.swatch).toBe(red.value);
    const filter = readoutOf('color', { ...pose, color: [0.2, 0.4, 0.6, -1] });
    expect(filter.value).toBe('multiply');
    expect(filter.swatch).toBe(hexOf(toHex([0.2, 0.4, 0.6, -1], 0x7aa2ff)));
    const stack = [-6, 1, 0.2, 0.4, 0.6, 0.5, ...new Array(12).fill(0)];
    const laid = readoutOf('color', { ...pose, color: stack }, 0x6d4314);
    expect(laid.value).toBe('overlay');
    expect(laid.swatch).toBe(hexOf(toHex(stack, 0x6d4314)));
    const empty = [-6, 0, ...new Array(16).fill(0)];
    expect(readoutOf('color', { ...pose, color: empty })).toEqual({ value: 'none' });
    const subtracted = [-13, 1, 1, 0, 0, 1, ...new Array(12).fill(0)];
    expect(readoutOf('color', { ...pose, color: subtracted }).value).toMatch(/^#/);
  });
});

describe('layoutOf', () => {
  it('fits every preset in the right column, less a scrollbar', () => {
    for (const { comp: c } of PRESETS) expect(layoutOf(deskFor(c), 340).width).toBe(340);
  });

  it('grows a crowded desk wider rather than squeezing its strips', () => {
    const voices = Array.from({ length: 20 }, (_, i) => voice({ id: `v${i}`, patch: glow }));
    const at = layoutOf(deskFor(comp(voices)), 360);
    expect(at.pitch).toBe(MIN_PITCH);
    expect(at.width).toBeGreaterThan(360);
  });
});

it('truncates desk labels between displayed characters', () => {
  expect(clipped('Level 🎚️ Live', 8)).toBe('Level 🎚️…');
  expect(clipped('e\u0301', 1)).toBe('e\u0301');
});

it('keeps a name cue and a live level on a 20 px bracket', () => {
  expect(bracketText('Solo', undefined, 20)).toBe('So…');
  expect(bracketText('Solo', 0, 20)).toBe('S 0');
  expect(bracketText('Solo', 0.85, 20)).toBe('S .85');
  expect(bracketText('Solo', 1, 20)).toBe('S 1');
  expect(bracketText(' Echo', 0.85, 20)).toBe('E .85');
});

describe('MixerDesk', () => {
  const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const textPrototype = SVGTextElement.prototype;
  const own = [
    [document, 'fonts'],
    [textPrototype, 'getComputedTextLength'],
    [globalThis, 'ResizeObserver'],
  ] as const;
  const before = own.map(([on, key]) => Object.getOwnPropertyDescriptor(on, key));
  let measured = 200;
  let fonts: EventTarget;
  let resized: Set<() => void>;
  let container: HTMLElement;
  let root: Root;
  beforeEach(() => {
    env.IS_REACT_ACT_ENVIRONMENT = true;
    measured = 200;
    fonts = new EventTarget();
    Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
    Object.defineProperty(textPrototype, 'getComputedTextLength', {
      configurable: true,
      value: () => measured,
    });
    resized = new Set();
    Object.defineProperty(globalThis, 'ResizeObserver', {
      configurable: true,
      value: class {
        constructor(private readonly heard: () => void) {}
        observe() {
          resized.add(this.heard);
        }
        disconnect() {
          resized.delete(this.heard);
        }
      },
    });
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    env.IS_REACT_ACT_ENVIRONMENT = false;
    own.forEach(([on, key], i) => {
      const was = before[i];
      if (was) Object.defineProperty(on, key, was);
      else Reflect.deleteProperty(on, key);
    });
  });
  const show = (desk: Desk, props: Partial<MixerDeskProps> = {}) =>
    act(async () => root.render(createElement(MixerDesk, { desk, width: 480, ...props })));
  const one = (strip: Partial<Desk['strips'][number]>, rest: Partial<Desk> = {}): Desk => ({
    buses: [{ id: 'glow', label: 'glow', rule: 'max' }],
    strips: [{ id: 'a', label: 'a', hue: 0, taps: ['glow'], ...strip }],
    ...rest,
  });

  it('refits a label in both directions when fonts finish loading', async () => {
    await show(deskFor(crossfade));
    const label = container.querySelector('text[transform]');
    expect(label?.hasAttribute('textLength')).toBe(true);
    measured = 10;
    fonts.dispatchEvent(new Event('loadingdone'));
    expect(label?.hasAttribute('textLength')).toBe(false);
    measured = 200;
    fonts.dispatchEvent(new Event('loadingdone'));
    expect(label?.hasAttribute('textLength')).toBe(true);
  });

  it('fits every label to its room, with rules and numbers whole', async () => {
    await show(
      one(
        { level: 100 },
        {
          buses: [
            { id: 'glow', label: 'glow', rule: 'color(linearLight)', value: '-12000.0, -12000.0' },
          ],
          groups: [{ id: 'g', label: 'g', hue: 0, first: 'a', last: 'a', depth: 0 }],
        },
      ),
    );
    const labels = [...container.querySelectorAll('text')];
    expect(labels.filter((t) => !t.hasAttribute('textLength'))).toEqual([]);
    const drawn = labels.map((t) => t.lastChild?.textContent);
    for (const text of ['glow', 'color(linearLight)', '-12000.0, -12000.0', '100.00'])
      expect(drawn).toContain(text);
  });

  it('fits a label once a desk mounted hidden is shown', async () => {
    measured = 0;
    await show(deskFor(crossfade));
    const label = container.querySelector('text[transform]');
    expect(label?.hasAttribute('textLength')).toBe(false);
    measured = 200;
    for (const heard of resized) heard();
    expect(label?.hasAttribute('textLength')).toBe(true);
    await act(async () => root.render(null));
    expect(resized.size).toBe(0);
  });

  it('picks once for a held key: Space as it comes up where it went down, Enter as it goes down', async () => {
    const picked: (string | null)[] = [];
    await show(deskFor(crossfade), { onSelect: (id) => picked.push(id) });
    const strip = container.querySelector('[data-strip="warm"]') as Element;
    const other = container.querySelector('[data-strip="cool"]') as Element;
    const press = (el: Element, type: string, key: string, repeat = false) =>
      act(async () => {
        el.dispatchEvent(new KeyboardEvent(type, { key, repeat, bubbles: true, cancelable: true }));
      });
    await press(strip, 'keydown', ' ');
    await press(strip, 'keydown', ' ', true);
    expect(picked).toEqual([]);
    await press(strip, 'keyup', ' ');
    expect(picked).toEqual(['warm']);
    await press(strip, 'keyup', ' ');
    await press(strip, 'keydown', ' ');
    await press(other, 'keyup', ' ');
    await act(async () => {
      strip.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    await press(strip, 'keyup', ' ');
    expect(picked).toEqual(['warm']);
    await press(other, 'keydown', 'Enter');
    await press(other, 'keydown', 'Enter', true);
    expect(picked).toEqual(['warm', 'cool']);
  });

  it.each([undefined, () => {}])(
    'says in words that a strip or group is faulted (%s)',
    async (onSelect) => {
      const groups = [
        { id: 'g', label: 'pair', hue: 0, first: 'a', last: 'a', depth: 0, faulted: true },
      ];
      await show(one({ faulted: true }, { groups }), onSelect ? { onSelect } : {});
      const said = (at: string) => {
        const el = container.querySelector(at);
        return [el?.getAttribute('aria-label'), el?.querySelector('title')?.textContent];
      };
      expect(said('[data-strip]')).toEqual(['voice a, faulted', 'a, faulted']);
      expect(said('[data-group]')).toEqual(['group pair, faulted', 'pair, faulted']);
    },
  );

  it('fills a tap by the weight of its strip, and not at all on an unlit desk', async () => {
    const filled = () => container.querySelector('circle')?.getAttribute('fill-opacity');
    await show(one({}));
    expect(filled()).toBe('0');
    await show(one({ level: 1 }));
    expect(filled()).toBe('1');
  });
});
