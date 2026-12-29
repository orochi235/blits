// @vitest-environment happy-dom
import { VoiceColumn, type VoiceColumnProps } from '@pg/app/VoiceColumn';
import { withVoice } from '@pg/blits/blend';
import { compile } from '@pg/blits/compile';
import type { Composition, Group, Voice } from '@pg/blits/composition';
import { setGroup } from '@pg/blits/groupEdits';
import { Player } from '@pg/blits/player';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { comp, group, subjects, voice } from './helpers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const patch: Voice['patch'] = {
  kind: 'keys',
  period: 1000,
  stops: [
    { at: 0, delta: { scale: 1 } },
    { at: 1, delta: { scale: 2 } },
  ],
};
const v = (id: string, over: Partial<Voice> = {}) => voice({ id, patch, loop: 1, ...over });

let done: () => void = () => {};
afterEach(() => done());

/** The Voice tab over `start` with voice or group `id` selected, as `App` wires it. */
function column(start: Composition, id: string) {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  let now = start;
  let player!: Player;
  const show = (c: Composition) => {
    now = c;
    player = new Player(() => compile(c, subjects, { listed: false }), subjects, {
      levels: [],
      length: c.length,
      listed: false,
    });
    draw(c);
  };
  const draw = (c: Composition) => {
    const placed = compile(c, subjects, { listed: false });
    act(() =>
      root.render(
        createElement(VoiceColumn, {
          comp: c,
          keptPasses: new Map(),
          opened: 0,
          onComp: show,
          onVoice: (next: Voice) => show(withVoice(now, next)),
          onGroup: (next: Group) => show(setGroup(now, next)),
          voice: c.voices.find((x) => x.id === id),
          group: c.groups?.find((x) => x.id === id),
          player,
          placed,
          live: false,
          shared: null,
          linkRef: { current: null },
        } as unknown as VoiceColumnProps),
      ),
    );
  };
  show(start);
  done = () => {
    act(() => root.unmount());
    host.remove();
  };
  const seek = (t: number) => {
    player.seek(t);
    draw(now);
  };
  return { host, show, seek, now: () => now };
}

it('says which freeze a voice or group with none of its own takes from its groups', () => {
  const c = comp(
    [v('a', { owner: 'in' }), v('own', { owner: 'in', freeze: 'after' }), v('free')],
    [group({ id: 'out', freeze: 'both' }), group({ id: 'in', owner: 'out' })],
  );
  const text = (id: string) => {
    const { host } = column(c, id);
    const shown = host.textContent ?? '';
    done();
    return shown;
  };
  expect(text('a')).toContain('inherited from its group (both)');
  expect(text('in')).toContain('inherited from its group (both)');
  expect(text('free')).not.toContain('inherited');
  done = () => {};
});

/** The code field named `label`. */
function field(host: HTMLElement, label: string) {
  const el = () => {
    const found = host.querySelector<HTMLTextAreaElement>(`textarea[aria-label="${label}"]`);
    if (!found) throw new Error(`no ${label} field`);
    return found;
  };
  const key = (key: string) =>
    act(() => el().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));
  return {
    text: () => el().value,
    placeholder: () => el().placeholder,
    /** Types `text` over what it holds, and commits it with Enter. */
    enter(text: string) {
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
          el(),
          text,
        );
        el().dispatchEvent(new Event('input', { bubbles: true }));
      });
      key('Enter');
    },
    key,
    invalid: () => el().getAttribute('aria-invalid') === 'true',
  };
}

it('shows why an anchor is refused only for as long as the refused text is there', () => {
  const at = (start: number) => comp([v('a', { anchor: { start } }), v('b')]);
  const { host, show, now } = column(at(1000), 'a');
  const anchor = field(host, 'anchor');
  anchor.enter('{"start":2000}');
  const edited = now();
  expect(edited.voices[0]?.anchor).toEqual({ start: 2000 });

  // Undo, then redo, each over a refused draft.
  for (const [c, text] of [
    [at(1000), '{"start":1000}'],
    [edited, '{"start":2000}'],
  ] as const) {
    anchor.enter('{"start":');
    expect(anchor.invalid()).toBe(true);
    expect(now().voices[0]?.anchor).not.toEqual(c.voices[0]?.anchor);
    show(c);
    expect(anchor.text()).toBe(text);
    expect(anchor.invalid()).toBe(false);
  }

  anchor.enter('{"start":');
  anchor.key('Escape');
  expect(anchor.text()).toBe('{"start":2000}');
  expect(anchor.invalid()).toBe(false);
});

