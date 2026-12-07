import { useEffect, useRef, useState } from 'react';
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
}: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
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
    return () => {
      ro.disconnect();
      scheme.removeEventListener('change', update);
    };
  }, [onAccent]);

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
    if (stage.kind === 'dots') drawDots(ctx, stage, columns, w, h, picked, palette, colorAxes);
    else drawLetters(ctx, subjects, columns, w, h, picked, palette, colorAxes);
  }, [stage, subjects, columns, colorAxes, frame, picked, box]);

  return (
    <canvas
      ref={canvas}
      className={s.stage}
      aria-label="stage"
      onPointerMove={(e) => {
        if (!onPoint) return;
        const r = e.currentTarget.getBoundingClientRect();
        const at = dotsAt(
          stage,
          subjects.length,
          r.width,
          r.height,
          e.clientX - r.left,
          e.clientY - r.top,
        );
        onPoint(at.x, at.y);
      }}
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onPick(pickAt(stage, subjects, e.clientX - r.left, e.clientY - r.top, r.width, r.height));
      }}
    />
  );
}
