// @vitest-environment happy-dom

import { kit, mix, patch, sum } from '@msb235/blits';
import { afterEach, describe, expect, it } from 'vitest';
import { messages, thrownLater } from '../../../test/later.js';
import { agent } from '../src/agent.js';
import { Delivery } from '../src/delivery.js';
import type { Event } from '../src/protocol.js';

const K = kit<{ x: number }>({ x: sum() });
const still = patch<unknown, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] });

const disposers: (() => void)[] = [];
afterEach(() => {
  for (const d of disposers.splice(0)) d();
  document.body.innerHTML = '';
});

function made(name: string, subject: unknown = { name }) {
  const m = mix<unknown, { x: number }>(K, { name });
  disposers.push(() => m.close());
  m.cue({ patch: still, subjects: [subject] });
  return m;
}

function setup() {
  const a = agent();
  disposers.push(() => a.dispose());
  const snapshot: Event[] = [];
  a.subscribe((e) => snapshot.push(e))();
  const mixes = snapshot.find((e) => e.kind === 'mixes')?.mixes ?? [];
  return { a, idOf: (name: string) => mixes.find((m) => m.name === name)?.id as number };
}

const kinds = (events: Event[]) => events.map((e) => e.kind);

describe("the agent's events", () => {
  it('reach every subscriber when an earlier one throws, and the throw comes out later', () => {
    made('throws-a');
    made('throws-b');
    const { a, idOf } = setup();
    a.subscribe((e) => {
      if (e.kind === 'picked' && e.mix !== null) throw new Error('render');
    });
    const seen: Event[] = [];
    a.subscribe((e) => seen.push(e));
    seen.length = 0;
    const errors = thrownLater(() => a.send({ kind: 'mix', id: idOf('throws-b') }));
    expect(messages(errors)).toEqual(['render']);
    expect(seen[0]).toMatchObject({ kind: 'picked', mix: idOf('throws-b') });
    expect(kinds(seen)).toEqual(expect.arrayContaining(['samples', 'subjects', 'voices', 'hold']));
  });

  it('finish going out before what a subscriber sends back does', () => {
    const { a } = setup();
    a.subscribe((e) => {
      if (e.kind === 'circles' && e.on) a.send({ kind: 'circles', on: false });
    });
    const seen: boolean[] = [];
    a.subscribe((e) => {
      if (e.kind === 'circles') seen.push(e.on);
    });
    seen.length = 0;
    a.send({ kind: 'circles', on: true });
    expect(seen).toEqual([true, false]);
  });

  it('throw from a subscribe only what its own subscriber threw', () => {
    const { a } = setup();
    let inner: (() => void) | null = null;
    let calls = 0;
    a.subscribe((e) => {
      if (e.kind !== 'circles' || !e.on || inner !== null) return;
      // Its snapshot waits for the event going out, so its error cannot come from here.
      inner = a.subscribe(() => {
        calls++;
        throw new Error('nested');
      });
    });
    const seen: boolean[] = [];
    a.subscribe((e) => {
      if (e.kind === 'circles') seen.push(e.on);
    });
    seen.length = 0;
    expect(messages(thrownLater(() => a.send({ kind: 'circles', on: true })))).toEqual(['nested']);
    a.send({ kind: 'circles', on: false });
    expect(calls).toBe(1);
    expect(seen).toEqual([true, false]);
  });

  it('are each subscriber’s own, its first snapshot too', () => {
    made('own-a');
    made('own-b');
    const { a, idOf } = setup();
    a.send({ kind: 'mix', id: idOf('own-a') });
    a.send({ kind: 'seek', to: 0, seq: 1, viewer: 'mine' });
    a.subscribe((e) => {
      if (e.kind === 'hold' && e.hold.seekAck) e.hold.seekAck.viewer = 'changed';
    });
    const seen: unknown[] = [];
    a.subscribe((e) => {
      if (e.kind === 'hold') seen.push(e.hold.seekAck);
    });
    a.send({ kind: 'hold', on: false });
    expect(seen).toEqual([
      { viewer: 'mine', seq: 1 },
      { viewer: 'mine', seq: 1 },
    ]);
  });

  it('send nothing of a first snapshot that could not be made, at once or in turn', () => {
    const m = mix<unknown, { x: number }>(K, {
      name: 'label-throws',
      labelOf: () => {
        if (bad) throw new Error('label');
        return 'it';
      },
    });
    let bad = false;
    disposers.push(() => m.close());
    m.cue({ patch: still, subjects: [{}] });
    const { a, idOf } = setup();
    a.send({ kind: 'mix', id: idOf('label-throws') });
    let calls = 0;
    const subscribe = () => a.subscribe(() => calls++);
    bad = true;
    expect(subscribe).toThrow('label');
    const nested: unknown[] = [];
    a.send({ kind: 'mix', id: null });
    bad = false;
    a.send({ kind: 'mix', id: idOf('label-throws') });
    a.subscribe((e) => {
      if (e.kind !== 'circles' || !e.on) return;
      bad = true;
      try {
        subscribe();
      } catch (err) {
        nested.push(err);
      }
      bad = false;
    });
    a.send({ kind: 'circles', on: true });
    expect(nested).toEqual([new Error('label')]);
    expect(calls).toBe(0);
  });

  it('end a first snapshot on what the app picked while it was collected', () => {
    let onLabel = () => {};
    const m = mix<unknown, { x: number }>(K, {
      name: 'label-picks',
      labelOf: () => {
        onLabel();
        return 'one';
      },
    });
    disposers.push(() => m.close());
    m.cue({ patch: still, subjects: [{}] });
    made('label-picked', { name: 'two' });
    const { a, idOf } = setup();
    a.send({ kind: 'mix', id: idOf('label-picks') });
    const opened = (picks: () => void) => {
      const seen: Event[] = [];
      onLabel = () => {
        onLabel = () => {};
        picks();
      };
      a.subscribe((e) => seen.push(e))();
      const last = <T extends Event['kind']>(kind: T) =>
        seen.filter((e): e is Extract<Event, { kind: T }> => e.kind === kind).at(-1);
      return { seen, last };
    };
    const whole = opened(() => {}).last('subjects')?.subjects ?? [];
    expect(whole.map((s) => s.label)).toEqual(['one']);
    const subject = whole[0]?.id as number;
    const picked = opened(() => a.send({ kind: 'subject', id: subject }));
    expect(picked.last('picked')).toMatchObject({ mix: idOf('label-picks'), subject });
    const other = opened(() => a.send({ kind: 'mix', id: idOf('label-picked') }));
    expect(other.seen[0]?.kind).toBe('mixes');
    expect(other.last('picked')?.mix).toBe(idOf('label-picked'));
    expect(other.last('subjects')?.subjects.map((s) => s.label)).toEqual(['two']);
  });

  it('stop once a subscriber disposes the agent from its first snapshot', () => {
    const { a } = setup();
    const seen: Event[] = [];
    a.subscribe((e) => {
      seen.push(e);
      a.dispose();
    });
    expect(kinds(seen)).toEqual(['mixes']);
  });

  it('reach every subscriber before those of a dispose one of them makes', () => {
    const { a } = setup();
    a.send({ kind: 'arm', on: true });
    a.subscribe((e) => {
      if (e.kind === 'circles' && e.on) a.dispose();
    });
    const seen: Event[] = [];
    a.subscribe((e) => seen.push(e));
    seen.length = 0;
    a.send({ kind: 'circles', on: true });
    a.send({ kind: 'circles', on: false });
    expect(seen.slice(seen.findIndex((e) => e.kind === 'circles'))).toEqual([
      { kind: 'circles', on: true },
      { kind: 'arming', on: false },
    ]);
  });

  it('say a pick on the page ended only once the pick is made', () => {
    const el = document.body.appendChild(document.createElement('i'));
    const m = made('click-a', el);
    made('click-b');
    const { a } = setup();
    a.send({ kind: 'arm', on: true });
    a.subscribe((e) => {
      if (e.kind === 'arming' && !e.on) a.dispose();
    });
    // The first snapshot said it was armed, so only the click's own disarm disposes.
    el.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
    expect(m.probe).toBe(Object.getPrototypeOf(m).probe);
  });
});

