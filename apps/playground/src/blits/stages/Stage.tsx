import { type PointerEvent, useEffect, useRef, useState } from 'react';
import type { StageSpec } from '../composition';
import type { Columns } from '../player';
import type { Subject } from '../stage';
import { DEFAULT_PALETTE, dotsAt, drawDots, drawLetters, type Palette, pickAt } from './draw';
import s from './Stage.module.css';

export interface StageProps {
  stage: StageSpec;
  subjects: readonly Subject[];
  columns: Columns;
  /** How many numbers each subject's color takes in `columns`. */
  colorAxes?: number;
  /** The player mutates `columns` in place; a new frame number is what triggers a redraw. */
  frame: number;
  picked: number | null;
  onPick(i: number | null): void;
  onAccent?(color: string): void;
  /** The pointer moved over the stage, to (`x`, `y`) in dots. */
  onPoint?(x: number, y: number): void;
  /** Where the composition's `place` puts each subject, in dots, column then row; written in place. */
  places?: Float64Array | null;
}

interface Box {
  w: number;
  h: number;
  palette: Palette;
}

function measure(el: HTMLCanvasElement): Box {
  const r = el.getBoundingClientRect();
  const css = getComputedStyle(el);
  const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    w: r.width,
    h: r.height,
    palette: {
      base: token('--wzl-accent', DEFAULT_PALETTE.base),
      pick: token('--wzl-danger', DEFAULT_PALETTE.pick),
    },
  };
}

export function Stage({
  stage,
  subjects,
  columns,
  colorAxes = 4,
  frame,
  picked,
  onPick,
  onAccent,
  onPoint,
  places = null,
}: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = useRef<CanvasRenderingContext2D | null>(null);
  const press = useRef<{ id: number; hit: number | null } | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const pointCallback = useRef(onPoint);
  useEffect(() => {
    pointCallback.current = onPoint;
  }, [onPoint]);
  const [box, setBox] = useState<Box | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const update = () => {
      const next = measure(el);
      setBox(next);
      onAccent?.(next.palette.base);
    };
    const ro = new ResizeObserver(update);
    ro.observe(el);
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', update);
    const resolution = () => window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    let pixels = resolution();
    const resizePixels = () => {
      pixels.removeEventListener('change', resizePixels);
      pixels = resolution();
      pixels.addEventListener('change', resizePixels);
      update();
    };
    pixels.addEventListener('change', resizePixels);
    update();
    return () => {
      ro.disconnect();
      scheme.removeEventListener('change', update);
      pixels.removeEventListener('change', resizePixels);
    };
  }, [onAccent]);

  const width = box?.w;
  const height = box?.h;
  const count = subjects.length;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the measured dimensions trigger reprojection
  useEffect(() => {
    const last = pointer.current;
    const rect = canvas.current?.getBoundingClientRect();
    if (!last || !rect) return;
    const at = dotsAt(stage, count, rect.width, rect.height, last.x - rect.left, last.y - rect.top);
    pointCallback.current?.(at.x, at.y);
  }, [stage, count, width, height]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: frame stands in for the in-place column writes
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || !box || box.w === 0 || box.h === 0) return;
    const { w, h, palette } = box;
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (el.width !== pw) el.width = pw;
    if (el.height !== ph) el.height = ph;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (stage.kind === 'dots')
      drawDots(ctx, stage, columns, w, h, picked, palette, colorAxes, places);
    else drawLetters(ctx, subjects, columns, w, h, picked, palette, colorAxes, places);
  }, [stage, subjects, columns, colorAxes, frame, picked, box, places]);

  const point = (e: PointerEvent<HTMLCanvasElement>, pick = false) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (pick) {
      if (stage.kind === 'letters' && !ink.current) {
        const sample = document.createElement('canvas');
        sample.width = sample.height = 1;
        ink.current = sample.getContext('2d', { willReadFrequently: true });
      }
      press.current = {
        id: e.pointerId,
        hit: pickAt(stage, subjects, x, y, r.width, r.height, places, columns, ink.current),
      };
    }
    pointer.current = { x: e.clientX, y: e.clientY };
    if (onPoint) {
      const at = dotsAt(stage, subjects.length, r.width, r.height, x, y);
      onPoint(at.x, at.y);
    }
  };
  const selected = picked === null ? undefined : subjects[picked];
  return (
    // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: the canvas implements its own keyboard navigation
    <canvas
      ref={canvas}
      className={s.stage}
      role="application"
      tabIndex={0}
      aria-label={
        selected
          ? `Stage, subject ${selected.index + 1}${selected.char ? `: ${selected.char}` : ''}`
          : 'Stage'
      }
      onKeyDown={(e) => {
        let next: number | null;
        switch (e.key) {
          case 'Escape':
            next = null;
            break;
          case 'Home':
            next = subjects[0]?.index ?? null;
            break;
          case 'End':
            next = subjects.at(-1)?.index ?? null;
            break;
          case 'ArrowLeft':
          case 'ArrowRight':
          case 'ArrowUp':
          case 'ArrowDown': {
            if (!selected) {
              next = subjects[0]?.index ?? null;
              break;
            }
            const col =
              selected.col + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0);
            const row = selected.row + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
            next =
              subjects.find((subject) => subject.col === col && subject.row === row)?.index ??
              picked;
            break;
          }
          default:
            return;
        }
        e.preventDefault();
        if (next !== picked) onPick(next);
      }}
      onPointerMove={(e) => point(e)}
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0) point(e, true);
      }}
      onPointerUp={(e) => {
        const pending = press.current;
        if (pending?.id !== e.pointerId) return;
        press.current = null;
        const rect = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX < rect.right &&
          e.clientY >= rect.top &&
          e.clientY < rect.bottom
        )
          onPick(pending.hit);
      }}
      onPointerCancel={(e) => {
        pointer.current = null;
        if (press.current?.id === e.pointerId) press.current = null;
      }}
      onPointerLeave={(e) => {
        pointer.current = null;
        if (press.current?.id === e.pointerId) press.current = null;
      }}
    />
  );
}
