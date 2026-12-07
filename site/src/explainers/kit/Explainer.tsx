import { ControlPanel, interstellarTheme, resolveConfigSchema } from '@weasel-js/labkit';
import { ThemeProvider } from '@weasel-js/theme/react';
import '@weasel-js/labkit/styles.css';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { coursesOver } from './courses';
import { useDark, useFocused, useReducedMotion, useVisible, useWidth } from './hooks';
import { type Ink, readInk } from './ink';
import { Ledger } from './Ledger';
import { Player } from './player';
import { usePref } from './prefs';
import { FRAME, type Frame, type Scene } from './scene';
import { settled, useSettle } from './settle';
import { onSpace } from './space';
import { Timeline, type Track } from './Timeline';

type Schema<C> = { defaults(): C } & Parameters<typeof resolveConfigSchema>[0];

export interface ExplainerProps<I, O, C> {
  /** Builds the scene from the current config. Called again whenever a control moves. */
  scene: (config: C) => Scene<I, O, C>;
  schema?: Schema<C>;
  /** Explainer ms one play-through lasts before it repeats, or that worked out from the config. */
  duration: number | ((config: C) => number);
  /** Stage height as a fraction of its width, up to `MAX_STAGE_H`. */
  aspect?: number;
  draw(
    ctx: CanvasRenderingContext2D,
    frame: Frame<I, O>,
    size: Size,
    ink: Ink,
    config: C,
    twin?: Frame<I, O>,
  ): void;
  /** A second scene played on the same clock, for a side-by-side; its frame reaches `draw` as `twin`. */
  twin?: (config: C) => Scene<I, O, C>;
  /**
   * What a debugger lists the mix as, after the page's title; by default the names of its voices.
   * `twin` names the twin's mix.
   */
  names?: { main?: string; twin?: string };
  /** How the ledger prints one channel's value. Numbers default to three decimals. */
  format?: Partial<Record<string, (v: unknown) => ReactNode>>;
  /** A line under the stage saying what to look at. */
  caption?: ReactNode;
  /** What a click on the stage changes in the config, given where it landed; nothing for undefined. */
  pick?(x: number, y: number, size: Size, config: C): Partial<C> | undefined;
  /** Voices the ledger lists playing or not, each switched by a checkbox on its row for a boolean config key. */
  toggles?: readonly Toggle<C>[];
}

export interface Toggle<C> {
  name: string;
  color: string;
  key: keyof C & string;
}

export interface Size {
  w: number;
  h: number;
}

/** Where a viewer's choice to show or hide every explainer's tracks is kept. */
const TRACKS_KEY = 'blits-explainer-tracks';
/** Where a viewer's choice of how every explainer repeats is kept. */
const REPEAT_KEY = 'blits-explainer-repeat';

/** At the end, play back to the start, start over from it, or stop there. */
type Repeat = 'boomerang' | 'loop' | 'once';
const REPEATS: readonly Repeat[] = ['boomerang', 'loop', 'once'];
const REPEAT_SHOWN: Record<Repeat, { label: string; title: string }> = {
  boomerang: { label: '⇄ Boomerang', title: 'Plays to the end, then back' },
  loop: { label: '↻ Loop', title: 'Plays to the end, then starts over' },
  once: { label: '→ Once', title: 'Plays to the end, then stops' },
};

const openOf = (kept: string | null): boolean => kept !== 'closed';
const keptOpen = (open: boolean): string => (open ? 'open' : 'closed');
const repeatOf = (kept: string | null): Repeat => REPEATS.find((r) => r === kept) ?? 'boomerang';

const noConfig = { defaults: () => ({}) } as unknown as Schema<never>;

export function Explainer<I, O, C>(props: ExplainerProps<I, O, C>) {
  return (
    <ThemeProvider theme={interstellarTheme} selection={{ mode: 'auto' }}>
      <ExplainerBody {...props} />
    </ThemeProvider>
  );
}

