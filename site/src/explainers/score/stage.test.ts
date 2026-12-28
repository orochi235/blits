import { expect, it, vi } from 'vitest';
import type { Ink } from '../kit/ink';
import { Player } from '../kit/player';
import { cutEvents } from './cut';
import { K, LINES, type Pose, type SongConfig, SUBJECTS, type Syllable, voices } from './song';
import { stage } from './stage';

const c: SongConfig = { tempo: 160, lag: 0, key: 'D', mode: 'major', chords: true };
const ink = { rule: '#ccc', voice: () => '#000' } as unknown as Ink;

function drawing() {
  const texts: { text: string; x: number; y: number; width: number }[] = [];
  const balls: { x: number; y: number; radius: number }[] = [];
  const measureText = (text: string) => ({
    width: text.length * Number(paper.font.match(/([\d.]+)px/)?.[1]) * 0.6,
  });
  const paper = {
    font: '',
    measureText,
    fillText(text: string, x: number, y: number) {
      texts.push({ text, x, y, width: measureText(text).width });
    },
    arc(x: number, y: number, radius: number) {
      balls.push({ x, y, radius });
    },
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    fill: vi.fn(),
  };
  return { ctx: paper as unknown as CanvasRenderingContext2D, texts, balls };
}

it('keeps the final lead line inside a stage on a 320 px canvas', () => {
  const p = new Player({ kit: K, subjects: () => SUBJECTS, voices }, c, {
    name: 'score phone',
    duration: 30000,
  });
  try {
    const frame = p.at(15500);
    const { ctx, texts } = drawing();
    const box = { x: 12, y: 8, w: 296, h: 99.2 };
    stage(ctx, box, ink, frame, c);
    expect(texts.some(({ text }) => text === 'bas-')).toBe(true);
    expect(texts.every(({ x, width }) => x + width <= box.x + box.w)).toBe(true);
  } finally {
    p.close();
  }
});

it('reads the voice’s curved lift without crossing the lead baseline', () => {
  const p = new Player({ kit: K, subjects: () => SUBJECTS, voices }, c, {
    name: 'score hop',
    duration: 30000,
  });
  try {
    const frame = p.at(5133);
    const syllable = LINES.find(({ name }) => name === 'fa-la 1')?.syllables[0] as Syllable;
    const pose: Pose | undefined = frame.poses[frame.subjects.indexOf(syllable)];
    expect(pose?.lift).toBeGreaterThan(0.9);
    const { ctx, balls } = drawing();
    const box = { x: 12, y: 8, w: 351, h: 119 };
    stage(ctx, box, ink, frame, c);
    const chorus = balls.at(-1);
    expect(chorus && chorus.y - chorus.radius).toBeGreaterThanOrEqual(box.y + box.h * 0.34);
  } finally {
    p.close();
  }
});

it('keeps the ball on the last syllable a cut line sings', () => {
  const cut = { ...c, cut: 8650 };
  const p = new Player({ kit: K, subjects: () => SUBJECTS, voices, events: cutEvents }, cut, {
    name: 'score cut ball',
    duration: 30000,
  });
  try {
    const { ctx, texts, balls } = drawing();
    stage(ctx, { x: 12, y: 8, w: 696, h: 240 }, ink, p.at(8750), cut);
    const word = texts.find(({ text }) => text === 'Or');
    expect(balls[0]?.x).toBeCloseTo((word?.x ?? 0) + (word?.width ?? 0) / 2);
  } finally {
    p.close();
  }
});
