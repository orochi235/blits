import bidiFactory from 'bidi-js';
import type { StageSpec } from './composition';

export interface Subject {
  index: number;
  row: number;
  col: number;
  x: number;
  y: number;
  char: string;
  /** Set on a letter read right to left, whose bracket or arrow is drawn mirrored. */
  rtl?: true;
}

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** The letters of `text` as a reader sees them, each with its combining marks: one per cell. */
export function lettersIn(text: string, limit = Infinity): string[] {
  const out: string[] = [];
  if (limit <= 0) return out;
  for (const { segment } of graphemes.segment(text)) {
    out.push(segment);
    if (out.length === limit) break;
  }
  return out;
}

const bidi = bidiFactory();

/**
 * Each letter's column on screen, and whether it reads right to left: the order a browser draws
 * `chars` in, by the Unicode bidirectional algorithm, the first strong letter setting the direction.
 */
function columnsOf(chars: readonly string[]): { col: number; rtl: boolean }[] {
  const text = chars.join('');
  const levels = bidi.getEmbeddingLevels(text);
  const across = new Uint32Array(text.length);
  bidi.getReorderedIndices(text, levels).forEach((from, to) => {
    across[from] = to;
  });
  let at = 0;
  const starts = chars.map((char) => {
    const start = at;
    at += char.length;
    return start;
  });
  const out = starts.map((start) => ({ col: 0, rtl: ((levels.levels[start] ?? 0) & 1) === 1 }));
  starts
    .map((start, i) => ({ i, to: across[start] as number }))
    .sort((a, b) => a.to - b.to)
    .forEach(({ i }, col) => {
      (out[i] as { col: number }).col = col;
    });
  return out;
}

const unit = (i: number, n: number) => (n > 1 ? i / (n - 1) : 0);

export function subjectsOf(stage: StageSpec): Subject[] {
  if (stage.kind === 'letters') {
    const chars = lettersIn(stage.text);
    return columnsOf(chars).map(({ col, rtl }, i) => ({
      index: i,
      row: 0,
      col,
      x: unit(col, chars.length),
      y: 0,
      char: chars[i] as string,
      ...(rtl ? { rtl } : {}),
    }));
  }
  const out: Subject[] = [];
  for (let row = 0; row < stage.rows; row++)
    for (let col = 0; col < stage.cols; col++)
      out.push({
        index: out.length,
        row,
        col,
        x: unit(col, stage.cols),
        y: unit(row, stage.rows),
        char: '',
      });
  return out;
}
