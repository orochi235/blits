import { describe, expect, it, vi } from 'vitest';
import { hrefForLink, resolve, target } from './links';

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
    // The deepest copy is listed before the intermediate one.
    {
      id: 8,
      name: 'Glide',
      kind: 256,
      comment: category('voice'),
      children: [method(9, 'push', 4)],
    },
    // Moving.push, which the intermediate interface inherits
    { id: 1, name: 'Moving', kind: 256, comment: category('voice'), children: [method(2, 'push')] },
    {
      id: 3,
      name: 'ActiveMoving',
      kind: 256,
      comment: category('voice'),
      children: [method(4, 'push', 2)],
    },
    {
      id: 10,
      name: 'Tween',
      kind: 256,
      comment: category('voice'),
      extendedTypes: [{ name: 'Omit', type: 'reference', typeArguments: [{ target: 1 }] }],
      children: [method(11, 'push', -1), method(12, 'read', -1)],
    },
    // Channel.scale, and an unrelated export named scale
    {
      id: 5,
      name: 'Channel',
      kind: 256,
      comment: category('channel'),
      children: [method(6, 'scale')],
    },
    {
      id: 7,
      name: 'scale',
      kind: 64,
      signatures: [{ name: 'scale', comment: category('signal'), parameters: [], type: num }],
    },
    ...['min', 'level'].map((name, i) => ({
      id: 20 + i,
      name,
      kind: 64,
      signatures: [
        { name, comment: category('signal'), parameters: [{ name: 'opts' }], type: num },
      ],
    })),
  ];
});

vi.mock('./typedoc', async () => ({
  ...(await import('./schema')),
  exports: fixture,
  exported: new Set(fixture.map((n) => n.name)),
}));

describe('links', () => {
  it('leaves calls with too many arguments unlinked', () => {
    expect(resolve('min(1, Σw)')).toBeUndefined();
    expect(resolve('min({ bias: [1, 2] })')?.anchor).toBe('api-min');
    expect(resolve('min()')?.anchor).toBe('api-min');
  });

  it('links an inherited member by name to the row it inherits', () => {
    expect(target('Glide.push')?.anchor).toBe('api-Moving.push');
    expect(resolve('Glide.push')?.anchor).toBe('api-Moving.push');
    expect(hrefForLink(9, 'reference', '/')).toBe('#api-Moving.push');
  });

  it('links through an Omit base and keeps members without a rendered source', () => {
    expect(target('Tween.push')?.anchor).toBe('api-Moving.push');
    expect(target('Tween.read')?.anchor).toBe('api-Tween.read');
    expect(hrefForLink(12, 'reference', '/')).toBe('#api-Tween.read');
  });

  it('resolves generic calls to the export or member they invoke', () => {
    expect(resolve('level<Dot, { pointer: number }>()')?.anchor).toBe('api-level');
    expect(resolve('Channel.scale<Map<A, B>>(v, w)')?.anchor).toBe('api-Channel.scale');
  });

  it("resolves a bare name in a member's doc to its owner's member before a same-named export", () => {
    expect(resolve('scale(v, w)', 'Channel')?.anchor).toBe('api-Channel.scale');
    expect(resolve('scale(v, w)')).toBeUndefined();
    expect(resolve('scale')).toBeUndefined();
    expect(target('scale')?.anchor).toBe('api-scale');
  });
});
