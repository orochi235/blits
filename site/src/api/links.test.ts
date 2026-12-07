import { describe, expect, it, vi } from 'vitest';
import { resolve, target } from './links';

const fixture = vi.hoisted(() => {
  const category = (word: string) => ({
    summary: [],
    blockTags: [{ tag: '@category', content: [{ kind: 'text', text: word }] }],
  });
  const num = { type: 'intrinsic', name: 'number' };
  const method = (id: number, name: string, inheritedFrom?: number) => ({
    id,
    name,
    kind: 2048,
    signatures: [{ name, parameters: [], type: num }],
    ...(inheritedFrom === undefined ? {} : { inheritedFrom: { target: inheritedFrom } }),
  });
  return [
    // Moving.push, which Glide inherits
    { id: 1, name: 'Moving', kind: 256, comment: category('voice'), children: [method(2, 'push')] },
    {
      id: 3,
      name: 'Glide',
      kind: 256,
      comment: category('voice'),
      children: [method(4, 'push', 2)],
    },
  ];
});

vi.mock('./typedoc', async () => ({
  ...(await import('./schema')),
  exports: fixture,
  exported: new Set(fixture.map((n) => n.name)),
}));

describe('links', () => {
  it('links an inherited member by name to the row it inherits', () => {
    expect(target('Glide.push')?.anchor).toBe('api-Moving.push');
    expect(resolve('Glide.push')?.anchor).toBe('api-Moving.push');
  });
});
