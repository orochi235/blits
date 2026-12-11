import { hueColor } from '@msb235/blits-panel';
import {
  boxRowsOf,
  edgeStyleOf,
  FAULT,
  nodePorts,
  rowsOf,
  styleOf,
} from '@pg/widgets/FlowDiagram/style';
import { describe, expect, it } from 'vitest';

describe('FlowDiagram styling', () => {
  it('puts the label, then each line of the detail, on rows', () => {
    expect(rowsOf({ id: 'sig', kind: 'signal', label: 'sig', detail: 'x\ny' })).toEqual([
      { kind: 'label', text: 'sig' },
      { kind: 'label', text: 'x' },
      { kind: 'label', text: 'y' },
    ]);
  });

  it('heads a named node with its label, uppercased, and the aside beside it', () => {
    const [head] = rowsOf({ id: 'voice:a', kind: 'voice', label: 'a', aside: 'keys' });
    expect(head).toMatchObject({ kind: 'header', text: 'A', aside: 'KEYS' });
  });

  it('keeps named inputs off the flow axis and away from compass ports', () => {
    const node = { id: 'a', kind: 'step', label: 'weight', inputs: ['amount', 'n'] } as const;
    expect(rowsOf(node)).toContainEqual({
      kind: 'ports',
      left: [
        { id: 'input:amount', label: 'amount' },
        { id: 'input:n', label: 'n' },
      ],
    });
    expect(nodePorts(node, 'down', false)).toBeUndefined();
    for (const direction of ['left', 'right'] as const) {
      const ports = nodePorts(node, direction, false);
      expect(ports?.find((p) => p.id === 'input:n')).toMatchObject({ at: { v: 0 }, label: 'n' });
      expect(ports?.find((p) => p.id === 'input:n')?.at).not.toEqual(
        ports?.find((p) => p.id === 'n')?.at,
      );
    }
    const folded = nodePorts(node, 'down', true);
    expect(folded?.find((p) => p.id === 'input:amount')?.at.u).toBe(0);
    expect(folded?.find((p) => p.id === 'input:n')?.at).not.toEqual(
      folded?.find((p) => p.id === 'w')?.at,
    );
  });

  it("puts a box's parameters, then its detail, on rows under its name", () => {
    const box = { id: 'g', label: 'g · owner', members: [], params: [['rate', '2×']] as const };
    expect(boxRowsOf({ ...box, detail: 'x\ny' })).toEqual([
      { kind: 'field', label: 'rate', value: '2×' },
      { kind: 'label', text: 'x' },
      { kind: 'label', text: 'y' },
    ]);
  });

  it('draws a timing edge in a color of its own, met or not', () => {
    const flow = edgeStyleOf({}).stroke;
    const timing = edgeStyleOf({ timing: true }).stroke;
    expect(timing).not.toBe(flow);
    expect(edgeStyleOf({ timing: true, met: false }).stroke).not.toBe(timing);
  });

  it('strokes a voice in its hue', () => {
    expect(styleOf({ id: 'voice:a', kind: 'voice', label: 'a', hue: 200 }).stroke).toBe(
      hueColor(200),
    );
  });

  it('strokes a faulted node in the fault color, heavier', () => {
    const s = styleOf({ id: 'level:x', kind: 'level', label: 'x', faulted: true });
    expect(s.stroke).toBe(FAULT);
    expect(s.strokeWidth).toBe(3);
  });
});
