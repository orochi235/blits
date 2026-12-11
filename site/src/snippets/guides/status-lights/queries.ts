import type { Query, QueryClient } from '@tanstack/react-query';
import type { Light, StatusLights } from './lights';

/**
 * Shows each query's state on its light, until the returned function is called. `lightOf` gives a
 * query's light, or undefined for a query with none.
 */
export function watchQueries(
  client: QueryClient,
  lights: StatusLights,
  lightOf: (query: Query) => Light | undefined,
): (() => void) & { refresh(): void } {
  const cache = client.getQueryCache();
  const displayed = new Map<Query, Light>();
  const show = (query: Query): Light | undefined => {
    const light = lightOf(query);
    const was = displayed.get(query);
    if (was !== undefined && was !== light) {
      displayed.delete(query);
      lights.stopBusy(was);
    }
    if (light === undefined) return undefined;
    const { status, fetchStatus } = query.state;
    const view = {
      light,
      status: fetchStatus === 'paused' ? ('paused' as const) : status,
      busy: fetchStatus === 'fetching',
    };
    displayed.set(query, light);
    lights.show(light, view.status, view.busy);
    return light;
  };

  // What the cache holds already shows its state, with no flash for a success long past.
  const refresh = () => {
    for (const query of cache.getAll()) show(query);
  };
  refresh();

  const unsubscribe = cache.subscribe((event) => {
    if (event.type === 'removed') {
      const was = displayed.get(event.query);
      displayed.delete(event.query);
      if (was !== undefined) {
        lights.clearFlash(was);
        if (lightOf(event.query) === was) lights.show(was, 'pending', false);
        else lights.stopBusy(was);
      }
      return;
    }
    if (event.type !== 'added' && event.type !== 'updated') return;
    const light = show(event.query);
    // A `setQueryData` is a success too, marked manual: the app wrote it, and no reply came.
    if (
      light !== undefined &&
      event.type === 'updated' &&
      event.action.type === 'success' &&
      !event.action.manual
    )
      lights.flash(light);
  });
  let watching = true;
  const stop = () => {
    watching = false;
    unsubscribe();
    for (const light of displayed.values()) lights.stopBusy(light);
    displayed.clear();
  };
  return Object.assign(stop, {
    refresh: () => {
      if (watching) refresh();
    },
  });
}