function ExplainerBody<I, O, C>({
  scene,
  schema,
  duration: length,
  aspect = 0.4,
  draw,
  format,
  caption,
  pick,
  toggles,
  twin,
  names,
}: ExplainerProps<I, O, C>) {
  const s = (schema ?? noConfig) as Schema<C>;
  const resolved = useMemo(() => (schema ? resolveConfigSchema(schema) : null), [schema]);
  const [config, setConfig] = useState<C>(() => s.defaults());
  const built = useMemo(() => scene(config), [scene, config]);
  const duration = typeof length === 'function' ? length(config) : length;
  const page = document.title.replace(/^blits: /, '');
  const name = useMemo(() => {
    const voices = built.voices(config).map((v) => v.name);
    const own = names?.main ?? voices.join(', ');
    return own ? `${page}: ${own}` : page;
  }, [page, names?.main, built, config]);
  const player = useMemo(
    () => new Player(built, config, { name, duration }),
    [built, config, name, duration],
  );
  useEffect(() => () => player.close(), [player]);
  const second = useMemo(() => {
    if (!twin) return null;
    return new Player(twin(config), config, {
      name: `${page}: ${names?.twin ?? 'twin'}`,
      duration,
    });
  }, [page, names?.twin, twin, config, duration]);
  useEffect(() => () => second?.close(), [second]);
  const tracks = useMemo(() => {
    const courses = coursesOver(built, config, duration, `${name}: tracks`);
    const voices = built.voices(config);
    // A scene that cues its voices from events still needs something to scrub along.
    if (voices.length === 0) return [{ name: '', color: '', at: [0, duration], weights: [1, 1] }];
    const byTrack = new Map<string, Track>();
    voices.forEach((v, i) => {
      const course = courses[i] ?? { at: [], weights: [] };
      const key = v.spec.track ?? v.name;
      const held = byTrack.get(key);
      if (!held) {
        byTrack.set(key, { name: key, color: v.color, ...course });
        return;
      }
      // Voices sharing a track show as one: the larger weight at each time, and no channel line,
      // since that line belongs to one voice.
      byTrack.set(key, {
        name: key,
        color: held.color,
        at: held.at,
        weights: held.weights.map((w, k) => Math.max(w, course.weights[k] ?? 0)),
      });
    });
    return [...byTrack.values()];
  }, [built, config, duration, name]);

  const [open, setOpen] = usePref(TRACKS_KEY, openOf, keptOpen);
  const toggle = () => setOpen(!open);
  const [repeat, setRepeat] = usePref(REPEAT_KEY, repeatOf, String);
  const flip = () =>
    setRepeat(REPEATS[(REPEATS.indexOf(repeat) + 1) % REPEATS.length] ?? 'boomerang');

  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(!reduced);
  // Asking for reduced motion stops one playing; it plays again only when asked to.
  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);
  const [t, setT] = useState(0);
  const way = useRef<1 | -1>(1);
  // The time as of the last render, which the frame loop steps from.
  const at = useRef(t);
  at.current = t;
  const [frame, setFrame] = useState<Frame<I, O> | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = useWidth(canvas, aspect);
  const visible = useVisible(canvas);
  const focused = useFocused();
  // Leaving the window, it settles to rest over the frame it stopped on, and rises from it.
  const shown = useSettle(`${name}: settle`, playing && visible && !focused);

  // Set by whatever chose the time, never from an effect: a per-frame setState in an effect chains
  // each commit into the next, which React logs under load as "Maximum update depth exceeded".
  const show = useCallback(
    (to: number, playing = false) => {
      const f = player.at(to, playing);
      // The mix was elsewhere, held or moved by a debugger, and the player followed it. The time into
      // the frame stays, or a mix followed every frame (a rate a debugger set) syncs only on some.
      const on = Math.floor(to / FRAME + 1e-6) * FRAME;
      const next =
        Math.abs(f.t - on) > 1e-6 ? f.t + Math.min(Math.max(0, to - on), FRAME * 0.99) : to;
      at.current = next;
      setT(next);
      setFrame(f);
    },
    [player],
  );
  useEffect(() => show(at.current), [show]);

  useEffect(() => {
    if (!playing || !visible || !focused) return;
    let last = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      const dt = Math.min(now - last, 100);
      last = now;
      if (repeat !== 'boomerang') way.current = 1;
      let next = at.current + dt * way.current;
      if (next >= duration && repeat === 'once') {
        show(duration, true);
        setPlaying(false);
        return;
      }
      if (next >= duration && repeat === 'loop') next %= duration;
      else if (next >= duration) {
        way.current = -1;
        next = Math.max(0, 2 * duration - next);
      } else if (next <= 0) {
        way.current = 1;
        next = Math.min(duration, -next);
      }
      show(next, true);
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [playing, visible, focused, duration, repeat, show]);

  useEffect(() => player.onWoken(() => setPlaying(true)), [player]);

  // Paused, nothing plays a frame, so a debugger moving the mix is looked for once a frame instead.
  useEffect(() => {
    if (playing || !visible) return;
    let id = requestAnimationFrame(function look() {
      const f = player.moved();
      if (f) {
        at.current = f.t;
        setT(f.t);
        setFrame(f);
      }
      id = requestAnimationFrame(look);
    });
    return () => cancelAnimationFrame(id);
  }, [player, playing, visible]);

  const dark = useDark();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `dark` changes the colors `readInk` reads.
  useEffect(() => {
    const f = frame;
    const el = canvas.current;
    if (!f || !el || size.w === 0) return;
    const ratio = window.devicePixelRatio || 1;
    el.width = Math.round(size.w * ratio);
    el.height = Math.round(size.h * ratio);
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const other = second?.at(f.t);
    const off = built.options?.(config).band?.off;
    draw(
      ctx,
      settled(built.kit, f, shown, off),
      size,
      readInk(el),
      config,
      other && settled(built.kit, other, shown, off),
    );
  }, [frame, second, size, draw, config, built, shown, dark]);

  // Paused by the window losing focus reads as paused, though it plays again on its own when focus returns.
  const running = playing && focused;
  const playPause = () => {
    // Played once to the end, Play starts it over.
    if (!running && repeat === 'once' && at.current >= duration) show(0);
    setPlaying(!running);
  };
  const latest = useRef(playPause);
  latest.current = playPause;
  const figure = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = figure.current;
    return el === null ? undefined : onSpace({ el, toggle: () => latest.current() });
  }, []);
  const ledger = built.ledger;
  const toggled = new Set<string>(toggles?.map((g) => g.key));
  const panel = resolved && Object.keys(s.defaults() as object).some((k) => !toggled.has(k));
  return (
    <figure className="explainer" ref={figure}>
      <div className="explainer-stage">
        <button
          type="button"
          className="stage-control"
          data-glyph={running || playing ? 'pause' : 'play'}
          onClick={playPause}
        >
          {running ? 'Pause' : playing ? 'Paused — focus to resume' : 'Play'}
        </button>
        <canvas
          ref={canvas}
          className={pick ? 'pickable' : undefined}
          onClick={
            pick &&
            ((e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const change = pick(e.clientX - r.left, e.clientY - r.top, size, config);
              if (change) setConfig((c) => ({ ...c, ...change }));
            })
          }
        />
      </div>
      <Timeline
        open={open}
        duration={duration}
        t={t}
        tracks={tracks}
        seek={(to) => {
          setPlaying(false);
          show(to(at.current));
        }}
      />
      <div className="explainer-transport">
        <button type="button" className="tracks-toggle" aria-expanded={open} onClick={toggle}>
          {open ? 'Hide tracks' : 'Show tracks'}
        </button>
        <button
          type="button"
          className="repeat-toggle"
          title={REPEAT_SHOWN[repeat].title}
          onClick={flip}
        >
          {REPEAT_SHOWN[repeat].label}
        </button>
        <output className="explainer-time">{(t / 1000).toFixed(2).padStart(5, ' ')} s</output>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
      <div className="explainer-panels">
        {ledger && frame && (
          <Ledger
            frame={frame}
            channels={ledger.channels}
            focus={frame.subjects.indexOf(ledger.subject(frame.subjects))}
            format={format}
            toggles={toggles?.map((g) => ({
              name: g.name,
              color: g.color,
              on: Boolean(config[g.key]),
              set: (on: boolean) => setConfig((c) => ({ ...c, [g.key]: on })),
            }))}
          />
        )}
        {panel && (
          <div className="explainer-controls">
            <ControlPanel
              schema={resolved}
              config={config as Record<string, unknown>}
              setConfig={(path, value) => setConfig((c) => ({ ...c, [path]: value }) as C)}
            />
          </div>
        )}
      </div>
    </figure>
  );
}
