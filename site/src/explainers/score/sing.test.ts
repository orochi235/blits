// @vitest-environment happy-dom
import { mix } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { choir, primeOn } from './sing';
import { K, type Note, type Pose, type Syllable, voices } from './song';

const audio = vi.hoisted(() => {
  const state = { now: 0, running: true };
  const stop = vi.fn();
  const play = vi.fn(() => ({ stop }));
  const mute = vi.fn();
  const clear = vi.fn();
  const unlock = vi.fn(async () => {
    state.running = true;
  });
  return { state, stop, play, mute, clear, unlock };
});

vi.mock('@weasel-js/audio', () => ({
  createAudioEngine: () => ({
    context: {},
    bus: () => ({ inserts: { add() {}, clear: audio.clear }, setGain() {}, mute: audio.mute }),
    now: () => audio.state.now,
    state: () => (audio.state.running ? 'running' : 'suspended'),
    unlock: audio.unlock,
    playNote: audio.play,
    playNoise: audio.play,
  }),
  createDelayEffect() {},
  createReverbEffect() {},
  impulseResponse() {},
}));

const spec = voices({ tempo: 160, lag: 0, chords: true, mode: 'major', key: 'D' })[0]?.spec;
if (!spec) throw new Error('missing score voice');

function one(at = 300) {
  const m = mix<Syllable, Pose>(K);
  const event: Note = { part: 'count', midi: [72], ms: 375, beats: 1 };
  const cued = { ...spec, start: at, hits: [{ at: 0, event }] };
  const voice = m.cue(cued);
  const attachment = choir(m, 'choir', [voice], [{ name: 'count', color: 'v3', spec: cued }]);
  const sync = (ts: number) => {
    audio.state.now = ts;
    m.sync(ts);
  };
  const close = () => {
    attachment.close();
    m.close();
  };
  return { m, voice, attachment, sync, close };
}

beforeEach(() => {
  vi.clearAllMocks();
  audio.state.now = 0;
  audio.state.running = true;
});
afterEach(() => vi.unstubAllGlobals());

it('plays a forward hit first seen ten milliseconds late', () => {
  const { attachment, sync, close } = one();
  try {
    attachment.moving?.(true);
    sync(0);
    sync(310);
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio.play).toHaveBeenCalledWith(expect.objectContaining({ when: 310 }));
  } finally {
    close();
  }
});

it('stops the sounding note when the mix books the cut', () => {
  const { voice, attachment, sync, close } = one();
  try {
    attachment.moving?.(true);
    sync(0);
    sync(250);
    sync(310);
    expect(audio.play).toHaveBeenCalledTimes(1);
    voice.fade();
    sync(320);
    expect(audio.stop).toHaveBeenCalledWith(120);
  } finally {
    close();
  }
});

/** A chord held for a second from 300, on a voice faded at `fadeAt` as it is cued. */
function chord(fadeAt?: number) {
  const m = mix<Syllable, Pose>(K);
  const event: Note = { part: 'chords', midi: [48], ms: 1000, beats: 2 };
  const cued = { ...spec, start: 300, hits: [{ at: 0, event }] };
  const voice = m.cue(cued);
  if (fadeAt !== undefined) voice.fade({ at: fadeAt });
  const attachment = choir(m, 'choir', [voice], [{ name: 'chords', color: 'v4', spec: cued }]);
  attachment.moving?.(true);
  const sync = (ts: number) => {
    audio.state.now = ts;
    m.sync(ts);
  };
  sync(0);
  const close = () => {
    attachment.close();
    m.close();
  };
  return { m, voice, attachment, sync, close };
}

it('launches a note to end with a fade its voice already has, leaving the audio clock to play it', () => {
  const { sync, close } = chord(800);
  try {
    sync(250);
    expect(audio.play).toHaveBeenCalledWith(
      expect.objectContaining({
        duration: 500,
        envelope: expect.objectContaining({ release: 120 }),
      }),
    );
    for (const ts of [700, 850, 1000]) sync(ts);
    expect(audio.stop).not.toHaveBeenCalled();
  } finally {
    close();
  }
});

