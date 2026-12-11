import api from '../../.generated/api.json';
import type { Node } from './schema';

export * from './schema';

export const exports: Node[] = (api as unknown as Node).children ?? [];

/** Every exported name, so a printed type can tell which of its names have an entry to link to. */
export const exported = new Set(exports.map((n) => n.name));
export const exportedIds = new Set(exports.map((n) => n.id));
