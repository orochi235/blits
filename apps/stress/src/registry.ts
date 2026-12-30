import type { Entry } from '@stress/scenario';
import { cues, MAX_CUES_SIZE } from '@stress/scenarios/cues/scenario';
import { deck, MAX_DECK_SIZE } from '@stress/scenarios/deck/scenario';
import { feed, MAX_FEED_SIZE } from '@stress/scenarios/feed/scenario';
import { heatmap, MAX_HEATMAP_SIZE } from '@stress/scenarios/heatmap/scenario';
import { idle } from '@stress/scenarios/idle';
import { kiosk } from '@stress/scenarios/kiosk/scenario';
import { MAX_RIG_SIZE, rig } from '@stress/scenarios/rig/scenario';
import { MAX_TIMELINE_SIZE, timeline } from '@stress/scenarios/timeline/scenario';

/** Frames a run of `entry` at `size` plays when it isn't told how many. */
export function defaultFrames(entry: Entry, size: number): number {
  return entry.framesFor?.(size) ?? entry.frames;
}

/** The reason a workload size is refused, or null if it can be made. */
export function sizeFault(entry: Entry, size: number): string | null {
  if (!(Number.isFinite(size) && size > 0)) return 'size must be a finite positive number';
  if (entry.fixedSize && size !== entry.size) return `size must be ${entry.size}`;
  if (entry.maxSize !== undefined && size > entry.maxSize)
    return `size must be at most ${entry.maxSize}`;
  return null;
}

/** A count of frames a run can step through one at a time. */
export const playable = (frames: number) => Number.isSafeInteger(frames) && frames > 0;

// No prototype, so a name like `constructor` finds no scenario.
export const scenarios: Record<string, Entry> = Object.assign(
  Object.create(null) as Record<string, Entry>,
  {
    idle: {
      make: idle,
      fixedSize: true,
      size: 1,
      frames: 600,
      blurb: 'One subject and one looping voice; the runner’s own smoke test.',
    },
    heatmap: {
      make: heatmap,
      size: 5,
      maxSize: MAX_HEATMAP_SIZE,
      frames: 3600,
      blurb: 'Thousands of cells, each spring retargeted dozens of times a second.',
    },
    feed: {
      make: feed,
      size: 1,
      maxSize: MAX_FEED_SIZE,
      frames: 3600,
      blurb:
        'A live feed: 100 items a second arrive and leave while the list is re-sorted and filtered.',
    },
    timeline: {
      make: timeline,
      maxSize: MAX_TIMELINE_SIZE,
      size: 1,
      frames: 2400,
      blurb:
        'A video timeline: 300 clips in nested spans, scrubbed, jumped and shuttled from −2× to 4× under history.',
    },
    cues: {
      make: cues,
      maxSize: MAX_CUES_SIZE,
      size: 1,
      frames: 7200,
      blurb:
        'A lighting desk: 500 cues over 48 fixtures, with follows, GO pressed mid-fade, BACK, and manual faders, checked against a plain model of the cue sheet.',
    },
    kiosk: {
      make: kiosk,
      size: 72,
      frames: 15_552_000,
      window: 3600,
      framesFor: (size) => Math.max(1, Math.round(size * 216_000)),
      blurb:
        'A signage wall left on for days: 2,000 subjects under looping patterns, crossfaded and burst, with the clock slept through hourly, checked for drift, growth, and return to rest.',
    },
    rig: {
      make: rig,
      maxSize: MAX_RIG_SIZE,
      size: 5,
      frames: 3600,
      blurb:
        'A crowd of 50 characters, 1,000 bones, crossfading idle, walk and run clips on quaternions while an IK hold takes one arm, checked against the blend role.mdx documents.',
    },
    deck: {
      make: deck,
      size: 1,
      maxSize: MAX_DECK_SIZE,
      frames: 3600,
      blurb:
        'A slide deck: 40 slides of builds, stepped with next, back, jump, and next pressed mid-build.',
    },
  } satisfies Record<string, Entry>,
);
