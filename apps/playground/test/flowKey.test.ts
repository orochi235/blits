import { flowKey } from '@pg/app/flowKey';
import { bothOf } from '@pg/blits/both';
import type { Composition } from '@pg/blits/composition';
import { flowOf } from '@pg/blits/flow';
import { PRESETS } from '@pg/blits/presets';
import { timingOf } from '@pg/blits/timing';
import { describe, expect, it } from 'vitest';
import { comp as compOf, group, voice } from './helpers';

describe('flowKey', () => {
  const first = PRESETS[0];
  if (!first) throw new Error('no presets');
  const comp = first.comp;
  it('is the same for an edit the diagram does not draw', () => {
    const renamed = { ...comp, title: `${comp.title}!`, length: comp.length + 100 };
    expect(flowKey(flowOf(renamed, new Set()))).toBe(flowKey(flowOf(comp, new Set())));
  });
  it('changes when a parameter a node shows changes', () => {
    const moved = { ...comp, voices: comp.voices.map((v) => ({ ...v, start: v.start + 100 })) };
    expect(flowKey(flowOf(moved, new Set()))).not.toBe(flowKey(flowOf(comp, new Set())));
  });
  it('changes when a node is faulted', () => {
    const id = comp.voices.map((v) => v.id);
    expect(flowKey(flowOf(comp, new Set(id)))).not.toBe(flowKey(flowOf(comp, new Set())));
  });

  const boxed = (g: Parameters<typeof group>[0]): Composition =>
    compOf(
      [voice({ id: 'a', owner: 'g', patch: { kind: 'keys', period: 100, stops: [] } })],
      [group(g)],
    );
  it('changes when the time a boxed group starts at changes', () => {
    const at = (start: number) => flowKey(timingOf(boxed({ id: 'g', start }), new Set()));
    expect(at(300)).not.toBe(at(100));
  });
  it('changes when a parameter a boxed group shows changes', () => {
    const at = (rate: number) => {
      const c = boxed({ id: 'g', rate });
      return flowKey(bothOf(flowOf(c, new Set()), timingOf(c, new Set())));
    };
    expect(at(2)).not.toBe(at(0.5));
  });
});
