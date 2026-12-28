import { expect, test } from 'vitest';
import type { Ink } from '../kit/ink';
import { Player } from '../kit/player';
import { FRAME } from '../kit/scene';
import { FADE_DURATION, fadeScene } from './Fade';
import { HANDOVER_DURATION, handoverScene } from './Handover';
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
  const segments: [number, number, number][] = [];
  let start = 0;
  const labels = new Map<string, { x: number; y: number }>();
  const ctx = {
    beginPath() {},
    strokeRect() {},
    rect() {},
    moveTo(_x: number, y: number) {
      start = y;
    },
    lineTo(x: number, y: number) {
      segments.push([x, start, y]);
    },
    stroke() {},
    save() {},
    restore() {},
    setLineDash() {},
    clip() {},
    measureText: (text: string) => ({ width: text.length * 7 }),
    fillText: (text: string, x: number, y: number) => labels.set(text, { x, y }),
  } as unknown as CanvasRenderingContext2D;
  const box = { x: 12, y: 72, w: 250, h: 52 };
  const opts = {
    t: 0,
    duration: 1000,
    label: 'Lift',
    marks: [
      { at: 500, text: 'fade()' },
      { at: 500, text: 'deadline' },
      { at: 1000, text: 'late mark' },
    ],
  };
  timeline(ctx, box, {} as Ink, [], opts);
  expect(segments).toContainEqual([box.x + 0.5, box.y, box.y + box.h]);
  expect(labels.get('fade()')?.y).not.toBe(labels.get('deadline')?.y);
  for (const [text, { x }] of labels) {
    if (text === 'Lift') continue;
    expect(x).toBeGreaterThanOrEqual(box.x);
    expect(x + text.length * 7).toBeLessThanOrEqual(box.x + box.w);
  }

  segments.length = 0;
  timeline(ctx, box, {} as Ink, [], { ...opts, t: 552 });
  expect(segments.filter(([x]) => x === 150.5)).toEqual([
    [150.5, box.y, 86],
    [150.5, 118, box.y + box.h],
  ]);
});

test('a late handover frame preserves the ramp and deadline on the chart', () => {
  for (const config of [
    { leave: 'ramp', deadline: 2500 },
    { leave: 'rest', deadline: 2500 },
    { leave: 'rest', deadline: 4100 },
  ] as const) {
    const options = { name: 'handover test', duration: HANDOVER_DURATION };
    const live = new Player(handoverScene(config), config, options);
    const preview = new Player(handoverScene(config), config, options);
    try {
      // This clock origin rounds the longest deadline up relative to lead + 6000.
      const hostStart = 7 / 17;
      live.sync(hostStart);
      live.sync(hostStart + 1890);
      const accepted = live.sync(hostStart + 1908).frame;
      expect(accepted.poses.at(-1)?.lift).toBeCloseTo(
        preview.seek(1908).frame.poses.at(-1)?.lift ?? 0,
        6,
      );
      const end = config.leave === 'ramp' ? 2300 : 1900 + config.deadline;
      expect(live.sync(hostStart + end - 1).frame.poses.at(-1)?.lift).toBeGreaterThan(0);
      expect(live.sync(hostStart + end).frame.poses.at(-1)?.lift).toBe(0);
      expect(preview.seek(end).frame.poses.at(-1)?.lift).toBe(0);
      live.seek(1800);
      const replayEnd = config.deadline === 4100 ? HANDOVER_DURATION : end;
      expect(live.seek(replayEnd).frame.poses.at(-1)?.lift).toBe(0);
    } finally {
      live.close();
      preview.close();
    }
  }
});

test('a late retarget frame still cuts at the selected time', () => {
  for (const at of [1100, 2400]) {
    const config = { at, current: false };
    const options = { name: 'retarget test', duration: 4000 };
    const live = new Player(retargetScene(config), config, options);
    const preview = new Player(retargetScene(config), config, options);
    try {
      const hostStart = 5000;
      live.sync(hostStart);
      live.sync(hostStart + at - 10);
      expect(live.sync(hostStart + at + 40).frame.poses[0]?.x).toBeCloseTo(
        preview.seek(at + 40).frame.poses[0]?.x ?? 0,
        6,
      );
      expect(live.sync(hostStart + 4000).frame.poses[0]?.x).toBe(1);
      live.seek(at - 100);
      expect(live.seek(4000).frame.poses[0]?.x).toBe(1);
    } finally {
      live.close();
      preview.close();
    }
  }
});
