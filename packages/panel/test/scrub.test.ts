// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import type { Command, Event, Source } from '../src/protocol.js';
import { Panel } from '../src/ui/Panel.js';
import { decode, encode, wireSource } from '../src/wire.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = '';
});

/** A source whose page answers later, as one across the DevTools extension's ports does. */
function slow() {
  const fns = new Set<(e: Event) => void>();
  const sent: Command[] = [];
  const source: Source = {
    subscribe(fn) {
      fns.add(fn);
      return () => fns.delete(fn);
    },
    send: (c) => sent.push(c),
  };
  const emit = (e: Event) => {
    for (const fn of [...fns]) fn(e);
  };
  return { source, sent, emit };
}

const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));

/** Sets a range's value as the browser does when it is dragged or stepped, then fires `kinds`. */
function slide(el: HTMLInputElement, value: string, kinds: string[]) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, value);
  for (const kind of kinds) el.dispatchEvent(new Event(kind, { bubbles: true }));
}

describe('the scrub bar', () => {
  it('seeks once to where it was let go, and stays there until the page answers', async () => {
    const { source, sent, emit } = slow();
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(Panel, { docked: true, source }));
    });
    await act(async () => {
      emit({
        kind: 'mixes',
        mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
      });
      emit({ kind: 'picked', mix: 1, subject: null });
      emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 900, reach: 100 } });
      await frame();
    });
    const scrub = host.querySelector('.bp-scrub') as HTMLInputElement;
    expect(scrub.disabled).toBe(false);
    sent.length = 0;
    // A key step on a range fires both at once, before the page can answer.
    await act(async () => {
      slide(scrub, '100', ['input', 'change']);
    });
    expect(sent).toEqual([{ kind: 'seek', to: 100, seq: 1, viewer: expect.any(String) }]);
    expect(scrub.value).toBe('100');
    await act(async () => {
      emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 100, reach: 100 } });
      await frame();
    });
    expect(scrub.value).toBe('100');
    expect(host.querySelector('.bp-bar .bp-time')?.textContent).toBe('0.10s');
    await act(async () => root.unmount());
  });

  async function mount() {
    const { source, sent, emit } = slow();
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(Panel, { docked: true, source }));
    });
    await act(async () => {
      emit({
        kind: 'mixes',
        mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
      });
      emit({ kind: 'picked', mix: 1, subject: null });
    });
    const scrub = host.querySelector('.bp-scrub') as HTMLInputElement;
    return { root, sent, emit, scrub };
  }
  const held = (now: number, reach: number) =>
    ({ kind: 'hold', hold: { state: 'held', rate: 0, now, reach } }) as const;

  it('forgets how far one hold reached once the clock is freed, within one frame', async () => {
    const { root, emit, scrub } = await mount();
    await act(async () => {
      emit(held(60_000, 0));
      await frame();
    });
    expect(Number(scrub.max)).toBe(60_000);
    await act(async () => {
      emit({ kind: 'hold', hold: { state: 'free', rate: 1, now: 2000, reach: 2000 } });
      emit(held(2000, 2000));
      await frame();
    });
    expect(scrub.disabled).toBe(true);
    await act(async () => root.unmount());
  });

  it('clears the previous mix’s clock and its queued readings on a mix switch', async () => {
    const { root, emit, scrub } = await mount();
    await act(async () => {
      emit(held(1000, 0));
      await frame();
    });
    const step = document.querySelector<HTMLButtonElement>('[title="step one frame"]');
    expect(step?.disabled).toBe(false);
    await act(async () => {
      emit(held(2000, 0));
      emit({ kind: 'picked', mix: 2, subject: null });
    });
    expect(step?.disabled).toBe(true);
    expect(scrub.disabled).toBe(true);
    await act(async () => {
      await frame();
    });
    expect(step?.disabled).toBe(true);
    await act(async () => root.unmount());
  });

  it('reaches as far as any reading went, even one drawn over in the same frame', async () => {
    const { root, emit, scrub } = await mount();
    await act(async () => {
      emit(held(1000, 0));
      await frame();
    });
    await act(async () => {
      emit(held(1016, 0));
      emit(held(900, 0));
      await frame();
    });
    expect(Number(scrub.max)).toBe(1016);
    await act(async () => root.unmount());
  });

  it('reaches only as far as a replacement page has gone', async () => {
    const { root, emit, scrub } = await mount();
    const reading = (now: number) =>
      emit({ kind: 'hold', hold: { ...held(now, 0).hold, frontier: now } });
    await act(async () => {
      reading(60_000);
      await frame();
    });
    expect(Number(scrub.max)).toBe(60_000);
    await act(async () => {
      reading(2000);
      await frame();
    });
    expect(Number(scrub.max)).toBe(2000);
    await act(async () => root.unmount());
  });

  it('disables stepping when the held clock cannot advance', async () => {
    const { root, emit, scrub } = await mount();
    await act(async () => {
      emit({ kind: 'hold', hold: { ...held(1000, 0).hold, canStep: false } });
      await frame();
    });
    const step = document.querySelector<HTMLButtonElement>('[title="step one frame"]');
    expect(step?.disabled).toBe(true);
    expect(scrub.disabled).toBe(false);
    const note = () => document.querySelector('.bp-note')?.textContent;
    expect(note()).not.toContain('stepping');
    await act(async () => {
      emit({ kind: 'hold', hold: { ...held(1000, 0).hold, canStep: true } });
      await frame();
    });
    expect(note()).toContain('stepping');
    // A free clock's reading does not say whether a held one could step.
    await act(async () => {
      emit({ kind: 'hold', hold: { state: 'free', rate: 1, now: 1000, reach: 1000 } });
      await frame();
    });
    expect(note()).not.toContain('stepping');
    await act(async () => root.unmount());
  });

  it('cannot step a held mix that has never synced', async () => {
    const { root, emit } = await mount();
    await act(async () => {
      emit(held(Number.NaN, Number.NaN));
      await frame();
    });
    expect(
      (document.querySelector('button[title="step one frame"]') as HTMLButtonElement).disabled,
    ).toBe(true);
    // Its agent says nothing of stepping, and the note must not promise it.
    expect(document.querySelector('.bp-note')?.textContent).toBe(
      'no history · playback available while held',
    );
    await act(async () => root.unmount());
  });

  it('promises playback only where the mix’s own clock runs, held or free', async () => {
    const { root, emit } = await mount();
    const note = async (hold: Extract<Event, { kind: 'hold' }>['hold']) => {
      await act(async () => {
        emit({ kind: 'hold', hold });
        await frame();
      });
      return document.querySelector('.bp-note')?.textContent;
    };
    const free = { state: 'free', rate: 1, now: 1000, reach: 1000 } as const;
    const stopped = 'no history · its own clock is stopped';
    expect(await note({ ...free, canPlay: false })).toBe(stopped);
    expect(await note({ ...held(1000, 0).hold, canStep: false, canPlay: false })).toBe(stopped);
    const plays = 'no history · playback available while held';
    expect(await note({ ...free, canPlay: true })).toBe(plays);
    expect(await note({ ...held(1000, 0).hold, canStep: false, canPlay: true })).toBe(plays);
    await act(async () => root.unmount());
  });

  it('shows a held rate that is none of the presets', async () => {
    const { root, emit } = await mount();
    await act(async () => {
      emit({ kind: 'hold', hold: { state: 'held', rate: 0.75, now: 100, reach: 0 } });
      await frame();
    });
    const rate = document.querySelector('select[aria-label="rate"]') as HTMLSelectElement;
    expect(rate.selectedOptions[0]?.textContent).toBe('×0.75');
    await act(async () => root.unmount());
  });

  it('stays where it was put until the page answers that seek, not an older reading', async () => {
    const { root, sent, emit, scrub } = await mount();
    await act(async () => {
      emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 900, reach: 100, seek: 0 } });
      await frame();
    });
    await act(async () => {
      slide(scrub, '100', ['input']);
    });
    expect(sent.at(-1)).toEqual({ kind: 'seek', to: 100, seq: 1, viewer: expect.any(String) });
    // A reading sent before the page handled the seek.
    await act(async () => {
      emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 900, reach: 100, seek: 0 } });
      await frame();
    });
    expect(scrub.value).toBe('100');
    await act(async () => {
      emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 120, reach: 100, seek: 1 } });
      await frame();
    });
    expect(scrub.value).toBe('120');
    await act(async () => root.unmount());
  });
});

