import type { Composition } from './composition';
import { load } from './load';

/** A file name for the composition, from its title's letters and digits in any script. */
export function fileName(c: Composition): string {
  const stem = c.title
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
  const suffix = '.blits.json';
  const encoder = new TextEncoder();
  let name = '';
  let bytes = suffix.length;
  for (const char of stem) {
    bytes += encoder.encode(char).length;
    if (bytes > 255) break;
    name += char;
  }
  name = name.replace(/-$/, '') || 'composition';
  if (/^(?:con|prn|aux|nul|(?:com|lpt)[1-9¹²³])$/.test(name)) name = `${name}-composition`;
  return `${name}${suffix}`;
}

export function toFile(c: Composition): string {
  return `${JSON.stringify(c, null, 2)}\n`;
}

/** The composition a file's text holds, or null where it holds none `load` accepts. */
export function fromFile(text: string): Composition | null {
  try {
    return load(JSON.parse(text));
  } catch {
    return null;
  }
}
