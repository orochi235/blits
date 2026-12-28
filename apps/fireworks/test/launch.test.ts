import { describe, expect, it } from 'vitest';
import { createLauncher } from '../src/launch.js';
import {
  AUTO,
  createShow,
  cue,
  HISTORY_MS,
  keepLaunching,
  type Shell,
  shell,
} from '../src/show.js';

/** A launcher on a fresh show, with drivers and a pool of `pool` whistles that log what they're told. */
function setup(pool = 1) {
  const m = createShow();
  const log: string[] = [];
  let free = pool;
  const launcher = createLauncher<string>(m, {
    sparks: {
      attach: () => log.push('sparks on'),
      detach: () => log.push('sparks off'),
    },
    sound: {
      attach: (_s: Shell, w: string) => log.push(`whistle on ${w}`),
      detach: () => log.push('whistle off'),
    },
    whistles: {
      borrow: () => (free > 0 ? `w${free--}` : undefined),
      giveBack: () => {
        free++;
      },
    },
  });
  let host = 0;
  m.sync(host);
  const until = (t: number) => {
    while (m.now < t) {
      host += 50;
      m.sync(host);
      launcher.tend();
    }
  };
  return { m, log, launcher, until, free: () => free };
}

describe('launching a shell', () => {
  it('keeps a finished shell attached, so a seek back into it plays its sparks and whistle', async () => {
    const { m, log, launcher, until, free } = setup();
    const h = launcher.launch(shell(0, 5));
    until(3000);
    await h.done;
    expect(h.state).toBe('done');
    expect(log).not.toContain('sparks off');
    expect(free()).toBe(1);

    log.length = 0;
    m.seek(500);
    until(550);
    expect(h.state).not.toBe('done');
    expect(log).toContain('whistle on w1');
    expect(log).not.toContain('sparks off');
  });

  it('lets a shell go at the first launch after history can no longer reach its end', () => {
    const { log, launcher, until, free } = setup();
    launcher.launch(shell(0, 5));
    until(2000 + HISTORY_MS + 200);
    expect(log).not.toContain('sparks off');
    launcher.launch(shell(0, 5));
    expect(log).toContain('sparks off');
    expect(free()).toBe(0);
  });

  it('gives its whistle back as the rise ends, for the next shell while it blooms', () => {
    const { log, launcher, until } = setup();
    launcher.launch(shell(0, 5));
    until(1200);
    log.length = 0;
    launcher.launch(shell(0, 5));
    expect(log).toContain('whistle on w1');
  });
});

/** How long after `keepLaunching` its first shell goes up, on frames 50 ms apart. */
function firstBeat(): number {
  const { m, log, until } = setup();
  keepLaunching(m);
  while (!log.includes('sparks on')) until(m.now + 50);
  return m.now;
}

describe('launching a shell on a beat', () => {
  it('gives it the whistle of a shell whose rise ends on the same frame', () => {
    const wait = firstBeat();
    const { m, log, launcher, until } = setup();
    launcher.launch(shell(0, 5));
    until(1100 - wait);
    keepLaunching(m);
    until(1050);
    log.length = 0;
    until(1100);
    expect(log).toEqual(['whistle off', 'sparks on', 'whistle on w1']);
  });

  it.each(['a beat', 'a click'])(
    'keeps a shell history reaches again after a seek back, when %s launches another',
    (by) => {
      const wait = firstBeat();
      const { m, log, launcher, until } = setup();
      launcher.launch(shell(0, 5));
      const paced = 1000 + HISTORY_MS;
      until(paced);
      keepLaunching(m);
      until(2000 + HISTORY_MS + 50);
      m.seek(paced + wait - 50);
      log.length = 0;
      // A cue of the test's own cuts off the tape ahead, so the beat launches a new shell.
      if (by === 'a beat') cue(m, shell(0, 5));
      else launcher.launch(shell(0, 5));
      until(paced + wait);
      expect(log).toContain('sparks on');
      expect(log).not.toContain('sparks off');
    },
  );
});

/** A show keeping launching, with a launcher counting the shells it sends up. */
function keeping() {
  const m = createShow();
  const shells: Shell[] = [];
  const launcher = createLauncher<string>(m, {
    sparks: { attach: (s) => shells.push(s), detach: () => {} },
    sound: { attach: () => {}, detach: () => {} },
    whistles: { borrow: () => undefined, giveBack: () => {} },
  });
  let host = 0;
  m.sync(host);
  keepLaunching(m);
  const run = (ms: number, frame = 16) => {
    for (const end = host + ms; host < end; ) {
      host += frame;
      m.sync(host);
      launcher.tend();
    }
  };
  return { m, shells, launcher, run };
}

