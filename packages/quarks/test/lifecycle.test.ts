import { kit, mix } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { holdsEnded, membersOf } from '../../../test/ended.js';
import { channels, drive, type Emission } from '../src/index.js';
import { hold, system } from './fixtures.js';

const K = kit<Emission>(channels);
const src = (file: string) => new URL(`../src/${file}.ts`, import.meta.url);
const setup = () => {
  const m = mix<unknown, Emission>(K);
  const q = drive(m, { kit: K });
  m.sync(0);
  return { m, q, source: q.wire(system()) };
};

describe('what a host dropped', () => {
  holdsEnded('a dropped emitter', {
    members: () => membersOf(src('source'), 'Emitter'),
    make: () => {
      const emitter = setup().source.at([0, 0, 0]);
      emitter.drop();
      return emitter;
    },
    refuses: { cue: (e) => e.cue({ patch: hold({ rate: 1 }) }), burst: (e) => e.burst(1) },
    quiet: { drop: (e) => e.drop() },
    answers: { source: (e) => e.source },
  });

  // Dropping a source drops its emitters. The system is the host's still, so it takes new ones.
  holdsEnded('a dropped source', {
    members: () => membersOf(src('source'), 'Source'),
    make: () => {
      const { source } = setup();
      source.at([0, 0, 0]);
      source.drop();
      return source;
    },
    quiet: { drop: (s) => s.drop() },
    answers: { system: (s) => s.system, at: (s) => s.at([0, 0, 0]), copy: (s) => s.copy() },
  });

  // Nothing ends a driver, and a subject may be detached between two frames, so these ask for one
  // that is not there.
  const gone = {};
  holdsEnded('a driver, for a detached subject', {
    members: () => membersOf(src('drive'), 'Driver'),
    make: () => {
      const { q } = setup();
      q.attach(gone, system(), { at: [0, 0, 0] });
      q.detach(gone);
      return q;
    },
    quiet: {
      detach: (q) => q.detach(gone),
      burst: (q) => q.burst(gone, 3),
      attach: (q) => q.attach(gone, system(), { at: [0, 0, 0] }),
    },
    answers: {
      wire: (q) => q.wire(system()),
      particles: (q) => q.particles({}),
      write: (q) => q.write(),
      emitted: (q) => q.emitted,
    },
  });

  it('emits from an emitter made after its source was dropped', () => {
    const { m, q, source } = setup();
    source.at([0, 0, 0]);
    source.drop();
    source.at([0, 0, 0]).burst(2);
    m.sync(10);
    q.write();
    expect(source.system.particleNum).toBe(2);
  });
});
