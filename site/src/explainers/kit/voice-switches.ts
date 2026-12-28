import type { Handle } from '@msb235/blits';
import type { Toggle } from './Explainer';
import type { Frame } from './scene';

/**
 * Switches voices by their weight, which the mix's tape records, so a seek back restores the switch
 * with everything else. All it keeps is the weight each voice returns to.
 */
export class VoiceSwitches {
  private readonly weights = new WeakMap<Handle, number>();

  set(handle: Handle, on: boolean): void {
    const { weight } = handle;
    if (isOn(handle) === on) return;
    if (!on) this.weights.set(handle, weight);
    const next = on ? this.weights.get(handle) : 0;
    if (next !== undefined) handle.weight = next;
  }
}

/** Whether a voice is switched on, where its weight as the mix stands says. */
export const isOn = (handle: Handle): boolean => handle.weight !== 0;

/** Whether any voice called `name` is on in `frame`; undefined where it has none. */
export function onIn<I, O>(
  { voices, on }: Pick<Frame<I, O>, 'voices' | 'on'>,
  name: string,
): boolean | undefined {
  let found: boolean | undefined;
  for (let i = 0; i < voices.length; i++)
    if (voices[i]?.name === name) found = found || on[i] === true;
  return found;
}

/** How the voices of a player being replaced stood, by name, and the config it had. */
export interface Switched<C> {
  config: C;
  on: ReadonlyMap<string, boolean>;
}

/**
 * The voices a player at `config` starts with switched off: as they stood on the player `before`
 * it, or as the config has them where there was none or an edit changed that setting.
 */
export function offAt<C>(
  toggles: readonly Toggle<C>[] | undefined,
  config: C,
  before: Switched<C> | null,
): Set<string> {
  const off = new Set<string>();
  for (const { name, key } of toggles ?? []) {
    const kept =
      before !== null && Object.is(before.config[key], config[key])
        ? before.on.get(name)
        : undefined;
    if (!(kept ?? Boolean(config[key]))) off.add(name);
  }
  return off;
}
