import type { Meta, StoryObj } from '@weasel-js/forge';
import { useArgs } from '@weasel-js/forge/preview-api';
import { useState } from 'react';
import { blockEnd } from './geometry';
import {
  type Clip,
  type ClipEdit,
  type Header,
  type Link,
  ScoreLanes,
  type ScoreLanesProps,
} from './index';

import { editClips, editLink, playheadIn } from './story-edits';

const meta: Meta<typeof ScoreLanes> = { title: 'playground/ScoreLanes', component: ScoreLanes };
export default meta;

const base = { fadeIn: 0, fadeOut: 0, spread: 0, freezeBefore: false, freezeAfter: false };
const CLIPS: Clip[] = [
  {
    ...base,
    id: 'wave',
    lane: 0,
    label: 'wave · keys',
    hue: 220,
    start: 0,
    pass: 1000,
    passes: 2,
    fadeIn: 300,
    fadeOut: 250,
    spread: 900,
    spreadAt: 200,
  },
  {
    ...base,
    id: 'pulse',
    lane: 1,
    label: 'pulse · fn',
    hue: 155,
    start: 1000,
    pass: 600,
    passes: Number.POSITIVE_INFINITY,
    group: 'echo',
  },
  {
    ...base,
    id: 'settle',
    lane: 2,
    label: 'settle · keys',
    hue: 280,
    start: 3000,
    pass: 1300,
    passes: 1,
    freezeBefore: true,
    freezeAfter: true,
    group: 'echo',
  },
  {
    ...base,
    id: 'spin',
    lane: 3,
    label: 'spin · keys',
    hue: 45,
    start: 2000,
    pass: 900,
    passes: 1,
    fadeIn: 150,
    fadeOut: 150,
    locked: true,
  },
  {
    ...base,
    id: 'drift',
    lane: 4,
    label: 'drift · motion',
    hue: 10,
    start: 500,
    pass: 0,
    passes: Number.POSITIVE_INFINITY,
    fadeIn: 400,
    canHatch: false,
  },
  {
    ...base,
    id: 'rewind',
    lane: 5,
    label: 'rewind · keys · backward',
    hue: 330,
    start: 3200,
    pass: 400,
    passes: 1.25,
    into: 300,
    stops: [1, 1.25],
    backward: true,
    locked: true,
  },
];
const LINKS: Link[] = [
  { from: { clip: 'spin', edge: 'start' }, to: { clip: 'wave', edge: 'end' } },
  { from: { clip: 'rewind', edge: 'start' }, to: { clip: 'spin', edge: 'end' }, join: 'all' },
  { from: { clip: 'rewind', edge: 'start' }, to: { clip: 'settle', edge: 'start' }, join: 'all' },
  { from: { clip: 'drift', edge: 'end' }, to: { clip: 'wave', edge: 'end' }, join: 'any' },
  { from: { clip: 'drift', edge: 'end' }, to: { clip: 'settle', edge: 'end' }, join: 'any' },
];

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

interface Arranged {
  clips: Clip[];
  links: Link[];
}

function edited(was: Arranged, edit: ClipEdit): Arranged {
  return edit.kind === 'link'
    ? { ...was, links: editLink(was.links, edit) }
    : { ...was, clips: editClips(was.clips, edit) };
}

/** `clips` with those whose start a link sets locked. */
function drawn({ clips, links }: Arranged): Arranged {
  const anchored = new Set(
    links.filter((link) => link.from.edge === 'start').map((link) => link.from.clip),
  );
  return {
    clips: clips.map((clip) => (anchored.has(clip.id) ? { ...clip, locked: true } : clip)),
    links,
  };
}

function useEdits(clips: Clip[], links: Link[] = []) {
  const [now, setNow] = useState<Arranged>({ clips, links });
  return {
    ...drawn(now),
    onEdit: (edit: ClipEdit) => setNow((was) => edited(was, edit)),
    previewEdit: (edit: ClipEdit) => drawn(edited(now, edit)),
  };
}

