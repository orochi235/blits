import { kit, mix, patch, sum, transport } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, test, vi } from 'vitest';
import { previewPicks } from './preview-picks';

test('a seek restores the earlier preview mix and handle without cueing another', () => {
  const show = transport({ history: { ms: 1000, tape } });
  show.sync(0);
  const make = (x: number) => {
    const view = mix<string, { x: number }>(kit({ x: sum() }), { transport: show });
    return {
      mix: view,
      voice: view.cue({
        patch: patch<string, { x: number }>(100, () => ({ x }), { writes: ['x'] }),
        loop: true,
      }),
    };
  };
  const first = make(1);
  const draw = vi.fn();
  const picks = previewPicks<typeof first>(show, draw);
  try {
    picks.keep(first);
    show.sync(20);
    const before = show.seq;
    expect(first.mix.probe('cell').x).toBe(1);
    show.sync(40);
    show.drop(first.mix);
    first.mix.close();
    const second = make(2);
    picks.keep(second);
    show.sync(60);
    expect(first.mix.now).toBe(40);
    expect(second.mix.probe('cell').x).toBe(2);
    show.seek({ frame: before });
    expect(draw.mock.lastCall?.[0]).toBe(first);
    expect(first.mix.probe('cell').x).toBe(1);
    expect(second.mix.voices()).toHaveLength(0);
    expect(draw).toHaveBeenCalledTimes(3);
    show.seek(60);
    expect(draw.mock.lastCall?.[0]).toBe(second);
    expect(second.mix.probe('cell').x).toBe(2);
    show.drop(second.mix);
    second.mix.close();
  } finally {
    picks.close();
  }
});
