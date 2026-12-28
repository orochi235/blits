// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import run from './scrubbing';

it('keeps the left edge seekable after a delayed mount and a rewind', () => {
  const undo = fakeClock();
  vi.advanceTimersByTime(1500);
  const root = document.body.appendChild(document.createElement('div'));
  const stop = run(root);
  try {
    vi.advanceTimersByTime(500);
    const slider = root.querySelector('input');
    const mix = watched()
      .entries()
      .find((entry) => entry.name === 'scrubbing')?.mix;
    if (!slider || !mix) throw new Error('scrubbing guide did not start');
    expect(Number(slider.min)).toBe(mix.horizon);
    expect(Number(slider.min)).toBeGreaterThan(0);
    vi.advanceTimersByTime(11_000);
    slider.value = slider.min;
    slider.dispatchEvent(new Event('input'));
    slider.dispatchEvent(new Event('change'));
    vi.advanceTimersByTime(40);
    expect(Number(slider.min)).toBe(mix.horizon);
    expect(Number(slider.min)).toBeLessThanOrEqual(mix.now);
  } finally {
    stop();
    root.remove();
    undo();
  }
});

function guide() {
  const undo = fakeClock();
  vi.advanceTimersByTime(1500);
  const root = document.body.appendChild(document.createElement('div'));
  const stop = run(root);
  const slider = root.querySelector('input');
  const dot = root.querySelector<HTMLButtonElement>('.scrub-dot');
  const mix = watched()
    .entries()
    .find((entry) => entry.name === 'scrubbing')?.mix;
  if (!slider || !dot || !mix) throw new Error('scrubbing guide did not start');
  const seek = (value: string) => {
    slider.value = value;
    slider.dispatchEvent(new Event('input'));
  };
  const finish = () => {
    stop();
    root.remove();
    undo();
  };
  return { root, stop, slider, dot, mix, seek, finish };
}

it('plays a hop clicked before the first animation frame after mounting late', () => {
  const { dot, finish } = guide();
  try {
    dot.click();
    vi.advanceTimersByTime(220);
    expect(parseFloat(dot.style.transform.slice('translateY('.length))).toBeLessThan(-28);
  } finally {
    finish();
  }
});

it('cleans up a reused root', () => {
  const { root, stop, finish } = guide();
  try {
    stop();
    expect(root.childElementCount).toBe(0);
    const again = run(root);
    try {
      expect(root.querySelectorAll('.scrub-dot')).toHaveLength(7);
    } finally {
      again();
    }
  } finally {
    finish();
  }
});

it('holds the keyboard range through separate input and change events until blur', () => {
  const { slider, mix, seek, finish } = guide();
  try {
    vi.advanceTimersByTime(1000);
    const latest = slider.max;
    const older = String(Number(latest) - 500);
    slider.focus();
    seek(older);
    slider.dispatchEvent(new Event('change'));
    vi.advanceTimersByTime(64);
    expect(slider.value).toBe(older);
    expect(slider.max).toBe(latest);
    seek(latest);
    expect(mix.now).toBe(Number(latest));
    slider.blur();
    vi.advanceTimersByTime(64);
    expect(mix.now).toBeGreaterThan(Number(latest));
  } finally {
    finish();
  }
});

it('holds the live edge from an End press that fires no input until blur', () => {
  const { slider, mix, finish } = guide();
  try {
    vi.advanceTimersByTime(1000);
    const latest = mix.now;
    slider.focus();
    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    vi.advanceTimersByTime(500);
    expect(mix.now).toBe(latest);
    slider.blur();
    vi.advanceTimersByTime(64);
    expect(mix.now).toBeGreaterThan(latest);
  } finally {
    finish();
  }
});

it('draws immediately after a seek while the stage is paused', () => {
  const { root, slider, dot, seek, finish } = guide();
  try {
    vi.advanceTimersByTime(500);
    setHeld(root, true);
    const previous = dot.style.transform;
    seek(slider.min);
    expect(dot.style.transform).not.toBe(previous);
  } finally {
    finish();
  }
});

it.each(['pointerup', 'blur'] as const)('resumes when a drag ends with %s', (event) => {
  const { slider, mix, seek, finish } = guide();
  try {
    vi.advanceTimersByTime(1000);
    const latest = slider.max;
    slider.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 1, button: 0, isPrimary: true }),
    );
    seek(slider.min);
    seek(latest);
    if (event === 'blur') {
      window.dispatchEvent(new Event('blur'));
      window.dispatchEvent(new Event('focus'));
    } else {
      window.dispatchEvent(new PointerEvent(event, { pointerId: 1 }));
    }
    vi.advanceTimersByTime(64);
    expect(mix.now).toBeGreaterThan(Number(latest));
  } finally {
    finish();
  }
});

it('holds the live edge from pointerdown without waiting for input', () => {
  const { slider, mix, finish } = guide();
  try {
    vi.advanceTimersByTime(1000);
    const latest = mix.now;
    slider.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 1, button: 0, isPrimary: true }),
    );
    vi.advanceTimersByTime(800);
    expect(mix.now).toBe(latest);
    expect(Number(slider.max)).toBe(latest);
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
    vi.advanceTimersByTime(64);
    expect(mix.now).toBeGreaterThan(latest);
  } finally {
    finish();
  }
});

