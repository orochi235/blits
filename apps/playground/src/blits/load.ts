import { MIN_STEP_MS } from './composition';
import { MARKS, placementFault } from './anchor';
import { isPackedRgb } from './color';
import {
  type Composition,
  inPass,
  type Level,
  MAX_AHEAD,
  MAX_ANNOUNCED,
  MAX_CLOCK_RATE,
  MAX_COLS,
  MAX_GROUPS,
  MAX_HITS,
  MAX_LENGTH,
  MAX_LEVELS,
  MAX_MARKS,
  MAX_MOVES,
  MAX_PLACE,
  MAX_ROWS,
  MAX_TAGS,
  MAX_TEXT,
  MAX_VOICES,
} from './composition';
import { isEase } from './easing';
import { levelsOk } from './edit';
import { parentOf, treeFault } from './groups';
import { CHANNELS, COLOR_RULES, isBounds, rulesFor, SWINGS, UNBOUNDED } from './kit';
import { lettersIn } from './stage';

type Rec = Record<string, unknown>;

const obj = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown): v is string => typeof v === 'string';
/** An id the panels' owner menus can tell from `''`, which they write for the mix. */
const id = (v: unknown) => str(v) && v !== '';
const opt = (v: unknown, ok: (v: unknown) => boolean) => v === undefined || ok(v);
const expr = (v: unknown) => obj(v) && str(v.code);
const count = (v: unknown, max = Infinity) =>
  Number.isInteger(v) && (v as number) > 0 && (v as number) <= max;
const channel = (v: unknown) => CHANNELS.includes(v as never);
const positive = (v: unknown) => num(v) && v > 0;
const oneOf =
  (...xs: unknown[]) =>
  (v: unknown) =>
    xs.includes(v);

const byChannel = (ok: (v: unknown) => boolean) => (v: unknown) =>
  obj(v) && Object.entries(v).every(([k, x]) => channel(k) && ok(x));
const pair = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(num);
const delta = (v: unknown) =>
  obj(v) &&
  Object.entries(v).every(
    ([k, x]) => channel(k) && (k === 'offset' ? pair(x) : k === 'color' ? isPackedRgb(x) : num(x)),
  );
const handleVector = (v: unknown) => Array.isArray(v) && v.every(num);
const handles = byChannel((v) => obj(v) && opt(v.in, handleVector) && opt(v.out, handleVector));
const stop = (v: unknown) =>
  obj(v) && num(v.at) && delta(v.delta) && opt(v.ease, isEase) && opt(v.handles, handles);
const vector = (v: unknown) => Array.isArray(v) && v.every(num);
const option = (v: unknown) => num(v) || vector(v) || expr(v);
const glideBounds = (v: unknown) =>
  Array.isArray(v) && v.length === 2 && (v.every(num) || v.every(vector));

function patch(p: unknown): boolean {
  if (!obj(p)) return false;
  switch (p.kind) {
    case 'keys':
      return (
        num(p.period) &&
        p.period >= 0 &&
        Array.isArray(p.stops) &&
        p.stops.every(stop) &&
        opt(p.ease, isEase) &&
        opt(p.easeBy, byChannel(isEase)) &&
        opt(p.delayBy, byChannel(num))
      );
    case 'fn':
      return (
        num(p.period) &&
        p.period >= 0 &&
        Array.isArray(p.writes) &&
        p.writes.every(channel) &&
        str(p.at) &&
        opt(p.state, str) &&
        opt(p.step, str)
      );
    case 'wave':
      return (
        positive(p.period) &&
        oneOf('sine', 'triangle', 'saw', 'square')(p.shape) &&
        num(p.cycles) &&
        num(p.phase) &&
        obj(p.depth) &&
        Object.entries(p.depth).every(([k, d]) => SWINGS.includes(k as never) && num(d))
      );
    case 'spring':
    case 'glide':
    case 'tween':
      return (
        channel(p.channel) &&
        obj(p.opts) &&
        Object.entries(p.opts).every(
          ([key, value]) =>
            option(value) || (p.kind === 'glide' && key === 'bounds' && glideBounds(value)),
        ) &&
        (p.kind === 'tween' ? opt(p.ease, isEase) : p.ease === undefined)
      );
    default:
      return false;
  }
}

const fade = (v: unknown) => obj(v) && opt(v.in, num) && opt(v.out, num) && opt(v.ease, isEase);
const placement = (v: unknown) => placementFault(v) === null;
const texts = (max: number) => (v: unknown) => Array.isArray(v) && v.length <= max && v.every(str);
const hit = (v: unknown) => obj(v) && inPass(v.at, undefined) && str(v.event);
const announced = (v: unknown) =>
  obj(v) && str(v.name) && num(v.at) && opt(v.score, str) && opt(v.tags, texts(MAX_TAGS));

