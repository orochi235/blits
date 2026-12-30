import { type Kit, passAt, passesOf, phaseAt } from '@msb235/blits';
import {
  isMotion,
  type Motion,
  type MotionOption,
  type PatchSource,
  periodOf,
  type Voice,
} from '@pg/blits/composition';
import { withKey } from '@pg/blits/keyed';
import {
  editingPeriod,
  heldChannels,
  isDisplayKey,
  seedEmptyTracks,
  stopOfKey,
  stopsOf,
  tracksOf,
} from '@pg/blits/keys';
import { CHANNELS, type ChannelName, type Mixed } from '@pg/blits/kit';
import { type FieldError, fallbackOf, OPTIONS } from '@pg/blits/spec';
import { CodePane } from '@pg/widgets/CodePane';
import type { SampledTrack } from '@weasel-js/animator';
import { ControlPanel, f, type LeafRenderer, resolveConfigSchema } from '@weasel-js/labkit';
import { Timeline } from '@weasel-js/ui';
import { type CSSProperties, useMemo, useState } from 'react';
import type { SampledPlayhead } from '../../../../src/engine/voice/handle';
import s from './App.module.css';
import { ChannelTiming } from './ChannelTiming';
import { docOf } from './docs';
import { useBurst, useDraft } from './drafting';
import { EaseField, easeName } from './EaseField';
import { KeyEditor } from './KeyEditor';
import m from './PatchLive.module.css';
import { ExprRow, Row } from './SpecFields';
import { depthRenderers, waveConfig, waveNodes, writtenWave } from './WaveFields';

type Kind = PatchSource['kind'];

const KINDS: readonly Kind[] = ['keys', 'fn', 'wave', 'spring', 'glide', 'tween'];
const MOTIONS: readonly Motion['kind'][] = ['spring', 'glide', 'tween'];

/** Errors on the patch as a whole, which no single field shows; so are errors on options it has no field for. */
const WHOLE = new Set(['patch', 'stops', 'writes', 'opts']);

/** `mine`'s errors that `PatchPanel` lists above its fields, for patch `p`. */
export function wholeErrors(mine: readonly FieldError[], p: PatchSource): FieldError[] {
  const shown = isMotion(p) ? OPTIONS[p.kind] : [];
  return mine.filter(
    (e) =>
      WHOLE.has(e.field) ||
      e.field.startsWith('wave.') ||
      (e.field.startsWith('opts.') && !shown.includes(e.field.slice('opts.'.length))),
  );
}

/**
 * Where a voice whose clock reads `elapsed` is in its patch of `period`, so the keys timeline
 * follows its seek, owner, span placement, loop count and direction. A voice done (NaN) rests at
 * the end it played to.
 */
export function phaseOf(
  elapsed: number | undefined,
  period: number,
  rate: number,
  loop?: Voice['loop'],
  playhead?: SampledPlayhead,
): number {
  if (!(period > 0) || elapsed === undefined) return 0;
  const passes = passesOf(loop);
  if (Number.isNaN(elapsed))
    return rate < 0 ? 0 : period * (Number.isFinite(passes) ? passes % 1 || 1 : 1);
  return period * phaseAt(visibleClock(elapsed, playhead), period, passes);
}

function visibleClock(elapsed: number, playhead: SampledPlayhead | undefined): number {
  if (playhead && Number.isFinite(playhead.elapsed)) return playhead.elapsed;
  return playhead?.beginless ? elapsed : Math.max(0, elapsed);
}

/** Seek within the current pass, staying on its side of a boundary shared with another pass. */
export function elapsedForPhase(
  phase: number,
  elapsed: number | undefined,
  period: number,
  rate: number,
  loop: Voice['loop'],
  playhead?: SampledPlayhead,
): number {
  if (!(period > 0)) return 0;
  const passes = passesOf(loop);
  const where = visibleClock(
    elapsed !== undefined && Number.isFinite(elapsed) ? elapsed : 0,
    playhead,
  );
  const pass = passAt(where, period, passes);
  const start = pass * period;
  const span = passes * period;
  const end = Math.min((pass + 1) * period, span);
  const at = Math.min(start + Math.max(0, phase), end);
  const step = Math.max(Number.MIN_VALUE, Math.abs(at) * Number.EPSILON);
  const direction = playhead?.direction ?? rate;
  if (at === end && (end < span || (direction >= 0 && !playhead?.after)))
    return Math.max(start, end - step);
  if (at === 0 && pass === 0 && direction < 0 && !playhead?.before && !playhead?.beginless)
    return Math.min(end, step);
  return at;
}

