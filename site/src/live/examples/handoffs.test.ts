// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import crossfade from './crossfade';
import retheme from './retheme';

it.each([
  {
    name: 'crossfade',
    show: crossfade,
    choices: ['Switch to pulse', 'Switch to wave'],
    tag: undefined,
  },
  { name: 'retheme', show: retheme, choices: ['Teal', 'Coral', 'Plum'], tag: 'brand' },
])('preserves coverage after rapid choices in $name', ({ name, show, choices, tag }) => {
  const undo = fakeClock();
  const root = document.body.appendChild(document.createElement('section'));
  const stop = show(root);
  const button = (text: string) =>
    [...root.querySelectorAll('button')].find((b) => b.textContent === text);
  try {
    const e = watched()
      .entries()
      .find((entry) => entry.name === name);
    if (!e) throw new Error('missing mix');
    vi.advanceTimersByTime(32);
    for (const [i, text] of choices.entries()) {
      button(text)?.click();
      vi.advanceTimersByTime(i === 0 && name === 'retheme' ? 960 : 320);
    }
    const s = e.subjects()[0];
    e.mix.probe(s);
    const voices = tag === undefined ? e.mix.voices() : e.mix.voices(tag);
    expect(voices.reduce((n, voice) => n + voice.weightOf(s), 0)).toBeCloseTo(1, 6);
  } finally {
    stop();
    root.remove();
    undo();
  }
});