it.each([false, true])(
  'clears an acknowledged=%s seek when the page behind the same source changes',
  async (acknowledged) => {
    const { source, emit } = slow();
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    await act(async () => root.render(createElement(Panel, { source, docked: true })));
    try {
      await act(async () => {
        emit({
          kind: 'mixes',
          mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
        });
        emit({ kind: 'picked', mix: 1, subject: null });
        emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 1000, reach: 0, seek: 0 } });
        await frame();
      });
      const scrub = host.querySelector('.bp-scrub') as HTMLInputElement;
      await act(async () => {
        slide(scrub, '300', ['input']);
      });
      if (acknowledged)
        await act(async () => {
          emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 350, reach: 0, seek: 1 } });
          await frame();
        });
      expect(scrub.value).toBe(acknowledged ? '350' : '300');
      await act(async () => {
        emit({ kind: 'hold', hold: { state: 'free', rate: 1, now: 0, reach: 0, seek: 0 } });
        emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 900, reach: 0, seek: 0 } });
        await frame();
      });
      expect(scrub.value).toBe('900');
    } finally {
      await act(async () => root.unmount());
    }
  },
);

it('acknowledges only the requesting viewer, even when responses share a frame', async () => {
  const { source, emit, sent } = slow();
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () =>
    root.render(
      createElement(
        'div',
        null,
        createElement(Panel, { source, docked: true }),
        createElement(Panel, { source, docked: true }),
      ),
    ),
  );
  try {
    await act(async () => {
      emit({
        kind: 'mixes',
        mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
      });
      emit({ kind: 'picked', mix: 1, subject: null });
      emit({
        kind: 'hold',
        hold: { state: 'held', rate: 0, now: 900, reach: 0, seek: 0, seekAck: null },
      });
      await frame();
    });
    const [a, b] = [...host.querySelectorAll<HTMLInputElement>('.bp-scrub')];
    if (!a || !b) throw new Error('missing scrub controls');
    await act(async () => {
      slide(a, '100', ['input']);
      slide(b, '300', ['input']);
    });
    const [first, second] = sent.filter((c) => c.kind === 'seek');
    expect(first?.seq).toBe(second?.seq);
    expect(first?.viewer).not.toBe(second?.viewer);
    const answer = (c: typeof first, now: number) => {
      if (c?.viewer === undefined || c.seq === undefined)
        throw new Error('missing viewer identifier');
      emit({
        kind: 'hold',
        hold: {
          state: 'held',
          rate: 0,
          now,
          reach: 0,
          seek: c.seq,
          seekAck: { viewer: c.viewer, seq: c.seq },
        },
      });
    };
    await act(async () => {
      answer(first, 120);
      await frame();
    });
    expect([a.value, b.value]).toEqual(['120', '300']);
    await act(async () => {
      answer(second, 320);
      answer(first, 160);
      await frame();
    });
    expect([a.value, b.value]).toEqual(['160', '160']);
  } finally {
    await act(async () => root.unmount());
  }
});

