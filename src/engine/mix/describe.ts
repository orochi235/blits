import type { Anchor, Outline, OutlineLane, OutlineVoice, Placement, Query } from '../../types.js';
import { type CueLayer, cueLayer, cueLayerEnd } from '../time/cue-layer.js';
import type { Voice } from '../voice/voice.js';
import type { Mixer } from './mixer.js';

const PARTS = ['enter', 'active', 'exit'] as const;

function copyQuery(query: string | Query): string | Query {
  if (typeof query === 'string') return query;
  const { score, name, tag, writes, resolver } = query;
  return {
    ...(score === undefined ? {} : { score }),
    ...(name === undefined ? {} : { name }),
    ...(tag === undefined ? {} : { tag }),
    ...(writes === undefined ? {} : { writes }),
    ...(resolver === undefined ? {} : { resolver }),
  };
}

function copyAnchor(anchor: Anchor): Anchor;
function copyAnchor(anchor: number | Anchor): number | Anchor;
function copyAnchor(anchor: number | Anchor): number | Anchor {
  if (typeof anchor === 'number') return anchor;
  if (anchor.all !== undefined)
    return { all: Array.from(anchor.all, (member) => copyAnchor(member)) };
  if (anchor.any !== undefined)
    return { any: Array.from(anchor.any, (member) => copyAnchor(member)) };
  const { by } = anchor;
  const offset = by === undefined ? {} : { by };
  if (anchor.of !== undefined) return { of: copyQuery(anchor.of), mark: anchor.mark, ...offset };
  if (anchor.after !== undefined) return { after: copyQuery(anchor.after), ...offset };
  if (anchor.with !== undefined) return { with: copyQuery(anchor.with), ...offset };
  return { before: copyQuery(anchor.before), ...offset };
}

function copyPlacement(placement: Placement): Placement {
  const { start, in: fadeIn, out, end } = placement;
  return {
    ...(start === undefined ? {} : { start: copyAnchor(start) }),
    ...(fadeIn === undefined ? {} : { in: copyAnchor(fadeIn) }),
    ...(out === undefined ? {} : { out: copyAnchor(out) }),
    ...(end === undefined || cueLayerEnd(end) ? {} : { end: copyAnchor(end) }),
  };
}

function kindOf<I, O>(voice: Voice<I, O>): OutlineVoice['kind'] {
  if (voice.holding === null) return 'voice';
  if (voice.fitting !== null) return 'span';
  return voice.arc !== null ? 'arc' : 'owner';
}

/** Whether the voice runs on a lane, as the lanes last decided it. */
function laneOf<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): OutlineLane {
  if (mix.lanes === null) return { on: false, why: 'mix' };
  const decision = voice.laneDecision;
  return decision === true ? { on: true } : { on: false, why: decision ?? 'new' };
}

function outlineOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  layers: ReadonlyMap<symbol, number>,
): OutlineVoice {
  const { spec } = voice;
  const earliest = voice.owner?.fitting != null ? spec.earliest : undefined;
  const writes = new Set(voice.patch.writes as readonly string[]);
  const end = spec.anchor?.end;
  const endLayers = cueLayerEnd(end)
    ? end.all.flatMap(({ after }) => {
        const token = after[cueLayer];
        const id = token === undefined ? undefined : layers.get(token);
        return id === undefined ? [] : [id];
      })
    : undefined;
  return {
    id: voice.id,
    name: spec.name,
    kind: kindOf(voice),
    owner: voice.owner?.id,
    part: voice.part < 0 ? undefined : PARTS[voice.part],
    state: voice.state,
    writes: (mix.names as string[]).filter((n) => writes.has(n)),
    role: spec.role,
    weight:
      voice.blend !== null ? 'blend' : typeof spec.weight === 'function' ? 'signal' : voice.weight,
    stagger: spec.stagger !== undefined,
    target: spec.target !== undefined || spec.subjects !== undefined,
    score: spec.score,
    tags: [...(spec.tags ?? [])],
    anchor: spec.anchor === undefined ? undefined : copyPlacement(spec.anchor),
    ...(endLayers === undefined ? {} : { endLayers }),
    ...(earliest === undefined ? {} : { earliest: copyAnchor(earliest) }),
    marks: spec.marks === undefined ? undefined : { ...spec.marks },
    lane: laneOf(mix, voice),
  };
}

/** What `mix.describe()` returns. */
export function describe<I, O>(mix: Mixer<I, O>): Outline {
  const layers = new Map<symbol, number>();
  for (const voices of [mix.cued, mix.gone])
    for (const v of voices) {
      const token = (v.spec as CueLayer)[cueLayer];
      if (token !== undefined) layers.set(token, v.id);
    }
  for (const v of mix.departed.all) {
    const token = v[cueLayer];
    if (token !== undefined) layers.set(token, v.id);
  }
  return {
    name: mix.name,
    channels: mix.names.map((name, i) => ({
      name: name as string,
      kind: mix.channels[i]?.kind,
    })),
    voices: mix.cued.filter((v) => v.state !== 'done').map((v) => outlineOf(mix, v, layers)),
  };
}
