import { type Chrome, type Port, pair } from './pair.js';

const PANEL = /^panel:(\d+)$/;

const target = (tab: number, doc: string | null) =>
  doc === null ? { tabId: tab, frameIds: [0] } : { tabId: tab, documentIds: [doc] };

const real: Chrome = {
  async inject(tab, doc, file, main) {
    const [result] = await chrome.scripting.executeScript({
      target: target(tab, doc),
      files: [file],
      world: main ? 'MAIN' : 'ISOLATED',
    });
    if (result === undefined) throw new Error('the page could not be reached');
    return result.documentId;
  },
  connect: (tab, doc, name) =>
    chrome.tabs.connect(tab, { name, documentId: doc }) as unknown as Port,
  async run(tab, doc, fn, arg) {
    const [result] = await chrome.scripting.executeScript({
      target: target(tab, doc),
      world: 'MAIN',
      func: fn as never,
      args: [arg as never],
    });
    if (result === undefined) throw new Error('the page could not be reached');
    return result.result as never;
  },
  loaded(tab, fn) {
    const on = (id: number, change: { status?: string }) => {
      if (id === tab && change.status === 'complete') fn();
    };
    chrome.tabs.onUpdated.addListener(on);
    return () => chrome.tabs.onUpdated.removeListener(on);
  },
  navigating(tab, fn) {
    const { onBeforeNavigate, onErrorOccurred } = chrome.webNavigation;
    const top = (dropped: boolean) => (d: { tabId: number; frameId: number }) => {
      if (d.tabId === tab && d.frameId === 0) fn(dropped);
    };
    const starts = top(false);
    const drops = top(true);
    onBeforeNavigate.addListener(starts);
    onErrorOccurred.addListener(drops);
    return () => {
      onBeforeNavigate.removeListener(starts);
      onErrorOccurred.removeListener(drops);
    };
  },
};

chrome.runtime.onConnect.addListener((port) => {
  const m = PANEL.exec(port.name);
  if (m === null) return;
  pair(real, port as unknown as Port, Number(m[1]));
});