it('takes an anchor a span refused once the voice has left the span', () => {
  const held = comp([v('a', { owner: 's' }), v('b')], [group({ id: 's', kind: 'span', span: {} })]);
  const { host, show, now } = column(held, 'a');
  const anchor = field(host, 'anchor');
  anchor.enter('{"start":500}');
  expect(host.textContent).toContain('a span places it, so it takes no start anchor');
  show({ ...held, voices: [v('a'), v('b')] });
  expect(anchor.text()).toBe('{"start":500}');
  expect(anchor.invalid()).toBe(false);
  anchor.key('Enter');
  expect(now().voices[0]?.anchor).toEqual({ start: 500 });
});

/** The anchor menu's items by label: its markup, which says why where it is not offered, and whether it is. */
function inserts(host: HTMLElement) {
  act(() => host.querySelector<HTMLElement>('[aria-label="insert an anchor"]')?.click());
  const items = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  return (label: string) => {
    const item = items.find((i) => i.textContent?.startsWith(label));
    if (!item) throw new Error(`no ${label}`);
    return {
      html: item.outerHTML,
      offered: item.getAttribute('aria-disabled') !== 'true',
      pick: () => act(() => item.click()),
    };
  };
}

const byX = { tone: { code: '(s) => s.x' } };
const tone = (id: string, over: Partial<Voice> = {}) => v(id, { role: 'tone', ...over });

it('suggests no member of its own blend to wait on, and says why such an anchor is refused', () => {
  const pair = { ...comp([tone('a'), tone('b')]), blends: byX };
  const { host, now } = column(pair, 'a');
  expect(host.textContent).toContain('no voice to wait on');
  field(host, 'anchor').enter('{"start":{"after":"b"}}');
  expect(now()).toBe(pair);
  expect(host.textContent).toContain('“b” would wait on its own mark');
  done();

  const { host: third } = column({ ...pair, voices: [...pair.voices, v('c')] }, 'a');
  expect(third.textContent).toContain('“it” is c');
});

it('says why a blend cannot end, by its button and by clearing its signal', () => {
  const c = {
    ...comp([
      tone('a', { marks: { peak: 200 } }),
      v('c', { tags: ['lead'] }),
      tone('b', { marks: { peak: 200 }, tags: ['lead'] }),
      v('d', { anchor: { start: { of: { tag: 'lead', resolver: 'first' }, mark: 'peak' } } }),
    ]),
    blends: byX,
  };
  const { host, now } = column(c, 'a');
  const why = '“d” would lose what its anchor waits on';
  const button = [...host.querySelectorAll('button')].find((b) => b.textContent === 'unblend');
  expect(button?.disabled).toBe(true);
  expect(host.textContent).toContain(why);
  const signal = field(host, 'blend');
  signal.enter('');
  expect(now()).toBe(c);
  expect(signal.invalid()).toBe(true);
  signal.enter('() => 0.5');
  expect(now().blends).toEqual({ tone: { code: '() => 0.5' } });
  done();

  const free = column({ ...c, voices: c.voices.slice(0, 3) }, 'a');
  field(free.host, 'blend').enter('');
  expect(free.now().blends).toBeUndefined();
});

it('says why a span that holds a blend keeps its order', () => {
  const span = group({ id: 's', kind: 'span', span: { order: 'together' } });
  const c = comp([tone('a', { owner: 's' }), tone('b', { owner: 's' })], [span]);
  const why = 'a span must play its children together to hold a blend';
  expect(column({ ...c, blends: byX }, 's').host.textContent).toContain(why);
  done();
  expect(column(c, 's').host.textContent).not.toContain(why);
});

it.each([
  ['voice', comp([v('a'), v('b', { anchor: { start: { with: 'a' } } })])],
  ['group', comp([v('b', { anchor: { start: { with: 'a' } } })], [group({ id: 'a' })])],
] as const)('offers a %s only the anchors that would not make it wait on itself', (_kind, c) => {
  const { host, now } = column(c, 'a');
  const item = inserts(host);
  expect(item('start with it').offered).toBe(false);
  expect(item('start with it').html).toContain('would wait on its own mark');
  expect(item('fade out when it starts').offered).toBe(true);
  item('fade out when it starts').pick();
  expect([...now().voices, ...(now().groups ?? [])].find((x) => x.id === 'a')?.anchor).toEqual({
    out: { with: { name: 'b', resolver: 'first' } },
  });
});

