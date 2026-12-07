import type { Link } from './index';

/** A key telling apart every distinct link, whatever its ids hold. */
export const linkKey = (l: Link) =>
  JSON.stringify([l.from.clip, l.from.edge, l.to.clip, l.to.mark ?? null, l.to.edge]);