it('repaints paused dots, ghosts, and controls after an external seek', () => {
  const { root, slider, dot, mix, finish } = guide();
  try {
    vi.advanceTimersByTime(500);
    setHeld(root, true);
    const previous = dot.style.transform;
    const ghost = root.querySelector<HTMLElement>('.scrub-ghost');
    const before = ghost?.style.transform;
    const sought = mix.now - 300;
    mix.seek(sought);
    vi.advanceTimersByTime(64);
    expect(mix.now).toBe(sought);
    expect(Number(slider.value)).toBe(sought);
    expect(dot.style.transform).not.toBe(previous);
    expect(ghost?.style.transform).not.toBe(before);
    expect(root.querySelector('.scrub-time')?.textContent).toBe('0.30 s back');
  } finally {
    finish();
  }
});

it('turns the slider off while a debugger holds the mix', () => {
  const { slider, mix, finish } = guide();
  try {
    vi.advanceTimersByTime(500);
    expect(slider.disabled).toBe(false);
    const hold = watched()
      .entries()
      .find((entry) => Object.is(entry.mix, mix))
      ?.hold();
    vi.advanceTimersByTime(32);
    expect(slider.disabled).toBe(true);
    hold?.free();
    vi.advanceTimersByTime(32);
    expect(slider.disabled).toBe(false);
  } finally {
    finish();
  }
});

it.each([true, false])('reaches a hop again after a drag back is let go, paused %s', (paused) => {
  const { root, slider, dot, mix, seek, finish } = guide();
  const drag = (to: number) => {
    slider.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 1, button: 0, isPrimary: true }),
    );
    seek(String(to));
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
  };
  try {
    vi.advanceTimersByTime(1000);
    const hopped = mix.now;
    dot.click();
    vi.advanceTimersByTime(300);
    const mid = mix.now;
    const top = dot.style.transform;
    vi.advanceTimersByTime(1000);
    const latest = mix.now;
    if (paused) setHeld(root, true);
    drag(hopped - 500);
    vi.advanceTimersByTime(64);
    expect(Number(slider.max)).toBe(latest);
    expect(root.querySelector('.scrub-time')?.textContent).toContain('s back');
    drag(mid);
    expect(mix.now).toBe(mid);
    expect(dot.style.transform).toBe(top);
  } finally {
    finish();
  }
});

it('turns its dots off while a debugger holds the mix behind a recorded hop', () => {
  const { dot, mix, finish } = guide();
  const entry = watched()
    .entries()
    .find((e) => Object.is(e.mix, mix));
  try {
    vi.advanceTimersByTime(500);
    const before = mix.now;
    vi.advanceTimersByTime(500);
    dot.click();
    vi.advanceTimersByTime(1000);
    const hold = entry?.hold();
    vi.advanceTimersByTime(32);
    expect(dot.disabled).toBe(false);
    hold?.seek(before);
    expect(dot.disabled).toBe(true);
    const voices = mix.voices().length;
    dot.dispatchEvent(new Event('click'));
    expect(mix.voices()).toHaveLength(voices);
    hold?.free();
    vi.advanceTimersByTime(32);
    expect(dot.disabled).toBe(false);
    dot.click();
    expect(mix.voices()).toHaveLength(voices + 1);
  } finally {
    finish();
  }
});

it('plays on after a value committed with neither a pointer nor focus on the slider', () => {
  const { slider, mix, seek, finish } = guide();
  try {
    vi.advanceTimersByTime(1000);
    const older = Number(slider.max) - 500;
    seek(String(older));
    slider.dispatchEvent(new Event('change'));
    expect(mix.now).toBe(older);
    vi.advanceTimersByTime(64);
    expect(mix.now).toBeGreaterThan(older);
  } finally {
    finish();
  }
});

const rise = (dot: HTMLElement) => -parseFloat(dot.style.transform.slice('translateY('.length));

it('keeps one hop at a time on a dot, however often it is pressed, and each dot its own', () => {
  const { root, dot, mix, finish } = guide();
  const other = root.querySelectorAll<HTMLButtonElement>('.scrub-dot')[3];
  if (!other) throw new Error('missing dot');
  try {
    let top = 0;
    for (let i = 0; i < 12; i++) {
      dot.click();
      if (i === 2) other.click();
      vi.advanceTimersByTime(48);
      top = Math.max(top, rise(dot));
    }
    expect(top).toBeGreaterThan(30);
    expect(top).toBeLessThanOrEqual(60);
    expect(mix.voices('hop 0')).toHaveLength(1);
    expect(mix.voices('hop 3')).toHaveLength(1);
    vi.advanceTimersByTime(100);
    dot.click();
    expect(mix.voices('hop 0')).toHaveLength(1);
    vi.advanceTimersByTime(300);
    expect(rise(dot)).toBeGreaterThan(30);
  } finally {
    finish();
  }
});

it('asks the mix whether a dot is hopping, so a seek back answers for where it lands', () => {
  const { root, dot, mix, finish } = guide();
  try {
    vi.advanceTimersByTime(500);
    const before = mix.now;
    vi.advanceTimersByTime(32);
    dot.click();
    const count = mix.voices().length;
    vi.advanceTimersByTime(300);
    const middle = mix.now;
    vi.advanceTimersByTime(1000);
    setHeld(root, true);
    const latest = root.querySelector('input')?.max;
    mix.seek(middle);
    dot.click();
    expect(mix.voices()).toHaveLength(count);
    // An ignored press replaces nothing, so what was played after is still there to reach.
    expect(root.querySelector('input')?.max).toBe(latest);
    mix.seek(before);
    expect(mix.voices('hop 0')).toHaveLength(0);
    dot.click();
    expect(mix.voices('hop 0')).toHaveLength(1);
  } finally {
    finish();
  }
});