function blank(kind: Kind): PatchSource {
  if (kind === 'keys')
    return {
      kind,
      period: 1000,
      stops: [
        { at: 0, delta: { scale: 1 } },
        { at: 1, delta: { scale: 1.5 } },
      ],
    };
  if (kind === 'fn')
    return { kind, period: 1000, writes: ['turn'], at: '(phase) => ({ turn: phase * 360 })' };
  if (kind === 'wave')
    return { kind, period: 1000, shape: 'sine', cycles: 1, phase: 0, depth: { scale: 0.25 } };
  if (kind === 'spring')
    return {
      kind,
      channel: 'offset',
      opts: { from: [0, -40], to: [0, 0], stiffness: 170, damping: 26 },
    };
  if (kind === 'glide')
    return { kind, channel: 'offset', opts: { from: [0, 0], velocity: [200, 0], ms: 325 } };
  return { kind, channel: 'offset', opts: { from: [0, 0], to: [40, 0], ms: 600 } };
}

const textOf = (v: MotionOption | undefined) =>
  v === undefined ? '' : typeof v === 'object' && !Array.isArray(v) ? v.code : JSON.stringify(v);

/**
 * A finite number or a list of them stays a literal; anything else is an expression, so one JSON
 * cannot hold, `1e999` among them, is never kept as a literal that saves as `null`.
 */
export function parsed(text: string, option?: string): MotionOption | undefined {
  const t = text.trim();
  if (t === '') return undefined;
  try {
    const v: unknown = JSON.parse(t);
    const numbers = (x: unknown): x is number[] =>
      Array.isArray(x) && x.every((n) => Number.isFinite(n));
    if (Number.isFinite(v) || numbers(v)) return v as number | number[];
    if (option === 'bounds' && Array.isArray(v) && v.length === 2 && numbers(v[0]) && numbers(v[1]))
      return [v[0], v[1]];
  } catch {}
  return { code: t };
}

const MOTION = { path: 'kind', in: MOTIONS } as const;
const isKind = (kind: Kind) => ({ path: 'kind', is: kind });

/** Every patch kind's rows; a kind's own show only while it is picked. */
function schemaOf() {
  const custom = (kind: string) => f.custom<null>(kind, null);
  const period = (min: number) =>
    f.number(1000).label('period').range(min, 1e9).input().step(10).suffix('ms');
  return resolveConfigSchema(
    f.schema({
      kind: f
        .enum<Kind>('keys', KINDS)
        .label('kind')
        .describe('Switching starts a blank patch of that kind.'),
      period: period(1).showIf(isKind('wave')),
      fnPeriod: period(0).showIf({ path: 'kind', in: ['fn', 'keys'] }),
      channel: f.enum<ChannelName>('offset', CHANNELS).label('channel').showIf(MOTION),
      keys: f
        .group({
          timeline: custom('timeline'),
          ease: custom('ease').describe(docOf('KeysOptions.ease') ?? ''),
          timing: custom('timing'),
        })
        .as('fragment')
        .showIf(isKind('keys')),
      fn: f
        .group({
          writes: f
            .group(Object.fromEntries(CHANNELS.map((ch) => [ch, f.boolean(false).label(ch)])))
            .label('writes'),
          at: custom('code'),
          state: custom('code'),
          step: custom('code'),
        })
        .as('fragment')
        .showIf(isKind('fn')),
      wave: waveNodes().showIf(isKind('wave')),
      ...Object.fromEntries(
        MOTIONS.map((kind) => [
          kind,
          f
            .group({
              ...Object.fromEntries(
                OPTIONS[kind].map((k) => [
                  k,
                  custom('expr')
                    .label(k)
                    .describe(docOf(`${kind}.${k}`) ?? ''),
                ]),
              ),
              ...(kind === 'tween'
                ? { ease: custom('ease').describe(docOf('tween.ease') ?? '') }
                : {}),
            })
            .as('fragment')
            .showIf(isKind(kind)),
        ]),
      ),
    }),
  );
}

export interface PatchPanelProps {
  voice: Voice;
  /** The composition's kit, whose rests the fields show. */
  kit: Kit<Mixed>;
  errors: FieldError[];
  /** The voice's clock, its handle's `elapsed`; undefined when it is not cued. */
  elapsed: number | undefined;
  rate?: number;
  playhead?: SampledPlayhead;
  onSeek?(elapsed: number): void;
  onChange(v: Voice): void;
}

