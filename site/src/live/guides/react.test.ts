// @vitest-environment happy-dom
import { act } from 'react';
import { expect, it } from 'vitest';
import { fakeClock } from '../test-clock';
import run from './react';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('removes the stage and counters when stopped and restarted in the same host', async () => {
  const undo = fakeClock();
  const host = document.body.appendChild(document.createElement('div'));
  let stop = () => {};
  try {
    await act(async () => {
      stop = run(host);
    });
    expect(host.querySelectorAll('.react-demo, .react-counts')).toHaveLength(2);
    await act(async () => stop());
    expect(host.childElementCount).toBe(0);
    await act(async () => {
      stop = run(host);
    });
    expect(host.querySelectorAll('.react-demo, .react-counts')).toHaveLength(2);
  } finally {
    await act(async () => stop());
    undo();
  }
});
