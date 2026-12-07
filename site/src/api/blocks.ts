import type { Part } from './typedoc';

/** The contents of a fenced code block, with the entire opening info string removed. */
export function fencedCode(parts: Part[]): string | undefined {
  const part = parts[0];
  if (parts.length !== 1 || part?.kind !== 'code') return undefined;
  return /^```[^\r\n]*\r?\n([\s\S]*?)\r?\n?```[ \t]*$/.exec(part.text)?.[1];
}

/** An unordered list at the start of a paragraph, with code and links kept in each item. */
export function listItems(parts: Part[]): Part[][] | undefined {
  const marker = /^[ \t]*[-*+]\s+/;
  const first = parts[0];
  if (first?.kind !== 'text' || !marker.test(first.text)) return undefined;
  const items: Part[][] = [[]];
  for (const [i, part] of parts.entries()) {
    if (part.kind !== 'text') {
      items.at(-1)?.push(part);
      continue;
    }
    const text = i === 0 ? part.text.replace(marker, '') : part.text;
    for (const [j, section] of text.split(/\r?\n[ \t]*[-*+]\s+/).entries()) {
      if (j > 0) items.push([]);
      if (section) items.at(-1)?.push({ kind: 'text', text: section });
    }
  }
  return items;
}
