/**
 * A voice as held by a table that takes its entries out late, as a heap or a sorted list must: null
 * once the mix has let go of the voice, so what is left in the table holds nothing however long it
 * waits to be swept. Emptied, and made afresh, only in
 * `gone/release.ts`.
 */
export class Ref<V> {
  constructor(public voice: V | null) {}
}
