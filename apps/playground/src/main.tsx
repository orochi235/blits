import { Playground } from '@pg/Playground';
import { createRoot } from 'react-dom/client';

const root = createRoot(document.getElementById('root') as HTMLElement);
const panel = new URLSearchParams(location.search).get('panel');
// The panel mounts before the playground makes its mixes, so they keep the history it scrubs.
if (panel !== null && panel !== 'off')
  void import('../../../packages/panel/src/mount')
    .then(({ mount }) => {
      mount();
      root.render(<Playground />);
    })
    .catch(() => root.render(<Playground panelFailed />));
else root.render(<Playground />);
