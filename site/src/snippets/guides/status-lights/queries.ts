import type { Query, QueryClient } from '@tanstack/react-query';
import type { Light, StatusLights } from './lights';

/**
 * Shows each query's state on its light, until the returned function is called. `lightOf` gives a
 * query's light, or undefined for a query with none. `wake` runs before each change.
 */
export function watchQueries(
  client: QueryClient,
  lights: StatusLights,
  lightOf: (query: Query) => Light | undefined,
  wake: () => void = () => {},
): () => void {
  const cache = client.getQueryCache();
  const show = (query: Query, light: Light) => {
    const { status, fetchStatus } = query.state;
    lights.show(light, fetchStatus === 'paused' ? 'paused' : status, fetchStatus === 'fetching');
  };

  // What the cache holds already shows its state, with no flash for a success long past.
  wake();
  for (const query of cache.getAll()) {
    const light = lightOf(query);
    if (light !== undefined) show(query, light);
  }

  return cache.subscribe((event) => {
    if (event.type !== 'added' && event.type !== 'updated' && event.type !== 'removed') return;
    const light = lightOf(event.query);
    if (light === undefined) return;
    wake();
    if (event.type === 'removed') {
      lights.show(light, 'pending', false);
      return;
    }
    show(event.query, light);
    // A `setQueryData` is a success too, marked manual: the app wrote it, and no reply came.
    if (event.type === 'updated' && event.action.type === 'success' && !event.action.manual)
      lights.flash(light);
  });
}