it('stops a held chord at a fade first seen fifty milliseconds late', () => {
  const { voice, sync, close } = chord();
  try {
    sync(310);
    sync(500);
    voice.fade();
    sync(550);
    expect(audio.stop).toHaveBeenCalledWith(120);
  } finally {
    close();
  }
});

it('fades a note over as long as its voice fades at the rate the mix plays', () => {
  const { m, voice, sync, close } = chord();
  try {
    m.rate = 0.5;
    // The start is host time, whatever the rate.
    sync(310);
    expect(audio.play).toHaveBeenCalledOnce();
    voice.fade();
    sync(400);
    expect(audio.stop).toHaveBeenCalledWith(240);
  } finally {
    close();
  }
});

it.each([
  [1, 920 - 200],
  [0.5, 1840 - 200],
])('takes up the rest of a held chord as playback resumes at rate %s', (rate, left) => {
  const { m, attachment, sync, close } = chord();
  try {
    sync(300);
    m.rate = rate;
    sync(500);
    attachment.moving?.(false);
    expect(audio.stop).toHaveBeenCalledWith(60);
    expect(audio.mute).toHaveBeenLastCalledWith(true);
    audio.play.mockClear();
    attachment.moving?.(true);
    expect(audio.play).toHaveBeenCalledOnce();
    expect(audio.play).toHaveBeenCalledWith(
      expect.objectContaining({ when: 500, duration: expect.closeTo(left) }),
    );
    sync(516);
    expect(audio.play).toHaveBeenCalledOnce();
  } finally {
    close();
  }
});

it('takes up a chord only as far as its voice plays, and not one already fading', () => {
  const { attachment, sync, close } = chord(800);
  const resume = () => {
    attachment.moving?.(false);
    audio.play.mockClear();
    attachment.moving?.(true);
  };
  try {
    sync(300);
    sync(700);
    resume();
    expect(audio.play).toHaveBeenCalledWith(
      expect.objectContaining({
        duration: expect.closeTo(100),
        envelope: expect.objectContaining({ release: 120 }),
      }),
    );
    sync(850);
    resume();
    expect(audio.play).not.toHaveBeenCalled();
  } finally {
    close();
  }
});

it('rebooks the first hit after a quiet jump and cancels pending notes on pause', () => {
  const { attachment, sync, close } = one();
  try {
    attachment.moving?.(false);
    sync(0);
    sync(250);
    expect(audio.play).not.toHaveBeenCalled();
    attachment.moving?.(true);
    sync(265);
    expect(audio.play).toHaveBeenCalledTimes(1);
    attachment.moving?.(false);
    sync(280);
    expect(audio.stop).toHaveBeenCalled();
    expect(audio.play).toHaveBeenCalledTimes(1);
  } finally {
    close();
  }
});

it('mutes the audio bus after its inserts when sound is turned off', () => {
  const { attachment, close } = one();
  attachment.moving?.(true);
  expect(audio.mute).toHaveBeenLastCalledWith(false);
  close();
  expect(audio.mute).toHaveBeenLastCalledWith(true);
  expect(audio.clear).toHaveBeenCalledOnce();
});

it('unlocks saved sound from a keyboard gesture outside the checkbox', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'on' });
  audio.state.running = false;
  primeOn('Sound');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
  expect(audio.unlock).toHaveBeenCalledOnce();
});

it('does not replay the hit on the frame where playback paused', () => {
  const { attachment, sync, close } = one();
  try {
    attachment.moving?.(true);
    sync(0);
    sync(300);
    expect(audio.play).toHaveBeenCalledOnce();
    attachment.moving?.(false);
    attachment.moving?.(true);
    sync(315);
    expect(audio.play).toHaveBeenCalledOnce();
  } finally {
    close();
  }
});
