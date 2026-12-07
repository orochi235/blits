import { f } from '@weasel-js/labkit';
import { label, lamp, trace } from './kit/draw';
import { Explainer } from './kit/Explainer';
import { signalScene } from './signal/scene';

const config = f.schema({
  input: f.enum('steps', ['square', 'steps', 'sine']).radio().label('Input'),
  rise: f.number(600).range(0, 3000).step(50).suffix('ms').label('Slew rise'),
  fall: f.number(1500).range(0, 3000).step(50).suffix('ms').label('Slew fall'),
  on: f.number(0.6).range(0.05, 1).step(0.05).label('Gate on at'),
  off: f.number(0.4).range(0, 0.95).step(0.05).label('Gate off at'),
});
const SPAN = 6000;

export default function Signal() {
  return (
    <Explainer
      scene={signalScene}
      schema={config}
      normalize={(c, edited) => {
        if (c.off < c.on) return c;
        return edited === 'on'
          ? { ...c, off: (Math.round(c.on * 20) - 1) / 20 }
          : { ...c, on: (Math.round(c.off * 20) + 1) / 20 };
      }}
      duration={12000}
      aspect={0.42}
      caption="The gray line is the level the host writes. Each voice writes 1 and takes its weight from a signal: one slews toward the level, the other gates it."
      draw={(ctx, frame, size, ink, c) => {
        const side = Math.max(100, Math.min(230, size.w * 0.3));
        const box = { x: 12, y: 12, w: size.w - side - 36, h: size.h - 40 };
        const points = (k: number) =>
          frame.history.map((h): [number, number] => [
            h.t,
            (h.values[k] ?? 0) * (k !== 0 && h.t === frame.t ? (frame.fade ?? 1) : 1),
          ]);
        const min = -0.05;
        const max = 1.05;
        const py = (v: number) => box.y + box.h - ((v - min) / (max - min)) * box.h;

        ctx.strokeStyle = ink.soft;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        for (const [v, name] of [
          [c.on, 'on'],
          [c.off, 'off'],
        ] as const) {
          ctx.beginPath();
          ctx.moveTo(box.x, py(v) + 0.5);
          ctx.lineTo(box.x + box.w, py(v) + 0.5);
          ctx.stroke();
          const other = name === 'on' ? c.off : c.on;
          const middle = (py(v) + py(other)) / 2;
          const y = name === 'on' ? Math.min(py(v), middle - 7) : Math.max(py(v), middle + 7);
          label(ctx, name, box.x + box.w + 6, y + 4, ink.soft);
        }
        ctx.setLineDash([]);

        trace(
          ctx,
          box,
          ink,
          [
            { color: ink.soft, points: points(0), width: 1.5 },
            { color: ink.voice('v2'), points: points(2), width: 2, dash: [6, 3] },
            { color: ink.voice('v1'), points: points(1), width: 2.5, dash: [9, 5] },
          ],
          { t: frame.t, span: SPAN, min, max },
        );
        label(ctx, `last ${SPAN / 1000} s`, box.x, size.h - 10, ink.soft);
        label(ctx, 'now', box.x + box.w, size.h - 10, ink.soft, 'right');

        const level = frame.history.at(-1)?.values[0] ?? 0;
        const pose = frame.poses[0];
        const lamps = [
          { name: 'Level', value: level, color: ink.soft },
          { name: 'Slewed', value: pose?.glow ?? 0, color: ink.voice('v1') },
          { name: 'Gated', value: pose?.lit ?? 0, color: ink.voice('v2') },
        ];
        const x = size.w - side + 10;
        const r = Math.max(8, Math.min(22, (size.h - 40) / 8, side / 9));
        const step = (size.h - 8 - 4 * r) / 2;
        lamps.forEach((l, i) => {
          const cy = 4 + 2 * r + i * step;
          lamp(ctx, ink, x + r, cy, r, l.value, l.color);
          label(ctx, l.name, x + 2 * r + 10, cy - 2, ink.ink);
          label(ctx, l.value.toFixed(3), x + 2 * r + 10, cy + 14, ink.soft, 'left', true);
        });
      }}
    />
  );
}
