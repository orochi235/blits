import { expect, it } from 'vitest';
import { Player } from '../kit/player';
import { type SignalConfig, signalScene } from './scene';

it('records the host’s last write when the panel seeks past an unwritten input change', () => {
  const c: SignalConfig = { input: 'steps', rise: 0, fall: 0, on: 0.6, off: 0.4 };
  const scene = signalScene(c);
  let seek: (() => void) | undefined;
  const p = new Player(
    {
      ...scene,
      attach: (m) => {
        seek = () => m.seek(2500);
        return { close() {} };
      },
    },
    c,
    { name: 'signal panel seek', duration: 4000 },
  );
  try {
    expect(p.at(500).history.at(-1)?.values).toEqual([0.1, 0.1, 0]);
    expect(seek).toBeDefined();
    seek?.();
    const sought = p.moved();
    expect(sought?.t).toBeGreaterThan(2000);
    expect(sought?.history.at(-1)?.values).toEqual([0.1, 0.1, 0]);
  } finally {
    p.close();
  }
});
