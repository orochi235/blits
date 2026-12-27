import type { Anchor, Outline, OutlineLane, OutlineVoice, Placement, Query } from '../../types.js';
import { anchorOf, type Cued, type Target } from '../time/anchor.js';
import { type CueLayer, cueLayer, cueLayersOf } from '../time/cue-layer.js';
import { endLengthOf } from '../time/place.js';
import type { Voice } from '../voice/voice.js';
import { writesChannel } from '../voice/writes.js';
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

/** A time as the host wrote it, with every query in it copied. */
function copyTime(at: number | Target): number | Anchor {
  return typeof at === 'number' ? at : anchorOf(copyTarget(at));
}

function copyTarget(t: Target): Target {
  return t.form === 'all' || t.form === 'any'
    ? { form: t.form, members: t.members.map(copyTarget) }
    : { ...t, query: copyQuery(t.query) };
}

/**
 * Where the engine places a voice, from its whole spec: a `start` beside an anchored end is part of
 * it, and an end that stands in for layers or a length is left to `endLayers` or `endLength`.
 */
function placementOf<I, O>(spec: Cued<I, O>): Placement | undefined {
  const { anchor } = spec;
  if (anchor === undefined) return undefined;
  const { in: fadeIn, out, end } = anchor;
  const start = anchor.start ?? (fadeIn === undefined ? spec.start : undefined);
  const standsIn = cueLayersOf(end) !== undefined || endLengthOf(anchor) !== undefined;
  return {
    ...(start === undefined ? {} : { start: copyTime(start) }),
    ...(fadeIn === undefined ? {} : { in: copyTime(fadeIn) }),
    ...(out === undefined ? {} : { out: copyTime(out) }),
    ...(end === undefined || standsIn ? {} : { end: copyTime(end) }),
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
  const { writes } = voice.patch;
  const endLayers = cueLayersOf(spec.anchor?.end)?.flatMap((token) => {
    const id = layers.get(token);
    return id === undefined ? [] : [id];
  });
  const endLength = endLengthOf(spec.anchor);
  return {
    id: voice.id,
    name: spec.name,
    kind: kindOf(voice),
    owner: voice.owner?.id,
    part: voice.part < 0 ? undefined : PARTS[voice.part],
    state: voice.state,
    writes: (mix.names as string[]).filter((n) => writesChannel(writes, n)),
    // A blend folds under a key of its own, not under the role its members' specs were given.
    role: voice.blend === null ? spec.role : undefined,
    blend: voice.blend?.of.id,
    weight:
      voice.blend !== null ? 'blend' : typeof spec.weight === 'function' ? 'signal' : voice.weight,
    stagger: spec.stagger !== undefined,
    target: spec.target !== undefined || spec.subjects !== undefined,
    score: spec.score,
    tags: [...(spec.tags ?? [])],
    anchor: placementOf(spec),
    ...(endLayers === undefined ? {} : { endLayers }),
    ...(endLength === undefined ? {} : { endLength }),
    ...(earliest === undefined ? {} : { earliest: copyTime(earliest) }),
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