it('skips an unfinished snapshot when disposal drains the queue', () => {
  const delivery = new Delivery();
  const events: Event[] = [];
  delivery.subscribe(
    (e) => events.push(e),
    () => {},
  );
  const opening: Event[] = [];
  expect(() =>
    delivery.subscribe(
      (e) => opening.push(e),
      () => {
        delivery.drop();
        delivery.emit({ kind: 'arming', on: false });
        delivery.end();
        throw new Error('snapshot');
      },
    ),
  ).toThrow('snapshot');
  expect(kinds(events)).toEqual(['arming']);
  expect(opening).toEqual([]);
});
it('puts renewal after queued snapshots, even before a subscriber has heard one', () => {
  const delivery = new Delivery();
  const events: Event[] = [];
  delivery.unit(() => {
    delivery.subscribe(
      (e) => events.push(e),
      (send) => send({ kind: 'circles', on: true }),
    );
    delivery.renew({ kind: 'renewed' });
    delivery.emit({ kind: 'circles', on: false }, true);
  })();
  expect(kinds(events)).toEqual(['circles', 'renewed', 'circles']);
});

it('refuses a subscriber that requests renewal and then throws from its opening state', () => {
  const delivery = new Delivery();
  const open = () =>
    delivery.subscribe(
      () => {
        delivery.renew({ kind: 'renewed' });
        throw new Error('opening');
      },
      () => delivery.emit({ kind: 'circles', on: true }, true),
    );
  let thrown: unknown;
  const later = thrownLater(() => {
    try {
      open();
    } catch (error) {
      thrown = error;
    }
  });
  expect(thrown).toEqual(new Error('opening'));
  expect(later).toEqual([]);
  expect(delivery.size).toBe(0);
});
