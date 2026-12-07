import type { Handle } from '@msb235/blits';

interface SwitchWeight {
  on: boolean;
  weight: number;
}

/** Keeps toggle choices across seeks without retiring the voices or resetting their clocks. */
export class VoiceSwitches {
  private readonly weights = new Map<Handle, SwitchWeight>();

  set(handle: Handle, on: boolean): void {
    const previous = this.weights.get(handle);
    if ((previous?.on ?? true) === on) return;
    const weight = on ? (previous?.weight ?? handle.weight) : handle.weight;
    this.weights.set(handle, { on, weight });
    handle.weight = on ? weight : 0;
  }

  restore(): void {
    for (const [handle, { on, weight }] of this.weights) {
      const wanted = on ? weight : 0;
      if (handle.weight !== wanted) handle.weight = wanted;
    }
  }
}
