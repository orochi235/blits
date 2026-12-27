import type { Composition } from '@pg/blits/composition';
import type { Player } from '@pg/blits/player';
import { timingOf } from '@pg/blits/timing';
import { lit, liveOf } from '@pg/blits/timingLive';
import { FlowDiagram } from '@pg/widgets/FlowDiagram';
import { useMemo, useRef } from 'react';
import s from './FlowPanel.module.css';
import { flowKey } from './flowKey';
import { useSize } from './useSize';

export interface TimingPanelProps {
  comp: Composition;
  /** Which opening `comp` came from: the diagram's folded cards start over with it. */
  opened: number;
  /** Ids of voices and groups that failed to compile. */
  faulted: ReadonlySet<string>;
  player: Player;
  /** The selected voice's or group's id. */
  selected: string | null;
  onVoice: (id: string | null) => void;
}

export function TimingPanel({
  comp,
  opened,
  faulted,
  player,
  selected,
  onVoice,
}: TimingPanelProps) {
  const timing = useMemo(() => timingOf(comp, faulted), [comp, faulted]);
  const now = lit(timing, liveOf(player.built, player.built.transport.timestamp, timing));
  const kept = useRef({ key: flowKey(now), flow: now });
  const key = flowKey(now);
  if (kept.current.key !== key) kept.current = { key, flow: now };
  const flow = kept.current.flow;
  const [size, ref] = useSize();
  const nodeOf = (id: string) =>
    comp.groups?.some((g) => g.id === id) ? `group:${id}` : `voice:${id}`;
  const pick = (id: string | null) => {
    if (id === null) onVoice(null);
    else if (id.startsWith('voice:') || id.startsWith('group:'))
      onVoice(id.slice(id.indexOf(':') + 1));
  };
  return (
    <section className={s.panel} aria-label="timing">
      <p className={s.crumbs}>what waits on what · dashed outline: waiting · heavy: playing</p>
      <div ref={ref} className={s.canvas}>
        {size && (
          <FlowDiagram
            key={opened}
            flow={flow}
            width={size.width}
            height={size.height}
            selected={selected === null ? null : nodeOf(selected)}
            onSelect={pick}
          />
        )}
      </div>
    </section>
  );
}