export function PatchPanel({
  voice: v,
  kit,
  errors,
  elapsed,
  rate = v.rate,
  playhead,
  onChange,
  onSeek,
}: PatchPanelProps) {
  const p = v.patch;
  const [selectedKey, setSelectedKey] = useState<{ channel: string; index: number } | null>(null);
  const [mode, setMode] = useState<'dope' | 'graph'>('dope');
  const schema = useMemo(schemaOf, []);
  const set = (patch: PatchSource) => onChange({ ...v, patch });
  const burst = useBurst();
  const mine = errors.filter((e) => e.voice === v.id);
  const err = (field: string) => mine.find((e) => e.field === field);
  const whole = wholeErrors(mine, p);
  const period = periodOf(p) ?? 0;
  const phase = phaseOf(elapsed, period, rate, v.loop, playhead);

  const config = {
    kind: p.kind,
    period: isMotion(p) ? 1000 : p.period,
    fnPeriod: p.kind === 'fn' || p.kind === 'keys' ? p.period : 1000,
    channel: isMotion(p) ? p.channel : 'offset',
    fn: {
      writes: Object.fromEntries(
        CHANNELS.map((ch) => [ch, p.kind === 'fn' && p.writes.includes(ch)]),
      ),
    },
    ...(p.kind === 'wave' ? { wave: waveConfig(p) } : {}),
  };

  const setConfig = (path: string, value: unknown) => {
    const [head, ...rest] = path.split('.');
    if (path === 'kind') {
      setSelectedKey(null);
      return set(blank(value as Kind));
    }
    if ((path === 'period' || path === 'fnPeriod') && !isMotion(p)) {
      const min = p.kind === 'wave' ? 1 : 0;
      if (Number.isFinite(value) && (value as number) >= min)
        set({ ...p, period: value as number });
      return;
    }
    if (path === 'channel' && isMotion(p)) return set({ ...p, channel: value as ChannelName });
    if (head === 'fn' && p.kind === 'fn') {
      const ch = rest[1] as ChannelName;
      return set({
        ...p,
        writes: value
          ? CHANNELS.filter((x) => x === ch || p.writes.includes(x))
          : p.writes.filter((x) => x !== ch),
      });
    }
    if (head === 'wave' && p.kind === 'wave') set(writtenWave(p, rest.join('.'), value));
  };
  const draft = useDraft(setConfig);

  const code =
    (field: 'at' | 'state' | 'step', label: string, rows?: number): LeafRenderer =>
    () => {
      if (p.kind !== 'fn') return null;
      const optional = field !== 'at';
      return (
        <div className={m.wide}>
          <CodePane
            label={label}
            rows={rows}
            value={p[field] ?? ''}
            error={err(field)?.error ?? null}
            errorLine={err(field)?.line ?? null}
            onCommit={(x) => set({ ...p, [field]: optional && !x.trim() ? undefined : x })}
          />
        </div>
      );
    };

  const renderers: Record<string, LeafRenderer> = {};
  if (p.kind === 'keys') {
    const tracks = tracksOf(p.stops, p.period, {
      kit,
      ease: p.ease,
      easeBy: p.easeBy,
      delayBy: p.delayBy,
      graph: mode === 'graph',
    });
    const held = heldChannels(p.stops, p.period, p.delayBy);
    const selectedTrack = tracks.findIndex((track) => track.label === selectedKey?.channel);
    const authoredIndexes = tracks.map((track) =>
      track.keys.flatMap((key, i) => (isDisplayKey(key.easing) ? [] : [i])),
    );
    const selectedIndex = authoredIndexes[selectedTrack]?.[selectedKey?.index ?? -1];
    renderers['keys.timeline'] = () => (
      <>
        <div
          className={m.timeline}
          style={{ '--tracks': tracks.length } as CSSProperties}
          data-scrub-disabled={onSeek === undefined || undefined}
          data-held={
            held.length > 0
              ? held.map((ch) => tracks.findIndex((track) => track.label === ch)).join(' ')
              : undefined
          }
          onPointerDownCapture={(e) => {
            // Weasel 2.0 always installs a scrub handler on its ruler. Keep key edits and wheel zoom.
            if (
              !onSeek &&
              e.target instanceof Element &&
              e.target.closest('[data-testid="timeline-ruler"]')
            )
              e.stopPropagation();
          }}
        >
          <Timeline
            tracks={tracks}
            duration={editingPeriod(p.period)}
            playhead={phase}
            mode={mode}
            onModeChange={setMode}
            selection={
              selectedIndex !== undefined
                ? {
                    trackPath: [selectedTrack],
                    keyIndex: selectedIndex,
                  }
                : null
            }
            onSelectionChange={(next) => {
              const track = next && tracks[next.trackPath[0] ?? -1];
              const channel =
                track && next && !isDisplayKey(track.keys[next.keyIndex]?.easing)
                  ? track.label
                  : undefined;
              const index =
                next && authoredIndexes[next.trackPath[0] ?? -1]?.indexOf(next.keyIndex);
              setSelectedKey(channel && index != null && index >= 0 ? { channel, index } : null);
            }}
            onSeek={(t) => onSeek?.(elapsedForPhase(t, elapsed, p.period, rate, v.loop, playhead))}
            renderKeyEditor={(editor) => {
              if (isDisplayKey(editor.key.easing)) return null;
              const stop = stopOfKey(editor.key.easing);
              const channel = editor.track.label as ChannelName;
              const own = p.easeBy?.[channel];
              const shared = stop && Object.keys(stop.delta).filter((ch) => ch !== channel);
              return (
                <KeyEditor
                  editor={editor}
                  curve={
                    stop && {
                      value: stop.ease,
                      description: shared?.length
                        ? `Shared with ${shared.join(', ')} at this stop. Set a channel’s own ease under per channel. It applies where a stop has no ease.`
                        : '',
                      inherit:
                        own === undefined
                          ? `patch (${easeName(p.ease)})`
                          : `${channel} (${easeName(own)})`,
                      onChange: (ease) =>
                        set({
                          ...p,
                          stops: p.stops.map((entry) =>
                            entry === stop ? withKey(entry, 'ease', ease) : entry,
                          ),
                        }),
                    }
                  }
                />
              );
            }}
            onChange={(next) =>
              set({
                ...p,
                stops: stopsOf(
                  seedEmptyTracks(next as SampledTrack<unknown>[], tracks, kit, held),
                  p.period,
                  p.delayBy,
                ),
              })
            }
          />
        </div>
        {held.length > 0 && (
          <p className={m.held}>
            {p.period === 0
              ? 'The period is 0: only the first value plays.'
              : `${held.join(', ')} ${held.length > 1 ? 'wait' : 'waits'} the whole period: the first value holds until the end, and the keys between never play.`}
          </p>
        )}
      </>
    );
    renderers['keys.ease'] = () => (
      <EaseField
        label="ease"
        description={docOf('KeysOptions.ease') ?? ''}
        value={p.ease}
        onChange={(ease) => set(withKey(p, 'ease', ease))}
      />
    );
    renderers['keys.timing'] = () => (
      <div className={m.wide}>
        <ChannelTiming patch={p} onChange={set} />
      </div>
    );
  }
  if (p.kind === 'fn') {
    renderers['fn.at'] = code('at', 'at (phase, s, setting) => delta');
    renderers['fn.state'] = code('state', 'state (s) => initial', 2);
    renderers['fn.step'] = code('step', 'step (state, dt, s, setting) => void', 3);
  }
  if (p.kind === 'wave') Object.assign(renderers, depthRenderers(p, kit, set, burst));
  if (isMotion(p)) {
    for (const k of OPTIONS[p.kind])
      renderers[`${p.kind}.${k}`] = (row) => (
        <Row row={row} wide>
          <ExprRow
            row={row}
            placeholder={
              k === 'to' || k === 'from' || k === 'velocity'
                ? `${JSON.stringify(fallbackOf(p.channel, k, kit))} or (s) => …`
                : k === 'bounds'
                  ? '[min, max] or (s) => [min, max]'
                  : 'default'
            }
            value={textOf(p.opts[k])}
            error={err(`opts.${k}`)?.error ?? null}
            onCommit={(text) => set({ ...p, opts: withKey(p.opts, k, parsed(text, k)) })}
          />
        </Row>
      );
    if (p.kind === 'tween')
      renderers['tween.ease'] = () => (
        <EaseField
          label="ease"
          value={p.ease}
          defaultEase="ease"
          onChange={(ease) => set(withKey(p, 'ease', ease))}
        />
      );
  }

  return (
    <section className={s.panel} aria-label="patch">
      {whole.length > 0 && (
        <ul className={m.errors} role="alert" aria-label="patch errors">
          {whole.map((e) => (
            <li key={e.field}>
              {e.field}: {e.error}
            </li>
          ))}
        </ul>
      )}
      <ControlPanel
        title="patch"
        schema={schema}
        config={config}
        setConfig={setConfig}
        draftConfig={draft}
        renderers={renderers}
        pack="auto"
      />
    </section>
  );
}
