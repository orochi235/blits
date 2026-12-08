import type { Composition } from '../composition';

const SHIMMER = 1500;

const c: Composition = {
  version: 1,
  title: 'bounded glow',
  stage: { kind: 'dots', cols: 48, rows: 20 },
  length: SHIMMER * 3,
  levels: [],
  rules: { color: { rule: 'average', type: 'ink' } },
  voices: [
    {
      id: 'shimmer',
      name: 'shimmer',
      seek: SHIMMER,
      hue: 210,
      start: 0,
      rate: 1,
      loop: true,
      fade: {},
      weight: 1,
      stagger: { code: `(s) => (s.col * 37 + s.row * 91) % ${SHIMMER}` },
      patch: {
        kind: 'keys',
        period: SHIMMER,
        stops: [
          { at: 0, delta: { opacity: 0.55 } },
          { at: 0.5, delta: { opacity: 0.8 } },
          { at: 1, delta: { opacity: 0.55 } },
        ],
      },
    },
    {
      id: 'glow',
      name: 'glow',
      hue: 50,
      start: 0,
      rate: 1,
      loop: true,
      fade: {},
      weight: { code: 'around(6, { ease: "ease-out" })' },
      patch: {
        kind: 'keys',
        period: 1000,
        stops: [{ at: 0, delta: { glow: 2, scale: 1.6, color: 0xffe08a } }],
      },
    },
  ],
};
export default c;
