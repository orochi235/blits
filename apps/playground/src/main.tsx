import { Playground } from '@pg/Playground';
import { createRoot } from 'react-dom/client';

const root = createRoot(document.getElementById('root') as HTMLElement);
const render = () => root.render(<Playground />);
const panel = new URLSearchParams(location.search).get('panel');

/** The playground opens without a panel that fails to load or mount. */
async function mountPanel() {
  try {
    const { mount } = await import('../../../packages/panel/src/mount');
    mount();
  } catch (error) {
    console.error('Could not mount the blits panel', error);
  }
}

// The panel mounts before the playground makes its mixes, so they keep the history it scrubs.
if (panel !== null && panel !== 'off') void mountPanel().then(render);
else render();
