import type { Composition } from '@pg/blits/composition';
import type { Player } from '@pg/blits/player';
import { Tab, TabList, TabPanel, Tabs } from '@weasel-js/ui';
import { useCallback, useState } from 'react';
import { BothPanel, type Positions } from './BothPanel';
import { DeskPanel } from './DeskPanel';
import s from './DiagramTabs.module.css';
import { FlowPanel } from './FlowPanel';
import { TimingPanel } from './TimingPanel';

type DiagramTab = 'flow' | 'timing' | 'both' | 'desk';

export interface DiagramTabsProps {
  comp: Composition;
  /** `useComposition`'s `opened`: what the diagrams keep starts over with it, since another composition may use the same ids. */
  opened: number;
  accent?: string;
  /** Ids of voices and groups that failed to compile. */
  faulted: ReadonlySet<string>;
  player: Player;
  /** The selected voice's or group's id. */
  selected: string | null;
  onVoice: (id: string | null) => void;
  onComp: (c: Composition) => void;
}

const NONE: Positions = new Map();

/** The composition drawn four ways, beside the stage: Flow, Timing, Both, and Desk. */
export function DiagramTabs({
  comp,
  opened,
  accent,
  faulted,
  player,
  selected,
  onVoice,
  onComp,
}: DiagramTabsProps) {
  const [tab, setTab] = useState<DiagramTab>('flow');
  // By opening, so an undo back across one finds the nodes where they were dragged in it.
  const [dragged, setDragged] = useState<ReadonlyMap<number, Positions>>(new Map());
  const place = useCallback(
    (moved: (was: Positions) => Positions) =>
      setDragged((was) => new Map(was).set(opened, moved(was.get(opened) ?? NONE))),
    [opened],
  );
  const shared = { comp, faulted, selected, onVoice };
  return (
    <section className={s.diagrams} aria-label="diagrams">
      <Tabs className={s.tabs} selectedKey={tab} onSelectionChange={(k) => setTab(k as DiagramTab)}>
        <TabList aria-label="diagrams">
          <Tab id="flow">Flow</Tab>
          <Tab id="timing">Timing</Tab>
          <Tab id="both">Both</Tab>
          <Tab id="desk">Desk</Tab>
        </TabList>
        <TabPanel id="flow" className={s.panel}>
          <FlowPanel key={opened} {...shared} player={player} />
        </TabPanel>
        <TabPanel id="timing" className={s.panel}>
          <TimingPanel {...shared} opened={opened} player={player} />
        </TabPanel>
        <TabPanel id="both" className={s.panel}>
          <BothPanel
            {...shared}
            opened={opened}
            player={player}
            onComp={onComp}
            positions={dragged.get(opened) ?? NONE}
            onPlace={place}
          />
        </TabPanel>
        <TabPanel id="desk" className={s.panel}>
          <DeskPanel {...shared} player={player} accent={accent} />
        </TabPanel>
      </Tabs>
    </section>
  );
}
