import {
  add,
  angle,
  color,
  colorBurn,
  colorDodge,
  colorMode,
  darken,
  darkerColor,
  difference,
  divide,
  exclusion,
  hardLight,
  hardMix,
  hue,
  ink,
  type Kit,
  kit,
  last,
  lighten,
  lighterColor,
  linearBurn,
  linearLight,
  luminosity,
  max,
  mean,
  min,
  mul,
  multiply,
  norm,
  overlay,
  pinLight,
  saturation,
  screen,
  softLight,
  subtract,
  sum,
  vec,
  vividLight,
} from '@msb235/blits';
import { sameJson } from './same';

/** What an author writes: color as 0xrrggbb, as the color picker and the presets hold it. */
export interface Pose {
  offset: number[];
  turn: number;
  scale: number;
  color: number;
  opacity: number;
  glow: number;
}

/** What the mix folds: color as OKLab with coverage, which `compile` turns each authored color into. */
export type Mixed = Omit<Pose, 'color'> & { color: number[] };

/** A probe omits rest-less channels when nothing writes them. */
export type ReadPose = Partial<Mixed>;

export type ChannelName = keyof Pose;

export const CHANNELS: readonly ChannelName[] = [
  'offset',
  'turn',
  'scale',
  'color',
  'opacity',
  'glow',
];

/** The channels the mix folds as one number, which a wave can swing. */
export type SwingName = { [K in keyof Mixed]: Mixed[K] extends number ? K : never }[keyof Mixed];

export const SWINGS: readonly SwingName[] = ['turn', 'scale', 'opacity', 'glow'];

/** How a channel of one or more numbers folds its voices. */
export const NUMBER_RULES = ['sum', 'mul', 'max', 'min', 'norm', 'mean', 'last', 'angle'] as const;
export type NumberRule = (typeof NUMBER_RULES)[number];

/** The rules that take no bounds: `mean` and `last` have no rest, and an `angle` wraps round. */
export const UNBOUNDED: readonly NumberRule[] = ['mean', 'last', 'angle'];

/**
 * The rules a number channel takes: `angle` only for `turn`, the one rotation, and not `last` for
 * `offset`, two numbers folded alike, which `last` cannot vouch for.
 */
export const rulesFor = (ch: Exclude<ChannelName, 'color'>): readonly NumberRule[] =>
  NUMBER_RULES.filter((r) => (r === 'angle' ? ch === 'turn' : !(ch === 'offset' && r === 'last')));

export interface NumberRuleSpec {
  rule: NumberRule;
  bounds?: [number, number];
}

/**
 * Whether `v` is a pair of bounds a number rule folds within, as blits takes them: finite, since a
 * saved file holds nothing else, and not crossed. Equal ones hold the channel at one value.
 */
export const isBounds = (v: unknown): v is [number, number] =>
  Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n)) && v[0] <= v[1];

const BLENDS = {
  multiply,
  screen,
  add,
  lighten,
  darken,
  overlay,
  softLight,
  hardLight,
  difference,
  colorDodge,
  colorBurn,
  exclusion,
  subtract,
  divide,
  linearBurn,
  vividLight,
  linearLight,
  pinLight,
  hardMix,
  hue,
  saturation,
  colorMode,
  luminosity,
  darkerColor,
  lighterColor,
} as const;

/** The color rules, the blend modes last. */
export const COLOR_RULES = [
  'replace',
  'average',
  ...(Object.keys(BLENDS) as (keyof typeof BLENDS)[]),
] as const;

/**
 * `replace`: the last voice past the mix's weight band wins outright, its weight easing it in only
 * from another voice of its role; `average`: weights blend every color;
 * a blend mode lays each voice over the subject's base color as a layer, its weight the opacity.
 * `color` travels straight across OKLab, as light mixes; `ink` goes round the hue.
 */
export interface ColorRuleSpec {
  rule: (typeof COLOR_RULES)[number];
  type: 'color' | 'ink';
}

/** Each channel's fold rule; `rulesFor` says which a channel takes. */
export interface Rules {
  offset: NumberRuleSpec & { rule: Exclude<NumberRule, 'last' | 'angle'> };
  turn: NumberRuleSpec;
  scale: NumberRuleSpec;
  color: ColorRuleSpec;
  opacity: NumberRuleSpec;
  glow: NumberRuleSpec;
}

export const DEFAULT_RULES: Rules = {
  offset: { rule: 'sum' },
  turn: { rule: 'sum' },
  scale: { rule: 'mul' },
  color: { rule: 'replace', type: 'ink' },
  opacity: { rule: 'mul', bounds: [0, 1] },
  glow: { rule: 'max' },
};

/**
 * Whether two rules of `ch` fold alike: they agree in what `kitOf` reads of them. A loaded rule keeps
 * whatever else its file held, which the fold never sees.
 */
export function foldsAlike<K extends ChannelName>(ch: K, a: Rules[K], b: Rules[K]): boolean {
  if (a.rule !== b.rule) return false;
  if (ch === 'color') return (a as ColorRuleSpec).type === (b as ColorRuleSpec).type;
  return sameJson((a as NumberRuleSpec).bounds, (b as NumberRuleSpec).bounds);
}

const RULES = { sum, mul, max, min, norm } as const;

export function numberChannel({ rule, bounds }: NumberRuleSpec) {
  if (rule === 'last') return last<number>();
  if (rule === 'mean') return mean();
  if (rule === 'angle') return angle();
  return RULES[rule](bounds ? { bounds } : undefined);
}

function colorChannel({ rule, type }: ColorRuleSpec, layers = 4) {
  const of = rule === 'replace' ? last() : rule === 'average' ? sum() : BLENDS[rule]({ layers });
  return type === 'ink' ? ink(of) : color(of);
}

/** Numbers a patch writes a color under every rule: its `oklab()` values. */
export const COLOR_WRITTEN = 4;

/** Numbers a pull gives a color whose channel rests at `rest`: a `replace` color has no rest, and holds four. */
export const colorAxesOf = (rest: unknown): number => (Array.isArray(rest) ? rest.length : 4);

/** The most numbers a subject's color takes under any rule, as a `pull` column holds it. */
export const COLOR_AXES = Math.max(
  ...COLOR_RULES.flatMap((rule) =>
    (['color', 'ink'] as const).map((type) => colorAxesOf(colorChannel({ rule, type }).rest)),
  ),
);

/** The kit a composition's rules make: each channel the default unless the rules name another. */
export function kitOf(rules: Partial<Rules> = {}, colorLayers = 4): Kit<Mixed> {
  const r = { ...DEFAULT_RULES, ...rules };
  return kit<Mixed>({
    offset: vec(2, numberChannel(r.offset)),
    turn: numberChannel(r.turn),
    scale: numberChannel(r.scale),
    color: colorChannel(r.color, colorLayers),
    opacity: numberChannel(r.opacity),
    glow: numberChannel(r.glow),
  });
}

export const KIT: Kit<Mixed> = kitOf();
