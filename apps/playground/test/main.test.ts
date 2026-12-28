// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const PANEL = '../../../packages/panel/src/mount';
const calls: string[] = [];

vi.mock('@pg/Playground', () => ({ Playground: () => null }));
vi.mock('react-dom/client', () => ({
  createRoot: () => ({ render: () => calls.push('render') }),
}));

beforeEach(() => {
  calls.length = 0;
  vi.resetModules();
});
afterEach(() => {
  vi.doUnmock(PANEL);
  vi.restoreAllMocks();
  history.replaceState(null, '', location.pathname);
});

/** Opens the page with `query`, where loading the panel gives `panel()`. */
async function open(query: string, panel: () => { mount(): void }) {
  history.replaceState(null, '', `${location.pathname}${query}`);
  vi.doMock(PANEL, panel);
  await import('../src/main');
  await vi.waitFor(() => expect(calls).toContain('render'));
}

it('mounts the panel, then renders the playground once', async () => {
  await open('?panel', () => ({ mount: () => calls.push('mount') }));
  expect(calls).toEqual(['mount', 'render']);
});

it.each([
  [
    'load',
    () => {
      throw new Error('gone');
    },
  ],
  [
    'mount',
    () => ({
      mount() {
        throw new Error('no document');
      },
    }),
  ],
])('renders the playground once when the panel fails to %s', async (_what, panel) => {
  const told = vi.spyOn(console, 'error').mockImplementation(() => {});
  await open('?panel', panel);
  expect(calls).toEqual(['render']);
  expect(told).toHaveBeenCalledWith('Could not mount the blits panel', expect.any(Error));
});

it.each(['', '?panel=off'])('renders at once, with no panel, for "%s"', async (query) => {
  const load = vi.fn(() => ({ mount: () => {} }));
  await open(query, load);
  expect(calls).toEqual(['render']);
  expect(load).not.toHaveBeenCalled();
});
