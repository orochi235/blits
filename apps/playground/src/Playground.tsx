import '@weasel-js/theme/faces.css';
import '@weasel-js/labkit/styles.css';
import { App } from '@pg/app/App';
import { IconRegistryProvider } from '@weasel-js/icons/react';
import { kitIcons } from '@weasel-js/ui-canvas/kit-icons';
import { StrictMode } from 'react';

/** The whole playground, for a page to mount: its own `index.html`, or the docs site's. */
export function Playground({ panelFailed = false }: { panelFailed?: boolean }) {
  return (
    <StrictMode>
      <IconRegistryProvider icons={kitIcons}>
        <App panelFailed={panelFailed} />
      </IconRegistryProvider>
    </StrictMode>
  );
}