const bool = (v: unknown) => typeof v === 'boolean';
const freeze = oneOf('before', 'after', 'both');
const strength = oneOf('weak', 'strong', 'required');
const hints = (v: unknown) =>
  obj(v) &&
  opt(v.faster, num) &&
  opt(v.slower, num) &&
  opt(v.overlap, bool) &&
  opt(v.ballast, bool) &&
  opt(v.priority, strength);

/**
 * A voice's or group's tags, score, hits, and marks. Cueing checks pass length because edits can
 * shorten a pass without removing its authored hits and marks.
 */
const marked = (v: Rec) =>
  opt(v.tags, texts(MAX_TAGS)) &&
  opt(v.score, str) &&
  opt(v.hits, (x) => Array.isArray(x) && x.length <= MAX_HITS && x.every(hit)) &&
  opt(
    v.marks,
    (x) =>
      obj(x) &&
      Object.keys(x).length <= MAX_MARKS &&
      Object.entries(x).every(([name, at]) => !MARKS.includes(name) && inPass(at, undefined)),
  );

const voice = (v: unknown) =>
  obj(v) &&
  id(v.id) &&
  str(v.name) &&
  num(v.hue) &&
  num(v.start) &&
  num(v.rate) &&
  opt(v.seek, num) &&
  opt(v.stepMs, (x) => num(x) && x >= 0) &&
  opt(v.catchUp, oneOf('exact', 'fresh')) &&
  (bool(v.loop) || count(v.loop)) &&
  (num(v.weight) || expr(v.weight)) &&
  fade(v.fade) &&
  patch(v.patch) &&
  opt(v.stagger, expr) &&
  opt(v.target, expr) &&
  opt(v.freeze, freeze) &&
  opt(v.hold, freeze) &&
  opt(v.role, str) &&
  opt(v.locus, str) &&
  opt(v.from, oneOf('current')) &&
  opt(v.anchor, placement) &&
  opt(v.owner, str) &&
  opt(v.hints, hints) &&
  marked(v);

const fitStep = (v: unknown) =>
  obj(v) &&
  (oneOf('condense', 'shed', 'conclude')(v.kind) ||
    (v.kind === 'overrun' && opt(v.cap, num)) ||
    (v.kind === 'code' && str(v.code)));
const spanSettings = (v: unknown) =>
  obj(v) &&
  opt(v.duration, num) &&
  opt(v.priority, strength) &&
  opt(v.order, oneOf('queue', 'stagger', 'together')) &&
  opt(v.share, (x) => num(x) && x >= 0 && x <= 1) &&
  opt(v.spill, oneOf('instant', 'overrun')) &&
  opt(v.fit, (x) => Array.isArray(x) && x.every(fitStep));

const group = (v: unknown) =>
  obj(v) &&
  !('patch' in v) &&
  id(v.id) &&
  str(v.name) &&
  num(v.hue) &&
  oneOf('owner', 'span')(v.kind) &&
  opt(v.owner, str) &&
  num(v.start) &&
  num(v.rate) &&
  opt(v.seek, num) &&
  (num(v.weight) || expr(v.weight)) &&
  fade(v.fade) &&
  opt(v.freeze, freeze) &&
  opt(v.anchor, placement) &&
  opt(v.hints, hints) &&
  marked(v) &&
  (v.kind === 'span' ? opt(v.span, spanSettings) : v.span === undefined);

/** Whether the groups' `owner` links make a tree that blits can cue. */
function groupsOk(c: Composition): boolean {
  const groups = c.groups ?? [];
  const ids = [...c.voices, ...groups].map((x) => x.id);
  if (new Set(ids).size !== ids.length || treeFault(c) !== null) return false;
  return !groups.some((g) => g.kind === 'owner' && parentOf(c, g.id)?.kind === 'span');
}

const move = (v: unknown) => obj(v) && num(v.at) && num(v.value);
const level = (v: unknown) =>
  obj(v) &&
  str(v.name) &&
  num(v.value) &&
  num(v.min) &&
  num(v.max) &&
  opt(v.moves, (m) => Array.isArray(m) && m.length <= MAX_MOVES && m.every(move));

const stage = (v: unknown) =>
  obj(v) &&
  ((v.kind === 'dots' && count(v.cols, MAX_COLS) && count(v.rows, MAX_ROWS)) ||
    (v.kind === 'letters' && str(v.text) && lettersIn(v.text, MAX_TEXT + 1).length <= MAX_TEXT));

const mixSettings = (v: unknown) =>
  obj(v) &&
  opt(v.stepMs, (x) => x === 'off' || (num(x) && x >= MIN_STEP_MS)) &&
  opt(v.maxDt, positive) &&
  opt(v.reduce, (x) => typeof x === 'boolean') &&
  opt(v.lanes, (x) => typeof x === 'boolean');

const bookSettings = (v: unknown) =>
  obj(v) &&
  opt(v.ahead, (x) => num(x) && x >= 0 && x <= MAX_AHEAD) &&
  opt(v.clock, (c) => obj(c) && num(c.rate) && c.rate > 0 && c.rate <= MAX_CLOCK_RATE);

