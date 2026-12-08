import { expect, test } from 'vitest';
import type { Ink } from '../kit/ink';
import { Player } from '../kit/player';
import { FRAME } from '../kit/scene';
import { FADE_DURATION, fadeScene } from './Fade';
import { retargetScene } from './Retarget';
import { timeline } from './shared';

test('retarget hands off once at cut time and holds its last stop', () => {
  const config = { at: 1800, current: true };
  const player = new Player(retargetScene(config), config, {
    name: 'retarget test',
    duration: 4000,
  });
  try {
    const before = player.at(config.at - FRAME);
    const handoff = player.at(config.at);
    expect(before.poses[0]?.x).toBeLessThan(4);
    expect(handoff.poses[0]?.x).toBeCloseTo(before.poses[0]?.x as number, 1);
    expect(player.at(4000).poses[0]?.x).toBe(1);
  } finally {
    player.close();
  }
});

test('the latest fade call reaches rest before the final frame', () => {
  const config = { at: 4200, ease: 'ease-in-out' } as const;
  const player = new Player(fadeScene(config), config, {
    name: 'fade test',
    duration: FADE_DURATION,
  });
  try {
    expect(player.at(FADE_DURATION).poses.every((p) => p.envelope === 0 && p.lift === 0)).toBe(
      true,
    );
  } finally {
    player.close();
  }
});

test('coincident marks stack and late captions stay inside the chart', () => {
  const labels = new Map<string, { x: number; y: number }>();
  const ctx = {
    beginPath() {},
    strokeRect() {},
    rect() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    save() {},
    restore() {},
    setLineDash() {},
    clip() {},
    measureText: (text: string) => ({ width: text.length * 7 }),
    fillText: (text: string, x: number, y: number) => labels.set(text, { x, y }),
  } as unknown as CanvasRenderingContext2D;
  const box = { x: 12, y: 72, w: 250, h: 52 };
  timeline(ctx, box, {} as Ink, [], {
    t: 500,
    duration: 1000,
    label: 'Lift',
    marks: [
      { at: 500, text: 'fade()' },
      { at: 500, text: 'deadline' },
      { at: 1000, text: 'late mark' },
    ],
  });
  expect(labels.get('fade()')?.y).not.toBe(labels.get('deadline')?.y);
  for (const [text, { x }] of labels) {
    if (text === 'Lift') continue;
    expect(x).toBeGreaterThanOrEqual(box.x);
    expect(x + text.length * 7).toBeLessThanOrEqual(box.x + box.w);
  }
});
