import type { Composition } from './composition';
import { load } from './load';

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** A file name for the composition, from its title's letters and digits in any script. */
export function fileName(c: Composition): string {
  const stem = c.title
    .toLowerCase()
    .normalize('NFC');
  const suffix = '.blits.json';
  const encoder = new TextEncoder();
  let name = '';
  let bytes = suffix.length;
  let separator = false;
  for (const { segment } of graphemes.segment(stem)) {
    if (!/^[\p{L}\p{M}\p{N}\u200c\u200d]+$/u.test(segment) || !/[\p{L}\p{M}\p{N}]/u.test(segment)) {
      separator = name.length > 0;
      continue;
    }
    bytes += encoder.encode(segment).length + Number(separator);
    if (bytes > 255) break;
    if (separator) name += '-';
    name += segment;
    separator = false;
  }
  name = name.replace(/-$/, '') || 'composition';
  if (/^(?:con|prn|aux|nul|(?:com|lpt)[1-9¹²³])$/.test(name)) name = `${name}-composition`;
  return `${name}${suffix}`;
}

export function toFile(c: Composition): string {
  return `${JSON.stringify(c, null, 2)}\n`;
}

/** The composition a file's text holds, or null where it holds none `load` accepts. */
export function fromFile(text: string, refuse?: (why: string) => void): Composition | null {
  try {
    return load(JSON.parse(text), refuse);
  } catch {
    return null;
  }
}
