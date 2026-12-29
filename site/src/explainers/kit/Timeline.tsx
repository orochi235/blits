import { area, curve, spread, stops } from '@pg/widgets/ScoreLanes/track';
import { type PointerEvent, useEffect, useId, useMemo, useRef } from 'react';
import { tint } from './ink';

/** How far an arrow key moves the time; Shift moves four times as far. */
const STEP_MS = 250;
const TOUCH_SLOP = 8;

export interface Track {
  key?: string;
  name: string;
  color: string;
  /** When each sample was taken, ms into the run; every list below is at these. */
  at: number[];
  /** The voice's weight at those times, 0..1. */
  weights: number[];
  /** The channel drawn as a line over the weight, and its values at the same times. */
  channel?: string;
  values?: number[];
  /** For a voice that moves only a color: the band is that color over time, as CSS. */
  colors?: string[];
}

/**
 * The run's time as one track per voice, each drawn by its weight and colored up to the playhead.
 * A press seeks there and follows a drag; the arrow keys, Home and End move it from the keyboard.
 */
export function Timeline({
  open = true,
  duration,
  t,
  tracks,
  seek,
}: {
  /** Closed, the tracks shrink to a thin strip that still scrubs. */
  open?: boolean;
  duration: number;
  t: number;
  tracks: Track[];
  /** Moves the time to what `to` makes of the time as it stands. */
  seek(to: (t: number) => number): void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const firstTrack = useRef<HTMLDivElement>(null);
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    touch: boolean;
    dragging: boolean;
  } | null>(null);
  const paths = useMemo(
    () =>
      tracks.map((tr) => ({
        area: area(tr.weights, tr.at, duration),
        line: tr.values ? curve(spread(tr.values), tr.at, duration) : '',
        colors: tr.colors && stops(tr.colors, tr.at, duration),
      })),
    [tracks, duration],
  );
  const id = useId();
  const clamp = (v: number) => Math.min(duration, Math.max(0, v));
  const shown = clamp(t);

  useEffect(() => {
    box.current?.style.setProperty('--at', (duration > 0 ? shown / duration : 0).toFixed(5));
  }, [shown, duration]);

  useEffect(() => {
    const slider = box.current;
    if (!slider) return;
    const keepScrubbing = (event: TouchEvent) => {
      const press = pointer.current;
      if (press?.touch && press.dragging && event.touches.length === 1 && event.cancelable) {
        event.preventDefault();
      }
    };
    // Pointer capture keeps moves on the slider. Canceling the touch move keeps native scrolling
    // from taking over an accepted scrub.
    const anotherTouch = (event: globalThis.PointerEvent) => {
      const press = pointer.current;
      if (press?.touch && event.pointerType === 'touch' && press.id !== event.pointerId) {
        pointer.current = null;
      }
    };
    const doc = slider.ownerDocument;
    doc.addEventListener('pointerdown', anotherTouch, true);
    slider.addEventListener('touchmove', keepScrubbing, { passive: false });
    return () => {
      doc.removeEventListener('pointerdown', anotherTouch, true);
      slider.removeEventListener('touchmove', keepScrubbing);
    };
  }, []);

  const msAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = (firstTrack.current ?? e.currentTarget).getBoundingClientRect();
    return (Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) || 0) * duration;
  };

  const labels = useMemo(
    () =>
      tracks
        .filter((track) => track.name)
        .map((track) => (track.channel ? `${track.name} ${track.channel}` : track.name)),
    [tracks],
  );
  const description = open && labels.length > 0 ? `${id}-tracks` : undefined;
  return (
    <>
      <div
        ref={box}
        className={open ? 'timeline' : 'timeline closed'}
        role="slider"
        tabIndex={0}
        aria-label="Time"
        aria-describedby={description}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(shown)}
        aria-valuetext={`${(shown / 1000).toFixed(2)} s`}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          const by = {
            ArrowLeft: -STEP_MS,
            ArrowDown: -STEP_MS,
            ArrowRight: STEP_MS,
            ArrowUp: STEP_MS,
          }[e.key];
          let to: ((now: number) => number) | undefined;
          if (by !== undefined) to = (now) => clamp(clamp(now) + by * (e.shiftKey ? 4 : 1));
          else if (e.key === 'Home') to = () => 0;
          else if (e.key === 'End') to = () => duration;
          if (to === undefined) return;
          e.preventDefault();
          seek(to);
        }}
        onPointerDown={(e) => {
          const touch = e.pointerType === 'touch';
          if (touch && !e.isPrimary) return;
          if (e.button !== 0 || pointer.current !== null) return;
          const dragging = !touch;
          pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY, touch, dragging };
          if (dragging) {
            e.currentTarget.setPointerCapture(e.pointerId);
            const ms = msAt(e);
            seek(() => ms);
          }
        }}
        onPointerMove={(e) => {
          const press = pointer.current;
          if (press === null || press.id !== e.pointerId) return;
          if (!press.touch && (e.buttons & 1) === 0) {
            pointer.current = null;
            return;
          }
          if (!press.dragging) {
            const dx = Math.abs(e.clientX - press.x);
            const dy = Math.abs(e.clientY - press.y);
            if (Math.max(dx, dy) < TOUCH_SLOP) return;
            if (dy >= dx) {
              pointer.current = null;
              return;
            }
            press.dragging = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          const ms = msAt(e);
          seek(() => ms);
        }}
        onPointerUp={(e) => {
          const press = pointer.current;
          if (press === null || press.id !== e.pointerId) return;
          pointer.current = null;
          if (!press.touch && e.button !== 0) return;
          if (
            press.dragging ||
            Math.max(Math.abs(e.clientX - press.x), Math.abs(e.clientY - press.y)) < TOUCH_SLOP
          ) {
            const ms = msAt(e);
            seek(() => ms);
          }
        }}
        onPointerCancel={(e) => {
          if (pointer.current?.id === e.pointerId) pointer.current = null;
        }}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget && pointer.current?.id === e.pointerId)
            pointer.current = null;
        }}
      >
        {tracks.map((tr, i) => {
          const band = tr.colors && `${id}-band-${i}`;
          const layers = (
            <>
              {band && (
                <rect className="timeline-band" width={1} height={1} fill={`url(#${band})`} />
              )}
              <path className="timeline-area" d={paths[i]?.area} />
              <path className="timeline-curve" d={paths[i]?.line} />
            </>
          );
          return (
            <div
              key={tr.key ?? i}
              ref={i === 0 ? firstTrack : undefined}
              className="timeline-track"
              style={tint('--track', tr.color)}
            >
              <svg
                className="timeline-ahead"
                viewBox="0 0 1 1"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {band && tr.colors && (
                  <defs>
                    <linearGradient id={band}>
                      {paths[i]?.colors?.map((s, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: stops are positional and may share a time
                        <stop key={i} offset={s.at} stopColor={s.color} stopOpacity={s.opacity} />
                      ))}
                    </linearGradient>
                  </defs>
                )}
                {layers}
              </svg>
              <svg
                className="timeline-played"
                viewBox="0 0 1 1"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {layers}
              </svg>
              <span className="timeline-name">
                {tr.name}
                {tr.channel && <span className="timeline-channel"> {tr.channel}</span>}
              </span>
            </div>
          );
        })}
        <span className="timeline-head" aria-hidden="true" />
      </div>
      {description !== undefined && (
        <p className="unseen" id={description}>
          Tracks {labels.join(', ')}
        </p>
      )}
    </>
  );
}
