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

type Failure = { file: string; round: number; text: string };

type Loaded =
  | { file: string; run: Run }
  | { file: string; error: 'invalid' }
  | { file: string; error: 'download'; attempt: number };

/**
 * Runs one file from `src/live/` while it is on screen, and starts it over from the top when it
 * comes back. With reduced motion asked for, it waits for Play. Pause, or the space bar, holds it
 * where it is.
 */
export default function Live({ of }: { of: string }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLSpanElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  const lastFailure = useRef<Failure | null>(null);
  const [download, setDownload] = useState({ file: of, attempt: 0 });
  if (download.file !== of) setDownload({ file: of, attempt: 0 });
  const attempt = download.file === of ? download.attempt : 0;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const current = loaded?.file === of ? loaded : null;
  const run = current && 'run' in current ? current.run : null;
  const loadError = current && 'error' in current ? current : null;
  const canRetry = loadError?.error === 'download';
  const retrying = loadError?.error === 'download' && loadError.attempt !== attempt;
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
  const [failure, setFailure] = useState<Failure | null>(null);
  const issue = failure?.file === of && failure.round === round ? failure : null;
  const failed = issue !== null;
  const focused = useFocused();
  const figure = useRef<HTMLElement>(null);

  useEffect(() => {
    lastFailure.current = null;
    setFailure(null);
    let canceled = false;
    const invalid = () => setLoaded({ file: of, error: 'invalid' });
    const load = runs[`../live/${of}`];
    if (load === undefined) invalid();
    else
      void load().then(
        (r) => {
          if (canceled) return;
          if (typeof r === 'function') setLoaded({ file: of, run: r });
          else invalid();
        },
        () => {
          if (!canceled) setLoaded({ file: of, error: 'download', attempt });
        },
      );
    return () => {
      canceled = true;
    };
  }, [of, attempt]);

  useEffect(() => {
    const el = stage.current;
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

  useEffect(() => {
    const el = root.current;
    const shell = stage.current;
    if (el === null || shell === null || run === null || !allowed || !visible) return;
    if (lastFailure.current?.file === of && lastFailure.current.round === round) return;
    let stop: () => void;
    try {
      stop = run(el);
    } catch (error) {
      console.error(error);
      // The stage owns the output from this run, including partial startup output.
      el.replaceChildren();
      stop = failDemo(el, error);
    }
    const publish = () => {
      if (!('pending' in el.dataset) || 'failed' in el.dataset) {
        shell.style.removeProperty('min-height');
        shell.style.removeProperty('box-sizing');
      }
      const note = el.querySelector('.live-failed');
      if ('failed' in el.dataset) {
        if (document.activeElement && controls.current?.contains(document.activeElement))
          moveFocus.current = true;
        const text = note?.textContent ?? lastFailure.current?.text ?? 'This demo could not start.';
        note?.remove();
        const next = { file: of, round, text };
        lastFailure.current = next;
        setFailure(next);
      } else {
        lastFailure.current = null;
        setFailure(null);
      }
    };
    publish();
    const watch = new MutationObserver(publish);
    watch.observe(el, { attributes: true, attributeFilter: ['data-failed', 'data-pending'] });
    return () => {
      watch.disconnect();
      const height = shell.getBoundingClientRect().height;
      if (height > 0) {
        shell.style.boxSizing = 'border-box';
        shell.style.minHeight = `${height}px`;
      }
      try {
        stop();
      } finally {
        delete el.dataset.pending;
        el.replaceChildren();
      }
    };
  }, [of, run, allowed, visible, round]);

  useEffect(() => {
    if (!failed || !moveFocus.current) return;
    retry.current?.focus();
    moveFocus.current = false;
  }, [failed]);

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
    const el = stage.current;
    if (el === null || run === null || failed) return;
    return toggleOnClick(el, toggle);
  }, [failed, run, toggle]);

  const playing = allowed && !paused && !failed;
  return (
    <figure className="live" ref={figure}>
      <span className="stage-controls" ref={controls}>
        {canRetry && (
          <button
            type="button"
            className="stage-control"
            aria-disabled={retrying}
            onClick={() => {
              if (!retrying) setDownload({ file: of, attempt: attempt + 1 });
            }}
          >
            Run again
          </button>
        )}
        {!failed && !canRetry && (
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
            ref={retry}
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
        {run !== null && playing && (
          <span className="stage-hint" role="status">
            <span style={{ visibility: focused ? 'hidden' : undefined }}>
              Paused — focus to resume
            </span>
          </span>
        )}
      </span>
      <div ref={stage} className="live-stage">
        <div ref={root} className="live-output" />
        {issue && (
          <p className="live-failed" role="alert">
            {issue.text}
          </p>
        )}
        {loadError && (
          <p className="live-failed" role="status">
            {loadError.error === 'download' && loadError.attempt > 0
              ? 'This demo could not load. Reload the page to try again.'
              : 'This demo could not load.'}
          </p>
        )}
      </div>
    </figure>
  );
}