it('offers a blended voice only the anchors its blend can take', () => {
  // `c` waits on the blend, whose members share one anchor.
  const c = comp([tone('a'), tone('b'), v('c', { anchor: { start: { with: 'b' } } })]);
  const { host } = column({ ...c, blends: byX }, 'a');
  const item = inserts(host);
  expect(item('start after it ends').offered).toBe(false);
  expect(item('start at 1 s, be gone by 3 s').offered).toBe(true);
});

it.each([
  ['under a span', { owner: 's' }, '{"out":{"with":"b"}}'],
  ['under none', {}, '{"start":{"after":{"name":"b","resolver":"first"}}}'],
] as const)('shows an example anchor the field takes %s', (_where, over, example) => {
  const c = comp([v('a', over), v('b', over)], [group({ id: 's', kind: 'span', span: {} })]);
  const { host, now } = column(c, 'a');
  const anchor = field(host, 'anchor');
  expect(anchor.placeholder()).toBe(example);
  anchor.enter(example);
  expect(now().voices[0]?.anchor).toEqual(JSON.parse(example));
});

it('says why a voice an anchor waits on cannot be deleted', () => {
  const { host } = column(comp([v('a'), v('b', { anchor: { start: { after: 'a' } } })]), 'a');
  const button = [...host.querySelectorAll('button')].find((b) => b.textContent === 'delete voice');
  expect(button?.disabled).toBe(true);
  expect(button?.parentElement?.textContent).toContain('“b” would lose what its anchor waits on');
});

it('keeps a weight through signal and back to number, one below 0 too', () => {
  for (const weight of [-0.25, 0.5]) {
    const { host, now } = column(comp([v('a', { weight })]), 'a');
    const form = (name: string) =>
      act(() =>
        [...host.querySelectorAll<HTMLElement>('[aria-label="weight form"] *')]
          .find((x) => x.textContent === name && x.matches('button, label, [role="radio"]'))
          ?.click(),
      );
    form('signal');
    expect(now().voices[0]?.weight).toEqual({ code: `() => ${weight}` });
    form('number');
    expect(now().voices[0]?.weight).toBe(weight);
    done();
  }
  done = () => {};
});

const still: Voice['patch'] = {
  kind: 'keys',
  period: 0,
  stops: [{ at: 0, delta: { scale: 2 } }],
};
it.each<[string, Partial<Voice>, number[], boolean]>([
  ['yet to start', { start: 500 }, [0], true],
  ['playing', {}, [500], true],
  ['frozen past its end', { freeze: 'after' }, [1800], true],
  ['over', {}, [1800], false],
  ['over, then sought back into', {}, [1800, 500], true],
  ['holding one pose for good', { patch: still, loop: true }, [500], false],
])('offers to scrub the patch of a voice only where a seek moves it: %s', (_, over, seeks, on) => {
  const { host, seek } = column(comp([v('a', over)]), 'a');
  for (const t of seeks) seek(t);
  const ruler = host.querySelector('[data-testid="timeline-ruler"]');
  expect(ruler).not.toBeNull();
  expect(ruler?.closest('[data-scrub-disabled]') === null).toBe(on);
});

it('shows a blend member’s hit error before the hits dialog is opened', () => {
  const c = {
    ...comp([
      v('a', {
        role: 'pair',
        hits: [{ at: 800, event: 'beat' }],
        patch: { ...patch, period: 500 },
      }),
      v('b', { role: 'pair' }),
    ]),
    blends: { pair: { code: '() => 1' } },
  };
  const { host } = column(c, 'a');
  expect(host.querySelector('[aria-label="voice errors"]')?.textContent).toContain(
    'hit at 800 ms falls outside its pass',
  );
});

it.each(['voice', 'group'])('lets a loaded %s clear its start under a span', (kind) => {
  const parent = group({ id: 's', kind: 'span', span: {} });
  const c =
    kind === 'voice'
      ? comp([v('a', { owner: 's', start: 100, anchor: { start: 100 } })], [parent])
      : comp(
          [],
          [
            parent,
            group({
              id: 'a',
              owner: 's',
              start: 100,
              anchor: { start: 100 },
              kind: 'span',
              span: {},
            }),
          ],
        );
  const { host } = column(c, 'a');
  expect(host.textContent).toContain('the span places it; set start to 0');
});

