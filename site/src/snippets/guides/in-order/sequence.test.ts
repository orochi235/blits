// @vitest-environment happy-dom
import { patch, watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { fakeClock } from '../../../live/test-clock';

interface Pose {
  reveal: number;
  glow: number;
}

/** Imports the listing over a heading and lines that fill the span's 2 s, with `fetch` answering by `reply`. */
async function play(reply: () => Promise<Response>) {
  vi.resetModules();
  const undo = fakeClock();
  const heading = document.createElement('h1');
  const typeIn = patch<HTMLElement, Pose>(1200, (phase) => ({ reveal: phase }), {
    writes: ['reveal'],
  });
  const glow = patch<HTMLElement, Pose>(300, (phase) => ({ glow: phase }), { writes: ['glow'] });
  const listed = {
    typeIn,
    underline: glow,
    shine: glow,
    heading,
    lines: Array.from({ length: 4 }, () => document.createElement('p')),
    badge: document.createElement('b'),
    draw: vi.fn(),
    fetch: reply,
  };
  for (const [name, value] of Object.entries(listed)) vi.stubGlobal(name, value);
  const finished = vi.fn();
  const module = import('./sequence').then(finished);
  await vi.waitFor(
    () => {
      if (
        !watched()
          .entries()
          .some((entry) => entry.name === 'heading')
      )
        throw new Error('not yet');
    },
    { timeout: 20_000 },
  );
  const mix = watched()
    .entries()
    .find((entry) => entry.name === 'heading')?.mix;
  if (!mix) throw new Error('missing heading mix');
  const finish = () => {
    mix.close();
    vi.unstubAllGlobals();
    undo();
  };
  return { mix, heading, module, finished, finish };
}

it.each([
  ['rejects', () => Promise.reject(new Error('offline'))],
  ['is a 404', () => Promise.resolve(new Response(null, { status: 404 }))],
])('plays the heading and lines out when the request %s, then sleeps', async (_, reply) => {
  const { mix, module, finished, finish } = await play(reply);
  try {
    await vi.advanceTimersByTimeAsync(5000);
    await module;
    expect(finished).toHaveBeenCalled();
    expect(mix.inert).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    finish();
  }
});

it('takes the heading’s marker off on a rewind and puts it back as the title is typed again', async () => {
  const { mix, heading, finish } = await play(async () => new Response('{}'));
  const shown = () => heading.hasAttribute('data-shown');
  try {
    await vi.advanceTimersByTimeAsync(300);
    const early = mix.now;
    expect(shown()).toBe(false);
    await vi.advanceTimersByTimeAsync(1500);
    expect(shown()).toBe(true);
    mix.seek(early);
    expect(shown()).toBe(false);
    await vi.advanceTimersByTimeAsync(1500);
    expect(shown()).toBe(true);
  } finally {
    finish();
  }
});
