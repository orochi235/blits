import { expect, it } from 'vitest';
import { steered, steerLogo } from './hues';

it('does not let an old scene disconnect the current logo steering', () => {
  const closeOld = steerLogo(() => 100);
  const closeCurrent = steerLogo(() => 200);
  try {
    closeOld();
    expect(steered()).toBe(200);
  } finally {
    closeCurrent();
  }
  expect(steered()).toBeNull();
});
