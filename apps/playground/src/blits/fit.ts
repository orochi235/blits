import { conclude, condense, type Fit, overrun, pipe, shed } from '@msb235/blits';
import type { FitStep } from './composition';
import type { Compiled } from './expr';

export type FitError = { error: string; line: number | null; step: number };

/** A step list as blits' fit, or the first code step's error. Undefined steps: blits' default. */
export function fitOf(
  steps: FitStep[] | undefined,
  compileCode: (code: string, step: number) => Compiled<Fit>,
): Fit | undefined | FitError {
  if (steps === undefined) return undefined;
  const fits: Fit[] = [];
  for (const [i, s] of steps.entries()) {
    if (s.kind !== 'code') {
      fits.push(stock(s));
      continue;
    }
    const made = compileCode(s.code, i);
    if ('error' in made) return { ...made, step: i };
    fits.push(made.fn);
  }
  // Keep pipe's stopping rule while bounding the number of arguments in each call.
  const width = 512;
  let stages = fits;
  while (stages.length > width) {
    const chunks: Fit[] = [];
    for (let i = 0; i < stages.length; i += width) chunks.push(pipe(...stages.slice(i, i + width)));
    stages = chunks;
  }
  return pipe(...stages);
}

/** Whether two step lists ask the fit compiler to run the same pipeline. */
export function sameFit(a: readonly FitStep[], b: readonly FitStep[]): boolean {
  return (
    a.length === b.length &&
    a.every((step, i) => {
      const other = b[i];
      if (step.kind !== other?.kind) return false;
      if (step.kind === 'code' && other.kind === 'code') return step.code === other.code;
      return step.kind !== 'overrun' || (other.kind === 'overrun' && step.cap === other.cap);
    })
  );
}

function stock(s: Exclude<FitStep, { kind: 'code' }>): Fit {
  switch (s.kind) {
    case 'condense':
      return condense();
    case 'shed':
      return shed();
    case 'conclude':
      return conclude();
    case 'overrun':
      return overrun(s.cap === undefined ? {} : { cap: s.cap });
  }
}
