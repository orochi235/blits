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
  const voice = m.cue({ ...spec, start: at, hits: [{ at: 0, event }] });
  const attachment = choir(m, 'choir');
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
