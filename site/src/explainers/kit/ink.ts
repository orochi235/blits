import type { CSSProperties } from 'react';

/**
 * A voice's color as CSS, `v1`..`v5` naming the voice slots and anything else used as given, set
 * as custom property `prop` for a stylesheet to read; none for an empty color.
 */
export function tint(prop: `--${string}`, color: string): CSSProperties | undefined {
  if (color === '') return undefined;
  const slot = /^v([1-5])$/.exec(color);
  return { [prop]: slot ? `var(--voice-${slot[1]})` : color } as CSSProperties;
}

/** The site's colors, read from its CSS tokens so a canvas follows light and dark with the page. */
export interface Ink {
  paper: string;
  ink: string;
  soft: string;
  rule: string;
  /** The color a lamp lights for a folded value rather than one voice's. */
  light: string;
  /** A voice's color: `v1`..`v5` name the voice slots, anything else is used as given. */
  voice(color: string): string;
}

export function readInk(el: Element): Ink {
  const css = getComputedStyle(el);
  const get = (name: string) => css.getPropertyValue(name).trim();
  const slots: Record<string, string> = {
    v1: get('--voice-1'),
    v2: get('--voice-2'),
    v3: get('--voice-3'),
    v4: get('--voice-4'),
    v5: get('--voice-5'),
  };
  return {
    paper: get('--paper'),
    ink: get('--ink'),
    soft: get('--ink-soft'),
    rule: get('--rule'),
    light: get('--light'),
    voice: (color) => (Object.hasOwn(slots, color) ? (slots[color] as string) : color),
  };
}
