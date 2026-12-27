import {
  Split,
  type TrialHistorySource,
  usePersistedState,
  useTrialHistory,
} from '@weasel-js/labkit';
import { ResizeHandle } from '@weasel-js/ui';
import { type CSSProperties, type ReactNode, useState } from 'react';
import s from './Layout.module.css';
import { useSize } from './useSize';

/** The side panels' width before anyone drags their edge. */
const PANEL_WIDTH = 440;
/** The stage's width, and the score's height, before anyone drags theirs. */
const STAGE_WIDTH = 640;
const SCORE_HEIGHT = 300;
/** What the grid keeps for the diagrams beside the stage, and for the top row above the score. */
const DIAGRAMS_MIN = 240;
const TOP_MIN = 200;
/** A seam's thickness and the gap on each side of it. */
const SEAM = 4;
const GAP = 4;

/**
 * The bounds and size of a seam's handle in a grid `length` px long that keeps `rest` px for the
 * pane across it: it stops where the seam does, and starts from where the seam is drawn. `kept`
 * stays as it was, so the pane grows back with the window.
 */
export function seamRange(
  kept: number,
  min: number,
  max: number,
  length: number | undefined,
  rest: number,
) {
  const room = length === undefined ? max : Math.floor(length - rest - SEAM - 2 * GAP);
  const most = Math.max(min, Math.min(max, room));
  return { min, max: most, value: Math.min(kept, most) };
}

/** What a pane's seam takes: where its size is kept, that before anyone drags it, and `seamRange`'s bounds. */
interface Seam {
  name: string;
  initial: number;
  min: number;
  max: number;
  rest: number;
}
const STAGE: Seam = {
  name: 'stageWidth',
  initial: STAGE_WIDTH,
  min: 240,
  max: 1600,
  rest: DIAGRAMS_MIN,
};
const SCORE: Seam = {
  name: 'scoreHeight',
  initial: SCORE_HEIGHT,
  min: 120,
  max: 900,
  rest: TOP_MIN,
};

/**
 * A pane's size, kept across reloads once a drag or a key step settles, and live while one runs, and
 * its handle's props in a grid `length` px long.
 */
function useSeam({ name, initial, min, max, rest }: Seam, length: number | undefined) {
  const [kept, keep] = usePersistedState(name, initial, { scope: 'lab' });
  const [live, setLive] = useState<number | null>(null);
  const size = live ?? kept;
  const handle = {
    ...seamRange(size, min, max, length, rest),
    onInput: setLive,
    onChange: (n: number) => {
      // A press that leaves the seam where it was drawn keeps the size it is held short of.
      if (n !== seamRange(kept, min, max, length, rest).value) keep(n);
      setLive(null);
    },
  };
  return [size, handle] as const;
}

export interface LayoutProps {
  /** The composition's history, which the lab's Undo and Redo step. */
  history: TrialHistorySource;
  stage: ReactNode;
  diagrams: ReactNode;
  score: ReactNode;
  panels: ReactNode;
}

/**
 * The playground's panes inside the lab: the stage beside the diagrams, the score under both, and
 * the side panels at the end, every seam between them dragged to size.
 */
export function Layout({ history, stage, diagrams, score, panels }: LayoutProps) {
  useTrialHistory(history);
  const [panelWidth, setPanelWidth] = usePersistedState('panelWidth', PANEL_WIDTH, {
    scope: 'lab',
  });
  const [size, ref] = useSize();
  const [stageWidth, stageHandle] = useSeam(STAGE, size?.width);
  const [scoreHeight, scoreHandle] = useSeam(SCORE, size?.height);
  // The seams' sizes change on every drag sample, so they reach the grid as custom properties.
  const sizes = {
    '--stage-width': `${stageWidth}px`,
    '--score-height': `${scoreHeight}px`,
    '--diagrams-min': `${DIAGRAMS_MIN}px`,
    '--top-min': `${TOP_MIN}px`,
    '--seam': `${SEAM}px`,
    '--pane-gap': `${GAP}px`,
  } as CSSProperties;
  return (
    <Split
      className={s.split}
      contentClassName={s.content}
      side="end"
      label="panels"
      width={panelWidth}
      defaultWidth={PANEL_WIDTH}
      minWidth={280}
      maxWidth={960}
      contentMinWidth={560}
      onWidthChange={setPanelWidth}
      sidebar={panels}
    >
      <div ref={ref} className={s.panes} style={sizes}>
        <div className={s.stage}>{stage}</div>
        <ResizeHandle className={s.stageSeam} aria-label="stage width" {...stageHandle} />
        <div className={s.diagrams}>{diagrams}</div>
        <ResizeHandle
          className={s.scoreSeam}
          orientation="horizontal"
          aria-label="score height"
          invert
          {...scoreHandle}
        />
        <div className={s.score}>{score}</div>
      </div>
    </Split>
  );
}
