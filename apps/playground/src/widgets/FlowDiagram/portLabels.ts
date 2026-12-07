import {
  anchorDerivePose,
  canvasMeasure,
  DEFAULT_PORTS,
  type DiagramSpec,
  diagramClusterOf,
  portLabelBox,
} from '@weasel-js/diagram';

type Labels = (node: string, port: string) => string | null;

export function labelsOf(node: string, label: Labels): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const { id } of DEFAULT_PORTS) {
    const text = label(node, id);
    if (text !== null) out[id] = text;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

const derivePose = anchorDerivePose<DiagramSpec['pose']>();
const FACE = { fontFamily: 'sans-serif', fontSize: 12 };
const context = globalThis.document?.createElement('canvas').getContext('2d');
const measure = context ? canvasMeasure(context) : undefined;

/** Clusters lack body rows, so their port labels follow the cluster as anchored marks. */
export function withBoxPortLabels(specs: readonly DiagramSpec[], label: Labels): DiagramSpec[] {
  const used = new Set<string | undefined>(specs.map((spec) => spec.id));
  return specs.flatMap((spec) => {
    if (spec.id === undefined || diagramClusterOf(spec) === null) return [spec];
    const box = spec.id;
    const labels = labelsOf(box, label);
    if (!labels) return [spec];
    const marks = DEFAULT_PORTS.flatMap(({ id: port, at }): DiagramSpec[] => {
      const text = labels[port];
      if (text === undefined) return [];
      let id = `${box}/port:${port}`;
      while (used.has(id)) id += ':';
      used.add(id);
      const normal = { x: 2 * at.u - 1, y: 2 * at.v - 1 };
      const layout = portLabelBox(
        { point: { x: 0, y: 0 }, normal },
        measure?.(text, FACE) ?? { width: [...text].length * 8, height: 17 },
      );
      const offset = { x: layout.x, y: layout.y };
      return [
        {
          id: id as NonNullable<DiagramSpec['id']>,
          kind: 'mark',
          layer: 'main',
          pickable: false,
          dependsOn: [box],
          derivePose,
          pose: {
            x: spec.pose.x + at.u * spec.pose.width + offset.x,
            y: spec.pose.y + at.v * spec.pose.height + offset.y,
            width: layout.width,
            height: layout.height,
          },
          data: {
            diagram: { anchor: { at, self: { u: 0, v: 0 }, offset } },
            text,
            style: FACE,
            fill: { paint: { color: '#dbe7f2' } },
          },
        },
      ];
    });
    return [spec, ...marks];
  });
}
