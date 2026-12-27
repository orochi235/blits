import { bothOf } from '@pg/blits/both';
import type { Composition } from '@pg/blits/composition';
import { flowOf } from '@pg/blits/flow';
import type { Player } from '@pg/blits/player';
import { timingOf } from '@pg/blits/timing';
import { lit, liveOf } from '@pg/blits/timingLive';
import { type End, jobOf, toneOf, wired } from '@pg/blits/wire';
import { FlowDiagram } from '@pg/widgets/FlowDiagram';
import { usePersistedState } from '@weasel-js/labkit';
import { Button, PropertyField } from '@weasel-js/ui';
import { useCallback, useMemo, useRef, useState } from 'react';
import s from './FlowPanel.module.css';
import { flowKey } from './flowKey';
import { useSize } from './useSize';

export interface BothPanelProps {
  comp: Composition;
  /** Which opening `comp` came from: where the diagram's nodes stood, and its folded cards, start over with it. */
  opened: number;
  /** Ids of voices and groups that failed to compile. */
  faulted: ReadonlySet<string>;
  player: Player;
  /** The selected voice's or group's id. */
  selected: string | null;
  onVoice: (id: string | null) => void;
  /** An edit made by joining two ports. */
  onComp: (c: Composition) => void;
  /** Where nodes were dragged, kept by the caller so a tab switch does not lose them. */
  positions: Positions;
  onPlace: (moved: (was: Positions) => Positions) => void;
}

/** Where nodes were dragged to, by id. */
export type Positions = ReadonlyMap<string, { x: number; y: number }>;

export function BothPanel({
  comp,
  opened,
  faulted,
  player,
  selected,
  onVoice,
  onComp,
  positions,
  onPlace,
}: BothPanelProps) {
  const flow = useMemo(() => flowOf(comp, faulted), [comp, faulted]);
  const timing = useMemo(() => timingOf(comp, faulted), [comp, faulted]);
  const now = bothOf(
    flow,
    lit(timing, liveOf(player.built, player.built.transport.timestamp, timing)),
  );
  const kept = useRef({ key: flowKey(now), flow: now });
  const key = flowKey(now);
  if (kept.current.key !== key) kept.current = { key, flow: now };
  const shown = kept.current.flow;
  const [size, ref] = useSize();
  const [editing, setEditing] = useState(false);
  const [labeled, label] = usePersistedState('portLabels', false, { scope: 'lab' });
  const portLabel = useCallback(
    (node: string, port: string) => jobOf(flow.code, node, port),
    [flow.code],
  );
  const portTone = useCallback(
    (node: string, port: string) => toneOf(flow.code, node, port),
    [flow.code],
  );
  const nodeOf = (id: string) =>
    comp.groups?.some((g) => g.id === id) ? `group:${id}` : `voice:${id}`;
  const pick = (id: string | null) => {
    if (id === null) onVoice(null);
    else if (id.startsWith('voice:') || id.startsWith('group:'))
      onVoice(id.slice(id.indexOf(':') + 1));
  };
  const join = (a: End, b: End) =>
    wired(
      comp,
      flow.code,
      a,
      b,
      (id) => player.built.handles.has(id) || player.built.groupHandles.has(id),
    );
  return (
    <section className={s.panel} aria-label="both">
      <div className={s.crumbs}>
        <PropertyField
          hug
          layout="inline"
          label="edit"
          kind="boolean"
          value={editing}
          onChange={setEditing}
        />
        {editing && (
          <PropertyField
            hug
            layout="inline"
            label="port labels"
            kind="boolean"
            value={labeled}
            onChange={label}
          />
        )}
        {positions.size > 0 && (
          <Button size="sm" onClick={() => onPlace(() => new Map())}>
            lay out
          </Button>
        )}
        <span>
          {editing
            ? 'amber dot to amber dot: start (left) or end (right) waits on the other · blue dot onto a top: its weight'
            : 'blue edge: signal flow · amber edge: what waits on what'}
        </span>
      </div>
      <div ref={ref} className={s.canvas}>
        {size && (
          <FlowDiagram
            key={opened}
            flow={shown}
            width={size.width}
            height={size.height}
            selected={selected === null ? null : nodeOf(selected)}
            onSelect={pick}
            positions={positions}
            hold={editing}
            {...(editing
              ? {
                  onMove: (moves) =>
                    onPlace((was) => {
                      const next = new Map(was);
                      for (const m of moves) next.set(m.id, { x: m.x, y: m.y });
                      return next;
                    }),
                  onConnect: (a, b) => {
                    const next = join(a, b);
                    if (next) onComp(next);
                  },
                  canConnect: (a, b) => join(a, b) !== null,
                  portTone,
                  ...(labeled ? { portLabel } : {}),
                }
              : {})}
          />
        )}
      </div>
    </section>
  );
}