it('uses a numeric out example for the only child of a span', () => {
  const c = comp([v('a', { owner: 's' })], [group({ id: 's', kind: 'span', span: {} })]);
  const { host, now } = column(c, 'a');
  const anchor = field(host, 'anchor');
  expect(anchor.placeholder()).toBe('{"out":1000}');
  anchor.enter(anchor.placeholder());
  expect(now().voices[0]?.anchor).toEqual({ out: 1000 });
});

it('refuses a preset that keeps an imported start under a span and allows clearing it', () => {
  const c = comp(
    [v('a', { owner: 's', anchor: { start: 0 } }), v('b', { owner: 's' })],
    [group({ id: 's', kind: 'span', span: {} })],
  );
  const { host, now } = column(c, 'a');
  const clear = [...host.querySelectorAll('button')].find((b) => b.textContent === 'clear');
  expect(clear?.disabled).toBe(false);
  // No preset can keep that placement, so the menu itself is disabled.
  expect(host.querySelector<HTMLButtonElement>('[aria-label="insert an anchor"]')?.disabled).toBe(
    true,
  );
  field(host, 'anchor').enter('{"start":0,"out":{"with":"b"}}');
  expect(host.textContent).toContain('a span places it, so it takes no start anchor');
  act(() => clear?.click());
  expect(now().voices[0]?.anchor).toBeUndefined();
});

it('shows the refusal for clearing a loop end its dependent anchor needs', () => {
  const c = comp([
    v('a', { loop: true, anchor: { end: 1000 } }),
    v('b', { anchor: { start: { after: 'a' } } }),
  ]);
  const { host, now } = column(c, 'a');
  const clear = [...host.querySelectorAll('button')].find((b) => b.textContent === 'clear');
  expect(clear?.disabled).toBe(true);
  expect(clear?.parentElement?.textContent).toContain('“b” would lose what its anchor waits on');
  field(host, 'anchor').enter('');
  expect(field(host, 'anchor').invalid()).toBe(true);
  expect(now()).toBe(c);
});

it('offers motion freeze only to clear it or share it with a non-motion blend member', () => {
  const spring = (freeze?: Voice['freeze']) =>
    v('a', { freeze, patch: { kind: 'spring', channel: 'scale', opts: { to: 2 } } });
  for (const [composition, hint] of [
    [comp([spring()]), 'Motion already holds its target'],
    [comp([spring('both')]), 'Motion already holds its target'],
    [{ ...comp([{ ...spring(), role: 'tone' }, tone('b')]), blends: byX }, 'Applies to b'],
  ] as const) {
    const { host } = column(composition, 'a');
    expect(host.textContent).toContain(hint);
    const hintText = [...host.querySelectorAll('span')].find(
      (element) => element.childElementCount === 0 && element.textContent === hint,
    );
    let row = hintText?.parentElement;
    let trigger: HTMLButtonElement | null | undefined;
    while (row && !trigger) {
      trigger = row.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]');
      row = row.parentElement;
    }
    if (!trigger) throw new Error('no freeze selector');
    expect(trigger.disabled || trigger.getAttribute('aria-disabled') === 'true').toBe(
      composition.voices.length === 1 && !composition.voices[0]?.freeze,
    );
    if (composition.voices[0]?.freeze) {
      const control = trigger;
      act(() =>
        control.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' })),
      );
      const enabled = [...document.querySelectorAll('[role="option"]')]
        .filter((option) => option.getAttribute('aria-disabled') !== 'true')
        .map((option) => option.textContent);
      expect(enabled).toEqual(['none']);
    }
    done();
  }
  done = () => {};
});

it('writes a preset query that survives a later announcement of the voice’s name', () => {
  const { host, now } = column(comp([v('intro'), v('reply')]), 'reply');
  inserts(host)('start after it ends').pick();
  expect(now().voices[1]?.anchor).toEqual({
    start: { after: { name: 'intro', resolver: 'first' } },
  });
});

it('uses a later sibling when only it can place the preset’s custom mark', () => {
  const { host, now } = column(comp([v('a'), v('b'), v('c', { marks: { peak: 250 } })]), 'a');
  const peak = inserts(host)('start at the mark "peak"');
  expect(peak.offered).toBe(true);
  peak.pick();
  expect(now().voices[0]?.anchor).toEqual({
    start: { of: { name: 'c', resolver: 'first' }, mark: 'peak' },
  });
});
