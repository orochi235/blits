import { encode, Panel, panelStyles, wireSource } from '@msb235/blits-panel';
import { ThemeProvider } from '@weasel-js/theme/react';
import { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { link } from './link.js';
import { HISTORY_MS, PING_MS, panelPort } from './names.js';
import { createStatus } from './status.js';
import './panel.css';

// In DevTools the tab is the inspected window's; the smoke run opens this page with `?tab=`.
const tab =
  chrome.devtools?.inspectedWindow?.tabId ??
  Number(new URLSearchParams(location.search).get('tab'));

const wire = link(() => chrome.runtime.connect({ name: panelPort(tab) }));
setInterval(() => wire.send(encode({ ctl: 'ping' })), PING_MS);
const source = wireSource(wire);
const status = createStatus(wire, () => source.refresh());

function App() {
  const s = useSyncExternalStore(status.subscribe, status.get);
  return (
    <ThemeProvider selection={{ mode: 'auto' }} className="bp-root dt-root">
      {s.state === 'unreachable' && (
        <p className="dt-down">This page can't be inspected: {s.why}</p>
      )}
      {s.state === 'detached' && (
        <p className="dt-down">The page went away; waiting for it to load.</p>
      )}
      {s.state === 'attached' && s.refused !== null && (
        <p className="dt-down">History could not be changed: {s.refused}</p>
      )}
      {s.state === 'attached' && (
        <Panel
          key={s.attachment}
          docked
          source={source}
          bar={
            <button
              type="button"
              disabled={s.changing}
              title={
                s.history === null
                  ? `Reload and give mixes without explicit history a ${HISTORY_MS / 1000} s history buffer`
                  : 'Reload without the DevTools history fallback'
              }
              onClick={status.toggle}
            >
              {s.history === null ? 'Reload with history' : 'Stop history'}
            </button>
          }
        />
      )}
    </ThemeProvider>
  );
}

const style = document.createElement('style');
style.textContent = panelStyles;
document.head.appendChild(style);
createRoot(document.getElementById('root') as HTMLElement).render(<App />);
