import type { VoiceSpec } from '@msb235/blits';
import type { Ink } from '../kit/ink';
import type { Frame } from '../kit/scene';
import {
  chordName,
  LINES,
  type Line,
  type Part,
  type Pose,
  type SongConfig,
  type Syllable,
} from './song';

const typeAt = (size: number) => `600 ${size}px Archivo, "Helvetica Neue", Arial, sans-serif`;
const ROWS: { part: Part; color: string; at: number }[] = [
  { part: 'lead', color: 'v1', at: 0.34 },
  { part: 'chorus', color: 'v2', at: 0.66 },
  { part: 'chords', color: 'v4', at: 0.9 },
];

/** Where each syllable of a line is set: its left edge and width, a hyphen joining it to the next. */
function layout(ctx: CanvasRenderingContext2D, l: Line, x0: number, text: (s: Syllable) => string) {
  const space = ctx.measureText(' ').width * (l.part === 'chords' ? 3 : 1);
  let x = x0;
  return l.syllables.map((s) => {
    const w = ctx.measureText(text(s)).width;
    const at = { s, x, w };
    x += w + (s.text.endsWith('-') ? 2 : space);
    return at;
  });
}

/**
 * The part's line to show: the one sounding, else the next one waiting, else the last one done. The
 * handle's state says which; the voices keep the time. `sung` is what its voice sings of it, which a
 * cut leaves short.
 */
function lineOf(
  part: Part,
  frame: Frame<Syllable, Pose>,
): { line: Line; sung: VoiceSpec<Syllable, Pose>['subjects'] } | null {
  const mine = frame.voices.flatMap((v, i) => {
    const line = LINES.find((o) => o.name === v.name);
    return line?.part === part
      ? [{ line, sung: v.spec.subjects, state: frame.handles[i]?.state }]
      : [];
  });
  const now = mine.find((m) => m.state === 'live' || m.state === 'fading' || m.state === 'frozen');
  const next = mine.find((m) => m.state === 'pending');
  const done = mine.filter((m) => m.state === 'done').at(-1);
  return now ?? next ?? done ?? null;
}

/** The stage: each part's line, lit as it is sung, with a ball bouncing over the sung ones. */
export function stage(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; w: number; h: number },
  ink: Ink,
  frame: Frame<Syllable, Pose>,
  c: SongConfig,
): void {
  ctx.strokeStyle = ink.rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w, box.h);
  const pose = new Map(frame.subjects.map((s, i) => [s, frame.poses[i]]));
  ctx.textBaseline = 'alphabetic';

  type Ball = { from: number; to: number; p: number; lift: number; lit: number };
  let ceiling = box.y + 2;
  for (const { part, color: slot, at } of ROWS) {
    const y = box.y + box.h * at;
    const color = ink.voice(slot);
    const room = Math.max(0, y - ceiling);
    ceiling = y + 4;
    ctx.font = '600 12px Archivo, "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(part, box.x + 14, y);
    const found = lineOf(part, frame);
    if (!found) continue;
    const { line: shown, sung } = found;
    ctx.font = typeAt(22);
    const text = (s: Syllable) => (part === 'chords' ? chordName(s.step, c) : s.text);
    const left = box.x + 84;
    const natural = layout(ctx, shown, 0, text);
    const last = natural.at(-1);
    const width = (last?.x ?? 0) + (last?.w ?? 0);
    const scale = width > 0 ? Math.min(1, Math.max(0, box.w - 96) / width) : 1;
    if (scale === 0) continue;
    ctx.font = typeAt(22 * scale);
    const set = natural.map(({ s, x, w }) => ({ s, x: left + x * scale, w: w * scale }));
    let ball: Ball | null = null;
    set.forEach(({ s, x, w }, i) => {
      const lit = pose.get(s)?.lit ?? 0;
      ctx.globalAlpha = 1;
      ctx.fillStyle = ink.soft;
      ctx.fillText(text(s), x, y);
      if (lit <= 0.001) return;
      ctx.globalAlpha = Math.min(1, lit);
      ctx.fillStyle = color;
      ctx.fillText(text(s), x, y);
      // The last syllable lit is the one the ball is leaving, and it stays on the last one sung.
      const after = set[i + 1];
      const next = after && Array.isArray(sung) && sung.includes(after.s) ? after : undefined;
      const hop = (pose.get(s)?.hop ?? 0) / lit;
      ball = {
        from: x + w / 2,
        to: next ? next.x + next.w / 2 : x + w / 2,
        p: hop,
        lift: (pose.get(s)?.lift ?? 0) / lit,
        lit,
      };
    });
    ctx.globalAlpha = 1;
    if (ball && part !== 'chords') {
      const { from, to, p, lift, lit } = ball as Ball;
      const radius = Math.min(7, room / 5);
      const rest = Math.min(30, 22 * scale + radius + 2, (room - radius) * 0.72);
      const rise = Math.min(22, room - radius - rest) * lift;
      const x = Math.min(box.x + box.w - radius, Math.max(box.x + radius, from + (to - from) * p));
      ctx.globalAlpha = Math.min(1, lit);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y - rest - rise, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}
