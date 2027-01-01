import { ControlPanel, interstellarTheme, resolveConfigSchema } from '@weasel-js/labkit';
import { ThemeProvider } from '@weasel-js/theme/react';
import '@weasel-js/labkit/styles.css';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { isStageClick, toggleOnClick } from './click';
import { coursesOver, scenePair, tracksOf } from './courses';
import { createFrameStore, type FrameStore, useFrame } from './frameStore';
import {
  useDark,
  useFocused,
  usePixelRatio,
  useReducedMotion,
  useVisible,
  useWidth,
} from './hooks';
import { type Ink, readInk } from './ink';
import { Ledger } from './Ledger';
import { type Players, usePlayers } from './players';
import { REPEATS, type Repeat } from './playhead';
import { usePref } from './prefs';
import type { Frame, Scene } from './scene';
import { useSettle } from './settle';
import { onSpace } from './space';
import { Timeline } from './Timeline';
import { onIn } from './voice-switches';

type Schema<C> = { defaults(): C } & Parameters<typeof resolveConfigSchema>[0];

type ControlSchema<C> =
  | { schema?: Schema<C>; schemaFor?: never }
  | { schema: Schema<C>; schemaFor(config: C): Schema<C> };

export type ExplainerProps<I, O, C> = ControlSchema<C> & {
  /** Builds the scene from the current config. Called again whenever a control moves. */
  scene: (config: C) => Scene<I, O, C>;
  /** A control that changes which subject the ledger reads on the current run. */
  ledgerView?: { key: keyof C; subject(subjects: I[], config: C): I };
  /** Applies constraints shared by several controls after a panel edit. */
  normalize?(config: C, edited: string): C;
  /** Explainer ms one play-through lasts before it repeats, or that worked out from the config. */
  duration: number | ((config: C) => number);
  /** Stage height as a fraction of its width, up to `MAX_STAGE_H`. */
  aspect?: number;
  /** Minimum height in pixels for a stage with fixed-height rows. */
  minHeight?: number;
  /** The drawing consults played weights or historical projections during a focus fade. */
  drawAtPlayedGain?: boolean;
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
};

export interface Toggle<C> {
  name: string;
  color: string;
  /** The boolean setting that says whether the voice starts on. */
  key: { [K in keyof C]-?: C[K] extends boolean ? K : never }[keyof C] & string;
}

export interface Size {
  w: number;
  h: number;
}

/** Where a viewer's choice to show or hide every explainer's tracks is kept. */
const TRACKS_KEY = 'blits-explainer-tracks';
/** Where a viewer's choice of how every explainer repeats is kept. */
const REPEAT_KEY = 'blits-explainer-repeat';

const REPEAT_SHOWN: Record<Repeat, { label: string; title: string }> = {
  boomerang: { label: '⇄ Boomerang', title: 'Plays to the end, then back' },
  loop: { label: '↻ Loop', title: 'Plays to the end, then starts over' },
  once: { label: '→ Once', title: 'Plays to the end, then stops' },
};

const openOf = (kept: string | null): boolean => kept !== 'closed';
const keptOpen = (open: boolean): string => (open ? 'open' : 'closed');
const repeatOf = (kept: string | null): Repeat => REPEATS.find((r) => r === kept) ?? 'boomerang';

