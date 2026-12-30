import { createElement, StrictMode, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { demo } from '../demo';
import { Demo } from './react-stage';

function Ready({ onCommit }: { onCommit: () => void }) {
  useLayoutEffect(onCommit, [onCommit]);
  return null;
}

export default demo((d) => {
  const { root } = d;
  const host = document.createElement('div');
  host.className = 'react-demo';
  const counts = document.createElement('p');
  counts.className = 'react-counts';
  const commits = document.createElement('span');
  const draws = document.createElement('span');
  const renders = document.createElement('span');
  const frames = document.createElement('span');
  renders.className = 'react-count-number';
  frames.className = 'react-count-number';
  commits.append('React commits ', renders);
  draws.append('frames drawn ', frames);
  counts.append(commits, ' ', draws);
  root.append(host, counts);

  // Both readouts are written here, outside React, so showing them renders nothing.
  let rendered = 0;
  let drawn = 0;
  renders.textContent = '0';
  frames.textContent = '0';
  const onRender = () => {
    renders.textContent = String(++rendered);
  };
  const onFrame = () => {
    frames.textContent = String(++drawn);
  };

  const app = createRoot(host);
  root.dataset.pending = '';
  const onCommit = () => {
    if (host.parentNode === root) delete root.dataset.pending;
  };
  app.render(
    createElement(
      StrictMode,
      null,
      createElement(Demo, { root, onRender, onFrame }),
      createElement(Ready, { onCommit }),
    ),
  );
  d.stops(() => {
    // Live stops this from inside its own React commit, where a synchronous unmount is refused.
    delete root.dataset.pending;
    host.remove();
    counts.remove();
    queueMicrotask(() => app.unmount());
  });
});
