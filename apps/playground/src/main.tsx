import { Playground } from '@pg/Playground';
import { createRoot } from 'react-dom/client';

const root = createRoot(document.getElementById('root') as HTMLElement);
const panel = new URLSearchParams(location.search).get('panel');
if (panel !== null && panel !== 'off')
  void import('@msb235/blits-panel')
    .then(({ mount }) => mount())
    .catch(() => root.render(<Playground panelFailed />));

root.render(<Playground />);
