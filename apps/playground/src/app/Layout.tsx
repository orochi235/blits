import {
  Split,
  type TrialHistorySource,
  usePersistedState,
  useTrialHistory,
} from '@weasel-js/labkit';
import { ResizeHandle } from '@weasel-js/ui';
import { type CSSProperties, type ReactNode, useState } from 'react';
import s from './Layout.module.css';

/** The side panels' width before anyone drags their edge. */
const PANEL_WIDTH = 440;
/** The stage's width, and the score's height, before anyone drags theirs. */
const STAGE_WIDTH = 640;
const SCORE_HEIGHT = 300;

/** A pane's size, kept across reloads once a drag or a key step settles, and live while one runs. */
function useSeam(name: string, initial: number) {
  const [kept, keep] = usePersistedState(name, initial, { scope: 'lab' });
  const [live, setLive] = useState<number | null>(null);
  const settle = (n: number) => {
    keep(n);
    setLive(null);
  };
  return [live ?? kept, setLive, settle] as const;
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
  const [stageWidth, dragStage, settleStage] = useSeam('stageWidth', STAGE_WIDTH);
  const [scoreHeight, dragScore, settleScore] = useSeam('scoreHeight', SCORE_HEIGHT);
  // The seams' sizes change on every drag sample, so they reach the grid as custom properties.
  const sizes = {
    '--stage-width': `${stageWidth}px`,
    '--score-height': `${scoreHeight}px`,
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
      <div className={s.panes} style={sizes}>
        <div className={s.stage}>{stage}</div>
        <ResizeHandle
          className={s.stageSeam}
          aria-label="stage width"
          value={stageWidth}
          min={240}
          max={1600}
          onInput={dragStage}
          onChange={settleStage}
        />
        <div className={s.diagrams}>{diagrams}</div>
        <ResizeHandle
          className={s.scoreSeam}
          orientation="horizontal"
          aria-label="score height"
          value={scoreHeight}
          min={120}
          max={900}
          invert
          onInput={dragScore}
          onChange={settleScore}
        />
        <div className={s.score}>{score}</div>
      </div>
    </Split>
  );
}
