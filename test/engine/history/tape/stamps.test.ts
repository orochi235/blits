import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { nextStamp, record, replay } from '../../../../src/engine/history/tape/tape.js';
import { type Mixer, mix } from '../../../../src/engine/mix/mixer.js';
import { Transport } from '../../../../src/engine/time/transport/transport.js';

it('retains the phase of each same-frame call and resumes that frame after its read', () => {
  const source = new Transport({ ms: 10_000, tape }, true);
  const m = mix<object, { x: number }>(kit({ x: sum() }), { transport: source }) as Mixer<
    object,
    { x: number }
  >;
  const subject = {};
  const at: number[] = [];
  const copy = new Transport(undefined, true);

  source.sync(50);
  source.sync(100);
  record(m, 'early', ({ transport }) => at.push(transport(source).seq));
  record(m, 'also early', ({ transport }) => at.push(transport(source).seq));
  m.probe(subject);
  record(m, 'late', ({ transport }) => at.push(transport(source).seq));
  source.sync(200);
  source.seek(50);

  copy.now = 50;
  copy.u = 50;
  const reads = { frame: new Set<Mixer<unknown, unknown>>(), late: new Map() };
  const stage = { transport: () => copy, mix: () => undefined };
  replay(
    source,
    () => true,
    copy,
    stage,
    false,
    () => false,
    reads,
  );
  expect(at).toHaveLength(2);
  expect(nextStamp(source)?.lateSlots).toEqual([m.slot]);
  const stoppedAt = copy.ticked;
  replay(
    source,
    () => true,
    copy,
    stage,
    false,
    () => false,
    reads,
  );
  expect(at).toHaveLength(3);
  expect(at.every((seq) => seq === at[0])).toBe(true);
  expect(copy.ticked).toBe(stoppedAt);
});

it('keeps the final reads of a recorded frame closed by a seek', () => {
  const source = new Transport({ ms: 1000, tape }, true);
  const m = mix<object, { x: number }>(kit({ x: sum() }), { transport: source }) as Mixer<
    object,
    { x: number }
  >;
  source.sync(0);
  source.sync(100);
  record(m, 'early', () => {});
  m.probe({});
  source.seek(0);
  expect(nextStamp(source)?.readSlots).toEqual([m.slot]);
});
