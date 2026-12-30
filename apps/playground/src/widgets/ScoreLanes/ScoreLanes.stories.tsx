import { useScore } from '@pg/app/useScore';
import type { Composition, Voice } from '@pg/blits/composition';
import { applyEdit } from '@pg/blits/score';
import { subjectsOf } from '@pg/blits/stage';
import type { Meta, StoryObj } from '@weasel-js/forge';
import { useArgs } from '@weasel-js/forge/preview-api';
import { useEffect, useState } from 'react';
import { ScoreLanes, type ScoreLanesProps } from './index';
import { playheadIn } from './story-edits';

const meta: Meta<typeof ScoreLanes> = { title: 'playground/ScoreLanes', component: ScoreLanes };
export default meta;

const stage = { kind: 'dots', cols: 6, rows: 2 } as const;
const subjects = subjectsOf(stage);
const base = { version: 1, stage, length: 6000, levels: [] } as const;

function voice(
  id: string,
  hue: number,
  start: number,
  period: number,
  overrides: Partial<Voice> = {},
): Voice {
  return {
    id,
    name: id,
    hue,
    start,
    rate: 1,
    loop: 1,
    weight: 1,
    fade: {},
    patch: {
      kind: 'keys',
      period,
      stops: [
        { at: 0, delta: { turn: 0 } },
        { at: 1, delta: { turn: 45 } },
      ],
    },
    ...overrides,
  };
}

const arrangement: Composition = {
  ...base,
  levels: [],
  title: 'Arrangement',
  voices: [
    voice('wave', 220, 0, 1000, {
      loop: 2,
      stagger: { code: '(s) => s.col * 180' },
      fade: { in: 300, out: 250 },
    }),
    voice('pulse', 155, 1000, 600, {
      loop: true,
      role: 'echo',
      patch: { kind: 'fn', period: 600, writes: ['glow'], at: '(u) => ({ glow: u })' },
    }),
    voice('settle', 280, 3000, 1300, { freeze: 'both', role: 'echo' }),
    voice('spin', 45, 0, 900, {
      anchor: { start: { after: 'wave' } },
      fade: { in: 150, out: 150 },
    }),
    voice('drift', 10, 500, 1000, {
      loop: true,
      fade: { in: 400 },
      patch: {
        kind: 'spring',
        channel: 'offset',
        opts: { from: [0, 20], to: [0, 0], stiffness: 120, damping: 8 },
      },
      anchor: { end: { any: [{ after: 'wave' }, { after: 'settle' }] } },
    }),
    voice('rewind', 330, 0, 400, {
      rate: -1,
      loop: 1.25,
      seek: 300,
      anchor: { start: { all: [{ after: 'spin' }, { with: 'settle' }] } },
    }),
  ],
};

const groups: Composition = {
  ...base,
  levels: [],
  title: 'Groups',
  groups: [
    {
      id: 'scene',
      name: 'scene',
      hue: 200,
      kind: 'owner',
      start: 500,
      rate: 1,
      weight: 1,
      fade: { in: 300, out: 400 },
      anchor: { end: 4200 },
    },
    {
      id: 'intro',
      name: 'intro',
      hue: 30,
      kind: 'span',
      owner: 'scene',
      start: 0,
      rate: 1,
      weight: 1,
      fade: {},
      span: {
        duration: 1800,
        order: 'queue',
        spill: 'overrun',
        fit: [{ kind: 'condense' }, { kind: 'shed' }, { kind: 'overrun', cap: 1.05 }],
      },
    },
  ],
  voices: [
    voice('rise', 120, 0, 900, { owner: 'intro' }),
    voice('turn', 260, 0, 1300, { owner: 'intro', hints: { faster: 1.15 } }),
    voice('flash', 330, 0, 600, { owner: 'intro', hints: { ballast: true } }),
    voice('settle', 90, 2800, 900, { owner: 'scene', loop: true }),
  ],
};

/** What the Controls story sets on a harness's score, and how wide it is drawn. */
type View = Partial<Pick<ScoreLanesProps, 'duration' | 'open' | 'laneHeight' | 'labelWidth'>> & {
  width?: number;
  playhead?: number;
};

type HarnessProps = View & { onScrub?: (time: number) => void };

function usePlayhead(playhead: number, duration: number, onScrub: HarnessProps['onScrub']) {
  const [local, setLocal] = useState(playhead);
  return {
    playhead: playheadIn(onScrub ? playhead : local, duration),
    onScrub: (time: number) => (onScrub ?? setLocal)(playheadIn(time, duration)),
  };
}

function StoryScore({
  initial,
  width = 900,
  duration = initial.length,
  playhead = 1300,
  onScrub,
  ...view
}: HarnessProps & { initial: Composition }) {
  const [comp, setComp] = useState(initial);
  const [selected, setSelected] = useState<string | null>(initial === groups ? 'intro' : null);
  const { built, preview, fold, ...score } = useScore(comp, subjects);
  const cursor = usePlayhead(playhead, duration, onScrub);
  return (
    <div style={{ width }}>
      <ScoreLanes
        {...view}
        {...score}
        {...cursor}
        duration={duration}
        selected={selected}
        onSelect={setSelected}
        onEdit={(edit) => setComp(applyEdit(comp, edit, built))}
        previewEdit={preview}
        onFold={fold}
      />
    </div>
  );
}

const Harness = (props: HarnessProps) => <StoryScore {...props} initial={arrangement} />;
const GroupsHarness = (props: HarnessProps) => (
  <StoryScore duration={5000} playhead={1800} {...props} initial={groups} />
);

const SCORES = { arrangement: Harness, groups: GroupsHarness };

interface ControlsArgs extends Required<View> {
  score: keyof typeof SCORES;
}

export const Controls: StoryObj<ControlsArgs> = {
  args: {
    score: 'arrangement',
    duration: 6000,
    playhead: 1300,
    open: true,
    laneHeight: 36,
    labelWidth: 140,
    width: 900,
  },
  argTypes: {
    selected: { control: false },
    score: { control: 'inline-radio', options: Object.keys(SCORES) },
    duration: { control: { type: 'range', min: 1000, max: 12000, step: 250 } },
    playhead: { control: { type: 'range', min: 0, max: 12000, step: 50 } },
    open: { control: 'boolean', description: 'Closed, the lanes shrink to thin strips that scrub' },
    laneHeight: { control: { type: 'range', min: 16, max: 72, step: 2 } },
    labelWidth: { control: { type: 'range', min: 60, max: 300, step: 10 } },
    width: { control: { type: 'range', min: 400, max: 1400, step: 20 } },
  },
  render: () => {
    const [args, update] = useArgs();
    const { score, ...view } = args as unknown as ControlsArgs;
    const { playhead, duration } = view;
    useEffect(() => {
      const effective = playheadIn(playhead, duration);
      if (effective !== playhead) update({ playhead: effective });
    }, [playhead, duration, update]);
    const Score = SCORES[score];
    return <Score key={score} {...view} onScrub={(time) => update({ playhead: time })} />;
  },
};

export const Arrangement: StoryObj<typeof ScoreLanes> = { render: () => <Harness /> };

/** An owner holding a span that ran over its budget and fell, with a fitted clip and a shed one. */
export const Groups: StoryObj<typeof ScoreLanes> = { render: () => <GroupsHarness /> };
