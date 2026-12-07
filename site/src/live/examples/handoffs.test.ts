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
    channel: 'color',
  },
  { name: 'retheme', show: retheme, choices: ['Teal', 'Coral', 'Plum'], channel: 'brand' },
])('preserves coverage after rapid choices in $name', ({ name, show, choices, channel }) => {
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
    const pose = e.mix.probe(s) as Record<string, number[]>;
    expect(pose[channel]?.[3]).toBeCloseTo(1, 6);
  } finally {
    stop();
    undo();
  }
});