it('shows the page’s own time once the connection a seek was lost on is renewed', async () => {
  let reach: (text: string) => void = () => {};
  let down = false;
  const seeks: Command[] = [];
  const say = (e: Event) => reach(encode({ e }));
  // A page that stays held at 900, and says so on every hello.
  const source = wireSource({
    send: (text) => {
      const m = decode<{ hello?: true; c?: Command }>(text);
      if (m.c?.kind === 'seek') seeks.push(m.c);
      if (down || m.hello !== true) return;
      say({
        kind: 'mixes',
        mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
      });
      say({ kind: 'picked', mix: 1, subject: null });
      say({
        kind: 'hold',
        hold: { state: 'held', rate: 0, now: 900, reach: 0, frontier: 900, seek: 0, seekAck: null },
      });
    },
    listen: (fn) => {
      reach = fn;
      return () => {};
    },
  });
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => {
    root.render(createElement(Panel, { source, docked: true }));
    await frame();
  });
  try {
    const scrub = host.querySelector('.bp-scrub') as HTMLInputElement;
    expect(scrub.value).toBe('900');
    down = true;
    await act(async () => slide(scrub, '300', ['input']));
    expect(seeks).toHaveLength(1);
    expect(scrub.value).toBe('300');
    down = false;
    await act(async () => {
      source.refresh();
      await frame();
    });
    expect(scrub.value).toBe('900');
  } finally {
    await act(async () => root.unmount());
  }
});

