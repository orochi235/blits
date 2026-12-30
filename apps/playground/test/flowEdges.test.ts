import { edgesOf } from '@pg/widgets/FlowDiagram/edges';
import { edgeStyleOf } from '@pg/widgets/FlowDiagram/style';
import { describe, expect, it } from 'vitest';

describe('FlowDiagram edges', () => {
  it('styles two edges between the same nodes each by its own', () => {
    const { specs, styleOf } = edgesOf(
      [
        { id: 'a->b', from: 'a', to: 'b' },
        { id: 't:a->b', from: 'a', to: 'b', timing: true },
      ],
      'down',
    );
    expect(specs.map(styleOf)).toEqual([edgeStyleOf({}), edgeStyleOf({ timing: true })]);
  });
  it('honors a named timing destination and leaves its source automatic', () => {
    const { specs } = edgesOf(
      [{ id: 'a', from: 'a', to: 'b', timing: true, port: 'limit' }],
      'down',
    );
    expect(specs[0]).toHaveProperty('toPort', 'input:limit');
    expect(specs[0]).not.toHaveProperty('fromPort');
  });

  it('does not mistake a named input for a compass midpoint', () => {
    const { specs } = edgesOf([{ id: 'a', from: 'a', to: 'b', port: 'n' }], 'down');
    expect(specs[0]).toHaveProperty('toPort', 'input:n');
  });

  it('keeps edges and their labels out of participant and edge id namespaces', () => {
    const { specs } = edgesOf(
      [
        { id: 'x', from: 'source', to: 'edge:x' },
        { id: 'x/label', from: 'source', to: 'edge:x' },
      ],
      'down',
      ['source', 'edge:x', 'edge:edge:x'],
    );
    expect(specs.map((edge) => edge.id)).toEqual(['edge:edge:edge:x', 'edge:edge:edge:x%2Flabel']);
  });

  it('gives each edge an id no picker reads as a node', () => {
    const { specs } = edgesOf([{ id: 'voice:a->b', from: 'voice:a', to: 'b' }], 'down');
    expect(specs[0]?.id?.startsWith('voice:')).toBe(false);
  });
});

it.each([
  ['down', false, 'w'],
  ['right', false, 'n'],
  ['down', true, 'n'],
] as const)('routes a timing parameter in %s with a box target=%s', (direction, box, port) => {
  const { specs } = edgesOf(
    [{ id: 'a', from: 'a', to: 'b', param: true, timing: true }],
    direction,
    [],
    new Set(box ? ['b'] : []),
  );
  expect(specs[0]).toHaveProperty('toPort', port);
  expect(specs[0]).not.toHaveProperty('fromPort');
});
