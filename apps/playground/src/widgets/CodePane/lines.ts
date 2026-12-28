import { asShown } from '../textarea';

/** How many lines a textarea shows `text` on. */
export const lineCount = (text: string): number => asShown(text).split('\n').length;

/**
 * The row a textarea shows line `line` of `text` on, both from 1, with the line counted as JavaScript
 * counts it: U+2028 and U+2029 end one too, and a textarea draws on past them. The last line's row
 * where `text` has fewer.
 */
export function rowOf(text: string, line: number): number {
  const breaks = /\r\n?|[\n\u2028\u2029]/g;
  let start = 0;
  for (let n = 1; n < line && breaks.test(text); n++) start = breaks.lastIndex;
  return lineCount(text.slice(0, start));
}