it('shows nothing asked for where the source throws as it is sent', async () => {
  const { source, emit } = slow();
  const host = document.body.appendChild(document.createElement('div'));
  const errors: unknown[] = [];
  const root = createRoot(host);
  const caught = (e: ErrorEvent) => {
    e.preventDefault();
    errors.push(e.error);
  };
  window.addEventListener('error', caught);
  await act(async () => root.render(createElement(Panel, { source, docked: true })));
  try {
    await act(async () => {
      emit({
        kind: 'mixes',
        mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
      });
      emit({ kind: 'picked', mix: 1, subject: null });
      emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 900, reach: 0 } });
      await frame();
    });
    const scrub = host.querySelector('.bp-scrub') as HTMLInputElement;
    const pick = host.querySelector('.bp-side button') as HTMLButtonElement;
    source.send = () => {
      throw new Error('the socket is connecting');
    };
    await act(async () => slide(scrub, '300', ['input']));
    await act(async () => pick.click());
    expect(errors).toHaveLength(2);
    expect(scrub.value).toBe('900');
    expect(pick.className).not.toContain('bp-on');
  } finally {
    source.send = () => {};
    await act(async () => root.unmount());
    window.removeEventListener('error', caught);
  }
});

it('keeps nothing of the page before a renewal, answered or not', async () => {
  const { source, emit } = slow();
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => root.render(createElement(Panel, { source, docked: true })));
  // An agent too old to send `frontier`, whose next page numbers its mix alike.
  const page = (now: number) => {
    emit({
      kind: 'mixes',
      mixes: [{ id: 1, name: 'show', release: '', channels: [], history: null }],
    });
    emit({ kind: 'picked', mix: 1, subject: null });
    emit({ kind: 'hold', hold: { state: 'held', rate: 0, now, reach: 0 } });
  };
  try {
    await act(async () => {
      page(60_000);
      await frame();
    });
    const scrub = host.querySelector('.bp-scrub') as HTMLInputElement;
    const picker = host.querySelector('select[aria-label="mix"]') as HTMLSelectElement;
    const hold = host.querySelector('.bp-bar button') as HTMLButtonElement;
    expect([scrub.max, scrub.disabled, picker.value]).toEqual(['60000', false, '1']);
    await act(async () => {
      emit({ kind: 'hold', hold: { state: 'held', rate: 0, now: 61_000, reach: 0 } });
      emit({ kind: 'renewed' });
      await frame();
    });
    expect([picker.value, picker.options.length]).toEqual(['', 1]);
    expect([scrub.disabled, hold.disabled]).toEqual([true, true]);
    await act(async () => {
      page(2000);
      await frame();
    });
    expect([scrub.max, scrub.disabled]).toEqual(['2000', false]);
  } finally {
    await act(async () => root.unmount());
  }
});
