import { watched } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { ThemeProvider } from '@weasel-js/theme/react';
import { createRoot } from 'react-dom/client';
import { type AgentOptions, agent } from './agent.js';
import { watchModal } from './overlay.js';
import { panelStyles } from './styles.js';
import { ModalBlocked, Panel } from './ui/Panel.js';

export interface MountOptions extends Omit<AgentOptions, 'ignore'> {
  /**
   * How far back every mix or transport made from now on can scrub, ms, where it names no history of
   * its own; `false` adds none. Default 10 s, unless the app already set `watched().history`, which
   * then stands. A mix or transport made before `mount` keeps what it has, and a mix on a transport
   * has the transport's, whenever it was made.
   */
  history?: number | false;
}

type History = ReturnType<typeof watched>['history'];
type PanelHistory = { before: History; users: number };
const historyDefaults = Symbol.for('@msb235/blits-panel/history-defaults@1');
const page = globalThis as typeof globalThis & {
  [historyDefaults]?: WeakMap<object, PanelHistory>;
};
page[historyDefaults] ??= new WeakMap();
const defaults = page[historyDefaults];

function takeHistory(registry: ReturnType<typeof watched>, requested: number | false | undefined) {
  if (requested === false) return () => {};
  const before = registry.history;
  let history = before;
  if (requested !== undefined || history === undefined) {
    history = { ms: requested ?? 10_000, tape: createHistory };
    defaults.set(history, { before, users: 0 });
    registry.history = history;
  }
  const owned = defaults.get(history);
  if (owned === undefined) return () => {};
  owned.users++;
  return () => {
    owned.users--;
    const top = made(registry.history);
    // Each default no panel uses comes out of the chain, so replacing panels cannot grow it.
    for (let kept = top; kept !== undefined; kept = made(kept.before))
      for (let under = made(kept.before); under?.users === 0; under = made(kept.before))
        kept.before = under.before;
    if (top?.users === 0) registry.history = top.before;
  };
}

/** What a panel keeps of a history it made; undefined for the app's own, and for none. */
const made = (history: History) => (history === undefined ? undefined : defaults.get(history));

/**
 * Puts the panel on the page: a pill in a corner that opens into a window over every blits mix
 * on it. Call it before the app makes its mixes and transports, so they keep the history
 * scrubbing back needs.
 * Returns what takes it off again, freeing any clock it holds.
 */
export function mount(opts: MountOptions = {}): () => void {
  const cleanup = [takeHistory(watched(), opts.history)];
  const dispose = () => {
    const errors: unknown[] = [];
    for (const clean of cleanup.splice(0).reverse()) {
      try {
        clean();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length === 1) throw errors[0];
    if (errors.length > 1) throw new AggregateError(errors, 'panel cleanup failed');
  };

  try {
    const host = document.createElement('div');
    cleanup.push(() => host.remove());
    host.setAttribute('data-blits-panel', '');
    const shadow = host.attachShadow({ mode: 'open' });
    if (
      'adoptedStyleSheets' in shadow &&
      typeof CSSStyleSheet.prototype.replaceSync === 'function'
    ) {
      const sheets = [panelStyles].map((text) => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        return sheet;
      });
      shadow.adoptedStyleSheets = sheets;
    } else
      for (const text of [panelStyles]) {
        const style = document.createElement('style');
        style.textContent = text;
        shadow.appendChild(style);
      }
    const mountPoint = document.createElement('div');
    shadow.appendChild(mountPoint);
    document.documentElement.appendChild(host);

    const page = agent({ ...opts, ignore: host });
    cleanup.push(() => page.dispose());
    const root = createRoot(mountPoint);
    cleanup.push(() => root.unmount());
    let modalRevision = 0;
    const render = (blocked: boolean) =>
      root.render(
        <ThemeProvider selection={{ mode: 'auto' }} className="bp-root">
          <ModalBlocked.Provider value={blocked ? ++modalRevision : 0}>
            <Panel source={page} />
          </ModalBlocked.Provider>
        </ThemeProvider>,
      );
    cleanup.push(watchModal(render));
  } catch (error) {
    try {
      dispose();
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'panel setup and cleanup failed');
    }
    throw error;
  }
  return dispose;
}
