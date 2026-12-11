import { useCallback, useEffect, useRef, useState } from 'react';
import { toggleOnClick } from '../explainers/kit/click';
import { useFocused, useReducedMotion } from '../explainers/kit/hooks';
import { onSpace } from '../explainers/kit/space';
import { failDemo } from '../live/failure';
import { setHeld } from '../live/loop';

/** A file in `src/live/`: draws into `root` and returns a function that stops it and clears up. */
type Run = (root: HTMLElement) => () => void;

const runs = import.meta.glob<Run>(
  [
    '../live/**/*.ts',
    '!../live/**/*.test.ts',
    '!../live/test-*.ts',
    '!../live/failure.ts',
    '!../live/gpu-demo.ts',
  ],
  { import: 'default' },
);

type Loaded = { file: string; run: Run } | { file: string; error: true };

/**
 * Runs one file from `src/live/` while it is on screen, and starts it over from the top when it
 * comes back. With reduced motion asked for, it waits for Play. Pause, or the space bar, holds it
 * where it is.
 */
export default function Live({ of }: { of: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const current = loaded?.file === of ? loaded : null;
  const run = current && 'run' in current ? current.run : null;
  const [permission, setPermission] = useState({ file: of, requested: false });
  if (permission.file !== of) setPermission({ file: of, requested: false });
  const requested = permission.file === of && permission.requested;
  const reduced = useReducedMotion();
  const allowed = requested || !reduced;
  const [visible, setVisible] = useState(false);
  const [round, setRound] = useState(0);
  const [pause, setPause] = useState({ file: of, value: false });
  if (pause.file !== of) setPause({ file: of, value: false });
  const paused = pause.file === of && pause.value;
  const [failedFile, setFailedFile] = useState<string | null>(null);
  const failed = failedFile === of;
  const focused = useFocused();
  const figure = useRef<HTMLElement>(null);

  useEffect(() => {
    let canceled = false;
    const failed = () => {
      if (!canceled) setLoaded({ file: of, error: true });
    };
    const load = runs[`../live/${of}`];
    if (load === undefined) failed();
    else
      void load().then((r) => {
        if (canceled) return;
        if (typeof r === 'function') setLoaded({ file: of, run: r });
        else failed();
      }, failed);
    return () => {
      canceled = true;
    };
  }, [of]);

  useEffect(() => {
    const el = root.current;
    if (el === null) return;
    const seen = new IntersectionObserver((entries) => {
      const latest = entries.at(-1);
      if (latest !== undefined) setVisible(latest.isIntersecting);
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  // Set the hold before initializing a new run.
  useEffect(() => {
    if (root.current !== null) setHeld(root.current, paused);
  }, [paused]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new round or file starts anew
  useEffect(() => {
    const el = root.current;
    if (el === null || run === null || !allowed || !visible) return;
    el.style.removeProperty('min-height');
    el.style.removeProperty('box-sizing');
    let stop: () => void;
    try {
      stop = run(el);
    } catch (error) {
      console.error(error);
      // The stage owns the output from this run, including partial startup output.
      el.replaceChildren();
      stop = failDemo(el, error);
    }
    setFailedFile('failed' in el.dataset ? of : null);
    const watch = new MutationObserver(() => {
      setFailedFile('failed' in el.dataset ? of : null);
    });
    watch.observe(el, { attributes: true, attributeFilter: ['data-failed'] });
    return () => {
      watch.disconnect();
      const height = el.getBoundingClientRect().height;
      if (height > 0) {
        el.style.boxSizing = 'border-box';
        el.style.minHeight = `${height}px`;
      }
      try {
        stop();
      } finally {
        el.replaceChildren();
      }
    };
  }, [of, run, allowed, visible, round]);

  const toggle = useCallback(() => {
    if (run === null || failed) return;
    if (!allowed) {
      setPermission({ file: of, requested: true });
      setPause({ file: of, value: false });
    } else setPause((p) => ({ file: of, value: p.file !== of || !p.value }));
  }, [allowed, failed, of, run]);

  useEffect(() => {
    const el = figure.current;
    if (el === null || run === null || failed) return;
    return onSpace({ el, toggle });
  }, [failed, run, toggle]);

  useEffect(() => {
    const el = root.current;
    if (el === null || run === null || failed) return;
    return toggleOnClick(el, toggle);
  }, [failed, run, toggle]);

  const playing = allowed && !paused && !failed;
  return (
    <figure className="live" ref={figure}>
      <div ref={root} className="live-stage">
        {current && 'error' in current && (
          <p className="live-failed" role="status">
            This demo could not load.
          </p>
        )}
      </div>
      <span className="stage-controls">
        {!failed && (
          <button
            type="button"
            className="stage-control"
            data-glyph={playing ? 'pause' : 'play'}
            aria-disabled={run === null}
            onClick={toggle}
          >
            {playing ? 'Pause' : 'Play'}
          </button>
        )}
        {run !== null && (allowed || failed) && (
          <button
            type="button"
            className="stage-control"
            onClick={() => {
              if (!allowed) setPermission({ file: of, requested: true });
              setPause({ file: of, value: false });
              setRound((n) => n + 1);
            }}
          >
            Run again
          </button>
        )}
        {run !== null && playing && !focused && (
          <span className="stage-hint" role="status">
            Paused — focus to resume
          </span>
        )}
      </span>
    </figure>
  );
}
