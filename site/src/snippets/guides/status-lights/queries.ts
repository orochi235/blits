import type { Query, QueryClient } from '@tanstack/react-query';
import type { Light, StatusLights } from './lights';

/**
 * Shows each query's state on its light, until the returned function is called. `lightOf` gives a
 * query's light, or undefined for a query with none. Call `refresh()` after changing assignments
 * to pick up new lights and release ones the lookup no longer returns. `mayShow` can suspend
 * updates until the caller refreshes the affected queries.
 */
export function watchQueries(
  client: QueryClient,
  lights: StatusLights,
  lightOf: (query: Query) => Light | undefined,
  mayShow: (query: Query) => boolean = () => true,
): (() => void) & { refresh(query?: Query): void } {
  const cache = client.getQueryCache();
  const displayed = new Map<Query, Light>();
  const owners = new Map<Light, number>();
  // Returns the released light only when no other displayed query owns it.
  const release = (query: Query): Light | undefined => {
    const was = displayed.get(query);
    if (was === undefined) return undefined;
    displayed.delete(query);
    const remaining = (owners.get(was) ?? 1) - 1;
    if (remaining > 0) {
      owners.set(was, remaining);
      return undefined;
    }
    owners.delete(was);
    lights.stopBusy(was);
    lights.clearFlash(was);
    return was;
  };
  const show = (query: Query): Light | undefined => {
    const light = lightOf(query);
    if (displayed.get(query) !== light) {
      release(query);
      if (light !== undefined) {
        lights.clearFlash(light);
        displayed.set(query, light);
        owners.set(light, (owners.get(light) ?? 0) + 1);
      }
    }
    if (light === undefined) return undefined;
    const { status, fetchStatus } = query.state;
    const view = {
      light,
      status: fetchStatus === 'paused' ? ('paused' as const) : status,
      busy: fetchStatus === 'fetching',
    };
    lights.show(light, view.status, view.busy);
    return light;
  };

  // What the cache holds already shows its state, with no flash for a success long past.
  const refresh = () => {
    for (const query of cache.getAll()) if (mayShow(query)) show(query);
  };
  refresh();

  const unsubscribe = cache.subscribe((event) => {
    if (!mayShow(event.query)) return;
    if (event.type === 'removed') {
      const was = release(event.query);
      if (was !== undefined && lightOf(event.query) === was) lights.show(was, 'pending', false);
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
    for (const query of displayed.keys()) release(query);
  };
  return Object.assign(stop, {
    refresh: (query?: Query) => {
      if (!watching) return;
      if (query === undefined) refresh();
      else if (mayShow(query)) show(query);
    },
  });
}