describe('keeping launching', () => {
  it('launches on the mix clock, sparser at a slower rate', () => {
    const { m, shells, run } = keeping();
    run(6400);
    expect(shells.length).toBeGreaterThanOrEqual(6);
    expect(shells.length).toBeLessThanOrEqual(10);
    m.rate = 0.1;
    const before = shells.length;
    run(6400);
    expect(shells.length - before).toBeLessThanOrEqual(2);
  });

  it('launches for every beat when frames are nearly a pass apart', () => {
    const { m, shells, run } = keeping();
    run(20 * 790, 790);
    expect(shells.length).toBeGreaterThanOrEqual(Math.floor(m.now / 800) - 1);
  });

  it('launches no second shell for a beat a seek back plays again', () => {
    const { m, shells, run } = keeping();
    run(5000);
    const before = shells.length;
    m.seek(1000);
    run(4000);
    expect(shells.length).toBe(before);
  });

  it('keeps launching after a seek back and a launch of its own', () => {
    const { m, shells, launcher, run } = keeping();
    run(5000);
    m.seek(1000);
    launcher.launch(shell(0, 5));
    const before = shells.length;
    run(2400);
    expect(shells.length - before).toBeGreaterThanOrEqual(2);
  });
});

it('launches the replacement beat before a discarded flight’s late timestamp', () => {
  const { m, shells, launcher, run } = keeping();
  run(790, 790);
  expect(shells).toHaveLength(1);
  m.seek(0);
  launcher.launch(shell(0, 5));
  const before = shells.length;
  run(250, 10);
  expect(m.now).toBeLessThan(790);
  expect(shells).toHaveLength(before + 1);
});

describe('a beat played again before the mix time its shell went up at', () => {
  /** Its first beat launched late, on a frame at 790 ms, and is played again on frames of 10 ms. */
  function owed() {
    const show = keeping();
    show.run(790, 790);
    expect(show.shells).toHaveLength(1);
    show.m.seek(0);
    show.run(700, 10);
    expect(show.shells).toHaveLength(1);
    return show;
  }

  it('launches nothing more after a seek past the bloom, with launching turned off since', () => {
    const { m, shells, run } = keeping();
    run(790, 790);
    for (const h of m.voices(AUTO)) h.fade({ over: 1 });
    run(3000, 10);
    expect(shells).toHaveLength(1);
    m.seek(0);
    run(700, 10);
    m.seek(3500);
    run(100, 10);
    expect(shells).toHaveLength(1);
  });

  it('launches nothing more for it when one frame plays its whole flight', () => {
    const { m, shells, run } = keeping();
    run(790, 790);
    for (const h of m.voices(AUTO)) h.fade({ over: 1 });
    run(10, 10);
    m.seek(0);
    run(700, 10);
    run(3000, 3000);
    expect(shells).toHaveLength(1);
  });

  it('launches one shell when another call cuts its launch off before a long frame', () => {
    const { m, shells, run } = owed();
    for (const h of m.voices(AUTO)) h.fade({ over: 1 });
    run(3000, 3000);
    expect(shells).toHaveLength(2);
  });

  it('launches it again where a seek back lands after the beat and a call cuts its launch off', () => {
    const { m, shells, run } = owed();
    run(100, 10);
    expect(shells).toHaveLength(1);
    m.seek(700);
    for (const h of m.voices(AUTO)) h.fade({ over: 1 });
    run(20, 10);
    expect(shells).toHaveLength(2);
  });

  it('launches nothing more after a seek back to the moment it went up', () => {
    const { m, shells, run } = keeping();
    run(790, 790);
    for (const h of m.voices(AUTO)) h.fade({ over: 1 });
    run(3000, 10);
    m.seek(790);
    run(3000, 3000);
    expect(shells).toHaveLength(1);
  });

  it('is forgotten by a seek back to before it', () => {
    const { m, shells, run } = owed();
    m.seek(10);
    for (const h of m.voices(AUTO)) h.fade({ over: 1 });
    run(1000, 10);
    expect(shells).toHaveLength(1);
  });
});