/** A frame, the players that made it, and the time they made it at. */
interface Shown<I, O, C> {
  by: Players<I, O, C>;
  f: Frame<I, O>;
  other?: Frame<I, O>;
  t: number;
  view: Frame<I, O>;
  twinView?: Frame<I, O>;
  focus: number;
  config: C;
}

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
  schemaFor,
  ledgerView,
  normalize,
  duration: length,
  aspect = 0.4,
  minHeight,
  drawAtPlayedGain,
  draw,
  format,
  caption,
  pick,
  toggles,
  twin,
  names,
}: ExplainerProps<I, O, C>) {
  const s = (schema ?? noConfig) as Schema<C>;
  const [{ config, run }, edit] = useState(() => {
    const config = s.defaults();
    return { config, run: config };
  });
  const setConfig = (change: Partial<C>, path?: string) => {
    edit(({ config, run }) => {
      const next = { ...config, ...change };
      const changed = path === undefined ? next : (normalize?.(next, path) ?? next);
      const viewOnly =
        ledgerView &&
        Object.keys(changed as object).every((key) => {
          const field = key as keyof C;
          return field === ledgerView.key || Object.is(changed[field], config[field]);
        });
      return { config: changed, run: viewOnly ? run : changed };
    });
  };
  const controls = useMemo(() => {
    const current = schemaFor?.(config) ?? schema;
    return current
      ? {
          resolved: resolveConfigSchema(current),
          fields: Object.keys(current.defaults() as object),
        }
      : null;
  }, [schemaFor, config, schema]);
  const { built, preview } = useMemo(() => scenePair(scene, run), [scene, run]);
  const duration = typeof length === 'function' ? length(run) : length;
  const page = document.title.replace(/^blits: /, '');
  const name = useMemo(() => {
    const voices = built.voices(run).map((v) => v.name);
    const own = names?.main ?? voices.join(', ');
    return own ? `${page}: ${own}` : page;
  }, [page, names?.main, built, run]);
  const players = usePlayers(
    built,
    run,
    duration,
    { main: name, twin: `${page}: ${names?.twin ?? 'twin'}` },
    twin,
    toggles,
  );
  // The frame shown, with the players that made it, so it is drawn with their scene and config.
  // Kept out of React state, so a frame renders only what shows it.
  const [store] = useState(() => createFrameStore<Shown<I, O, C>>());
  const isOn = (g: Toggle<C>, frame: Frame<I, O> | undefined) =>
    (frame && onIn(frame, g.name)) ?? Boolean(config[g.key]);
  // The names of the voices off in the frame shown, as one string, so a frame that switches none
  // renders nothing.
  const off = useSyncExternalStore(store.subscribe, () => {
    const frame = store.get()?.f;
    let names = '';
    for (const g of toggles ?? []) if (!isOn(g, frame)) names += `${g.name}\n`;
    return names;
  });
  const viewValue = ledgerView ? config[ledgerView.key] : undefined;
  const viewConfig = useMemo(
    () => (ledgerView ? { ...run, [ledgerView.key]: viewValue } : run),
    [run, ledgerView, viewValue],
  );
  const courses = useMemo(
    () =>
      coursesOver(
        preview,
        run,
        duration,
        `${name}: tracks`,
        ledgerView && ((subjects) => ledgerView.subject(subjects, viewConfig)),
      ),
    [preview, run, duration, name, ledgerView, viewConfig],
  );
  const tracks = useMemo(
    () => tracksOf(preview, run, duration, courses, new Set(off.split('\n'))),
    [preview, run, duration, courses, off],
  );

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
  // The time last shown, which a new config's players start from.
  const at = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = useWidth(canvas, aspect, minHeight);
  const visible = useVisible(canvas);
  const focused = useFocused();
  // Leaving the window, it settles to rest over the frame it stopped on, and rises from it.
  const shown = useSettle(`${name}: settle`, playing && visible && !focused);

  const gain = useRef(shown);
  const select = useRef({ ledgerView, config: viewConfig, run });
  const selected = useRef<{ by: Players<I, O, C>; focus: number; config: C } | null>(null);
  const display = useCallback(
    (by: Players<I, O, C>, f: Frame<I, O>, other: Frame<I, O> | undefined): Shown<I, O, C> => {
      let raw = f;
      if (selected.current?.by !== by) {
        const { ledgerView, config, run } = select.current;
        const ledger = by.scene.ledger;
        const subject =
          ledgerView && ledger
            ? ledgerView.subject(f.subjects, config)
            : ledger?.subject(f.subjects);
        if (ledger && ledgerView) raw = by.main.setLedgerSubject(f, subject as I);
        selected.current = {
          by,
          focus: ledger ? f.subjects.indexOf(subject as I) : -1,
          config:
            ledgerView && by.config !== run
              ? { ...by.config, [ledgerView.key]: config[ledgerView.key] }
              : ledgerView
                ? config
                : by.config,
        };
      }
      return {
        by,
        f: raw,
        other,
        t: by.head.t,
        view: by.main.settled(raw, gain.current),
        twinView: other && by.twin?.settled(other, gain.current),
        focus: selected.current.focus,
        config: selected.current.config,
      };
    },
    [],
  );
  useEffect(() => {
    gain.current = shown;
    if (select.current.config !== viewConfig || select.current.ledgerView !== ledgerView) {
      select.current = { ledgerView, config: viewConfig, run };
      selected.current = null;
    }
    store.update((current) =>
      current?.by === players ? display(current.by, current.f, current.other) : current,
    );
  }, [shown, players, store, display, ledgerView, viewConfig, run]);

  // Set by whatever chose the time, never from an effect: a per-frame setState in an effect chains
  // each commit into the next, which React logs under load as "Maximum update depth exceeded".
  const show = useCallback(
    (by: Players<I, O, C>, f: Frame<I, O>, other?: Frame<I, O>) => {
      at.current = by.head.t;
      store.set(display(by, f, other ?? by.twin?.seek(by.head.t)));
    },
    [store, display],
  );
  useEffect(() => {
    if (!players) return;
    const { frame, other } = players.start();
    show(players, frame, other);
  }, [players, show]);

  useEffect(() => {
    if (!players || !playing || !visible || !focused) return;
    const { head } = players;
    let id = requestAnimationFrame(function tick(now) {
      const { frame, ended } = head.sync(now, repeat);
      show(players, frame, players.twin?.sync(now, repeat).frame);
      if (ended) {
        setPlaying(false);
        return;
      }
      id = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(id);
      head.pause();
      players.twin?.pause();
    };
  }, [players, playing, visible, focused, repeat, show]);

  useEffect(() => {
    if (!players) return;
    const wake = () => setPlaying(true);
    const main = players.head.onWoken(wake);
    const twin = players.twin?.onWoken(wake);
    return () => {
      main();
      twin?.();
    };
  }, [players]);

  // When the frame loop is suspended, publish a debugger seek on the next frame.
  useEffect(() => {
    if (!players || (playing && visible && focused)) return;
    let id = 0;
    const look = () => {
      id = 0;
      const f = players.head.moved();
      const other = players.twin?.moved();
      if (!f && !other) return;
      if (f) at.current = players.head.t;
      store.update((current) =>
        current?.by === players
          ? display(players, f ?? current.f, other ?? current.other)
          : current,
      );
    };
    const request = () => {
      if (id === 0) id = requestAnimationFrame(look);
    };
    // Once now, for a move made while it was still playing or out of sight.
    request();
    const offs = [players.head.onSought(request), players.twin?.onSought(request)];
    return () => {
      for (const off of offs) off?.();
      cancelAnimationFrame(id);
    };
  }, [players, playing, visible, focused, store, display]);

  const dark = useDark();
  const ratio = usePixelRatio();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `dark` changes the colors `readInk` reads.
  const paint = useCallback(() => {
    const el = canvas.current;
    const frame = store.get();
    if (!frame || !el || size.w === 0) return;
    el.width = Math.round(size.w * ratio);
    el.height = Math.round(size.h * ratio);
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const ink = readInk(el);
    if (drawAtPlayedGain && frame.view.fade !== undefined) {
      frame.by.main.atPlayedGain(() =>
        draw(ctx, frame.view, size, ink, frame.config, frame.twinView),
      );
    } else {
      draw(ctx, frame.view, size, ink, frame.config, frame.twinView);
    }
  }, [store, size, draw, drawAtPlayedGain, dark, ratio]);
  useEffect(() => {
    paint();
    return store.subscribe(paint);
  }, [store, paint]);

  // Paused by the window losing focus reads as paused, though it plays again on its own when focus returns.
  const running = playing && focused;
  const playPause = () => {
    // Played once to the end, Play starts it over.
    if (!running && repeat === 'once' && at.current >= duration && players)
      show(players, players.head.seek(0));
    setPlaying(!running);
  };
  const latest = useRef(playPause);
  latest.current = playPause;
  const figure = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = figure.current;
    if (el === null) return;
    const toggle = () => latest.current();
    const stage = el.querySelector<HTMLElement>('.explainer-stage');
    if (stage === null) return;
    const unclick = toggleOnClick(stage, toggle);
    const unspace = onSpace({ el: stage, toggle });
    return () => {
      unspace();
      unclick();
    };
  }, []);
  const toggled = new Set<string>(toggles?.map((g) => g.key));
  const panel = controls?.fields.some((key) => !toggled.has(key)) ? controls.resolved : null;
  return (
    <figure
      className="explainer"
      ref={figure}
      data-mix={name}
      data-twin-mix={twin ? `${page}: ${names?.twin ?? 'twin'}` : undefined}
    >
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
          data-clicks={pick ? '' : undefined}
          onClick={
            pick &&
            ((e) => {
              if (!isStageClick(e.nativeEvent, e.currentTarget)) return;
              const r = e.currentTarget.getBoundingClientRect();
              const change = pick(e.clientX - r.left, e.clientY - r.top, size, config);
              if (change) setConfig(change);
            })
          }
        />
      </div>
      <Shows store={store}>
        {(frame) => (
          <Timeline
            open={open}
            duration={duration}
            t={frame?.t ?? 0}
            tracks={tracks}
            seek={(to) => {
              setPlaying(false);
              if (players) show(players, players.head.seek(to(at.current)));
            }}
          />
        )}
      </Shows>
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
        <Shows store={store}>
          {(frame) => (
            <output className="explainer-time">
              {((frame?.t ?? 0) / 1000).toFixed(2).padStart(5, ' ')} s
            </output>
          )}
        </Shows>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
      <div className="explainer-panels">
        <Shows store={store}>
          {(frame) => {
            const ledger = frame?.by.scene.ledger;
            if (!frame || !ledger) return null;
            return (
              <Ledger
                frame={frame.view}
                channels={ledger.channels}
                focus={frame.focus}
                format={format}
                toggles={toggles?.map((g) => ({
                  name: g.name,
                  color: g.color,
                  on: isOn(g, frame.f),
                  set: (on: boolean) => {
                    if (players) show(players, players.head.setVoiceEnabled(g.name, on));
                  },
                }))}
              />
            );
          }}
        </Shows>
        {panel && (
          <div className="explainer-controls">
            <ControlPanel
              schema={panel}
              config={config as Record<string, unknown>}
              setConfig={(path, value) => setConfig({ [path]: value } as Partial<C>, path)}
            />
          </div>
        )}
      </div>
    </figure>
  );
}

/** Renders `children` with the store's frame, alone of the explainer, each time it changes. */
function Shows<T>({
  store,
  children,
}: {
  store: FrameStore<T>;
  children: (frame: T | null) => ReactNode;
}) {
  return children(useFrame(store));
}
