import { expect, it } from 'vitest';
import { Player } from './kit/player';
import { FRAME } from './kit/scene';
import { catchUpScene, hideDuration, hideScene } from './Time';

it('advances only the plain sweep when the tab is hidden right after the first frame', () => {
  const config = { hideAt: 0, hideFor: 2500 };
  const opts = { duration: 8000, name: 'hide at start' };
  const plain = new Player(hideScene(false)(config), config, opts);
  const rebased = new Player(hideScene(true)(config), config, opts);
  try {
    expect(plain.at(1000).hidden).toBe(true);
    expect(rebased.at(1000).hidden).toBe(true);
    expect(plain.at(2500).poses[0]?.sweep).toBeCloseTo(2500 / 4000);
    expect(rebased.at(2500).poses[0]?.sweep).toBeCloseTo(0);
  } finally {
    plain.close();
    rebased.close();
  }
});

it('shows the entire longest hide and leaves time to see the return', () => {
  const config = { hideAt: 6000, hideFor: 4000 };
  const duration = hideDuration(config);
  expect(duration).toBe(10500);
  const player = new Player(hideScene(false)(config), config, { duration, name: 'latest hide' });
  try {
    expect(player.at(9900).hidden).toBe(true);
    const after = player.at(duration);
    expect(after.hidden).toBe(false);
    expect(after.history[0]?.t).toBe(0);
  } finally {
    player.close();
  }
});

it('ticks the catch-up dials once a grid cell when a grid is set', () => {
  const read = (grid: number) => {
    const config = { away: 2200, grid };
    const player = new Player(catchUpScene(config), config, {
      duration: 6000,
      name: `grid ${grid}`,
    });
    try {
      return player.at(1250).poses[0]?.value;
    } finally {
      player.close();
    }
  };
  expect(read(0)).toBeCloseTo(1.25, 1);
  expect(read(500)).toBeCloseTo(1, 5);
});

it('scrubs past the return from hiding with one rebase', () => {
  const config = { hideAt: 2000, hideFor: 2500 };
  const player = new Player(hideScene(true)(config), config, { duration: 8000, name: 'past hide' });
  try {
    player.at(0);
    expect(player.at(4600).t).toBeCloseTo(4600);
    expect(player.at(4600).poses[0]?.sweep).toBeCloseTo((2000 - FRAME + 100) / 4000, 1);
  } finally {
    player.close();
  }
});