const numberRule =
  (...rules: string[]) =>
  (v: unknown) =>
    obj(v) &&
    rules.includes(v.rule as string) &&
    opt(v.bounds, isBounds) &&
    !(UNBOUNDED.includes(v.rule as never) && v.bounds !== undefined);
const RULE_CHECKS: Record<string, (v: unknown) => boolean> = {
  offset: numberRule(...rulesFor('offset')),
  turn: numberRule(...rulesFor('turn')),
  scale: numberRule(...rulesFor('scale')),
  opacity: numberRule(...rulesFor('opacity')),
  glow: numberRule(...rulesFor('glow')),
  color: (v) =>
    obj(v) &&
    oneOf(...COLOR_RULES)(v.rule) &&
    (v.type !== undefined
      ? oneOf('color', 'ink')(v.type)
      : v.path !== undefined
        ? oneOf('hue', 'linear')(v.path)
        : oneOf('oklch', 'oklab')(v.lerp)),
};
const rules = (v: unknown) =>
  obj(v) &&
  Object.entries(v).every(
    ([ch, r]) => Object.hasOwn(RULE_CHECKS, ch) && RULE_CHECKS[ch]?.(r) === true,
  );

/** `raw` as a composition when it is a version 1 one of the right shape, else null. */
export function load(raw: unknown, refuse?: (why: string) => void): Composition | null {
  if (!obj(raw) || raw.version !== 1) return null;
  if (!str(raw.title) || !num(raw.length) || raw.length <= 0 || raw.length > MAX_LENGTH)
    return null;
  if (!stage(raw.stage)) return null;
  if (obj(raw.mix) && num(raw.mix.stepMs) && raw.mix.stepMs < MIN_STEP_MS) {
    refuse?.(`Fixed steps must be at least ${MIN_STEP_MS} ms.`);
    return null;
  }
  if (!opt(raw.mix, mixSettings) || !opt(raw.book, bookSettings) || !opt(raw.rules, rules))
    return null;
  if (
    !opt(raw.announced, (a) => Array.isArray(a) && a.length <= MAX_ANNOUNCED && a.every(announced))
  )
    return null;
  if (!opt(raw.blends, (b) => obj(b) && Object.values(b).every(expr))) return null;
  if (!opt(raw.place, (p) => expr(p) && ((p as Rec).code as string).length <= MAX_PLACE))
    return null;
  const { levels, voices } = raw;
  if (!Array.isArray(levels) || levels.length > MAX_LEVELS || !Array.from(levels).every(level))
    return null;
  if (!levelsOk(levels as Level[])) return null;
  if (!Array.isArray(voices) || voices.length > MAX_VOICES || !Array.from(voices).every(voice))
    return null;
  const { groups } = raw;
  if (!opt(groups, (g) => Array.isArray(g) && g.length <= MAX_GROUPS && Array.from(g).every(group)))
    return null;
  if (!groupsOk(raw as unknown as Composition)) return null;
  return migrated(raw, voices as Rec[]) as unknown as Composition;
}

/** `raw` with the names saved and shared before blits renamed them, leaving `raw` as it was. */
function migrated(raw: Rec, voices: Rec[]): Rec {
  const out: Rec = { ...raw };
  // Saved before blits split color into `color` and `ink`, as a `path` or a `lerp`.
  const rules = raw.rules as Rec | undefined;
  const color = rules?.color as Rec | undefined;
  if (color !== undefined && ('path' in color || 'lerp' in color)) {
    const { path: was, lerp, ...rest } = color;
    const path = was ?? (lerp === 'oklch' ? 'hue' : 'linear');
    out.rules = { ...rules, color: { type: path === 'hue' ? 'ink' : 'color', ...rest } };
  }
  // Saved before blits named them `freeze` and `role`.
  if (voices.some((v) => 'hold' in v || 'locus' in v))
    out.voices = voices.map(({ hold, locus, ...v }) => ({
      ...v,
      ...(v.freeze === undefined && hold !== undefined ? { freeze: hold } : {}),
      ...(v.role === undefined && locus !== undefined ? { role: locus } : {}),
    }));
  return out;
}

// base64url of the UTF-8 bytes: plain base64's `+` would come back from URLSearchParams as a space.
export function toHash(c: Composition): string {
  let bin = '';
  for (const b of new TextEncoder().encode(JSON.stringify(c))) bin += String.fromCharCode(b);
  return `c=${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

/** The composition a `#c=…` hash carries, or null when it carries none that loads. */
export function fromHash(hash: string, refuse?: (why: string) => void): Composition | null {
  const c = new URLSearchParams(hash.replace(/^#/, '')).get('c');
  if (!c) return null;
  try {
    const bin = atob(c.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return load(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)), refuse);
  } catch {
    return null;
  }
}