function Harness({
  width = 900,
  duration = 6000,
  playhead = 1300,
  onScrub,
  ...view
}: HarnessProps) {
  const cursor = usePlayhead(playhead, duration, onScrub);
  const edits = useEdits(CLIPS, LINKS);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div style={{ width }}>
      <ScoreLanes
        {...view}
        {...edits}
        {...cursor}
        duration={duration}
        selected={selected}
        onSelect={setSelected}
      />
    </div>
  );
}

const HEADERS: Header[] = [
  {
    id: 'scene',
    lane: 0,
    depth: 0,
    label: 'scene · owner',
    hue: 200,
    start: 500,
    end: 4200,
    fadeIn: 300,
    fadeOut: 400,
  },
  {
    id: 'intro',
    lane: 1,
    depth: 1,
    label: 'intro · span',
    hue: 30,
    start: 500,
    end: 3300,
    budget: 2500,
    over: 800,
    fell: true,
  },
];
const fitted = { ...base, passes: 1, locked: true, depth: 2 };
const MEMBERS: Clip[] = [
  { ...fitted, id: 'rise', lane: 2, label: 'rise · keys', hue: 120, start: 500, pass: 900 },
  {
    ...fitted,
    id: 'turn',
    lane: 3,
    label: 'turn · keys',
    hue: 260,
    start: 1400,
    pass: 1100,
    factor: 1.3,
  },
  {
    ...fitted,
    id: 'flash',
    lane: 4,
    label: 'flash · keys',
    hue: 330,
    start: 2500,
    pass: 600,
    skipped: true,
  },
  {
    ...fitted,
    id: 'settle',
    lane: 5,
    label: 'settle · keys',
    hue: 90,
    start: 3300,
    pass: 900,
    passes: Number.POSITIVE_INFINITY,
    cut: { at: 4200, fade: 400 },
    depth: 1,
    locked: false,
  },
];

/** What a score shows with `folded` folded: a folded header's block is dropped, lanes closed up. */
function unfolded(members: Clip[], folded: ReadonlySet<string>) {
  const hidden = new Set<number>();
  for (const h of HEADERS)
    if (folded.has(h.id))
      for (let l = h.lane + 1; l <= blockEnd(h, members, HEADERS); l++) hidden.add(l);
  const lane = (l: number) => l - [...hidden].filter((x) => x < l).length;
  return {
    clips: members.filter((c) => !hidden.has(c.lane)).map((c) => ({ ...c, lane: lane(c.lane) })),
    headers: HEADERS.filter((h) => !hidden.has(h.lane)).map((h) => ({
      ...h,
      lane: lane(h.lane),
      folded: folded.has(h.id),
    })),
  };
}

function GroupsHarness({
  width = 900,
  duration = 5000,
  playhead = 1800,
  onScrub,
  ...view
}: HarnessProps) {
  const cursor = usePlayhead(playhead, duration, onScrub);
  const edits = useEdits(MEMBERS);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<string | null>('intro');
  const { clips, headers } = unfolded(edits.clips, folded);
  const fold = (id: string, on: boolean) =>
    setFolded((was) => new Set(on ? [...was, id] : [...was].filter((x) => x !== id)));
  return (
    <div style={{ width }}>
      <ScoreLanes
        {...view}
        {...edits}
        {...cursor}
        clips={clips}
        headers={headers}
        previewEdit={(edit) => {
          const next = edits.previewEdit(edit);
          return { ...next, ...unfolded(next.clips, folded) };
        }}
        onFold={fold}
        duration={duration}
        selected={selected}
        onSelect={setSelected}
      />
    </div>
  );
}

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
    const Score = SCORES[score];
    return <Score key={score} {...view} onScrub={(time) => update({ playhead: time })} />;
  },
};

export const Arrangement: StoryObj<typeof ScoreLanes> = { render: () => <Harness /> };

/** An owner holding a span that ran over its budget and fell, with a fitted clip and a shed one. */
export const Groups: StoryObj<typeof ScoreLanes> = { render: () => <GroupsHarness /> };
