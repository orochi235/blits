// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { fakeClock } from './test-clock';

it('restores the timeline and leaves caller-owned fixtures in the document', () => {
  const before = document.body.appendChild(document.createElement('main'));
  const timeline = document.timeline;
  const descriptor = Object.getOwnPropertyDescriptor(document, 'timeline');
  const undo = fakeClock();
  const after = document.body.appendChild(document.createElement('aside'));
  try {
    try {
      vi.advanceTimersByTime(20);
      expect(document.timeline.currentTime).toBe(performance.now());
    } finally {
      undo();
    }
    expect(Object.getOwnPropertyDescriptor(document, 'timeline')).toEqual(descriptor);
    expect(document.timeline).toBe(timeline);
    expect(before.isConnected).toBe(true);
    expect(after.isConnected).toBe(true);
  } finally {
    before.remove();
    after.remove();
  }
});
