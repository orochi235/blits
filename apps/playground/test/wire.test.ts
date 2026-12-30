import { parsePlacement } from '@pg/blits/anchor';
import { waitsOnSelf } from '@pg/blits/anchorFaults';
import { close, compile } from '@pg/blits/compile';
import { flowOf } from '@pg/blits/flow';
import { markId } from '@pg/blits/markNode';
import blend from '@pg/blits/presets/blend';
import { linksOf } from '@pg/blits/scoreLinks';
import { timingOf } from '@pg/blits/timing';
import { liveOf } from '@pg/blits/timingLive';
import { jobOf, wired } from '@pg/blits/wire';
import { describe, expect, it } from 'vitest';
import { comp, editOf, group, subjects, voice } from './helpers';

const keys = { kind: 'keys' as const, period: 500, stops: [{ at: 0, delta: { glow: 1 } }] };
const base = {
  ...comp(
    [
      voice({ id: 'a', patch: keys }),
      voice({ id: 'b', patch: keys, weight: { code: "slew(level('x'), { riseMs: 100 })" } }),
      voice({ id: 'k', patch: keys, owner: 's' }),
    ],
    [group({ id: 'g' }), group({ id: 's', kind: 'span', span: {} })],
  ),
  levels: [{ name: 'x', value: 0, min: 0, max: 1 }],
};
const code = flowOf(base).code;
const end = (node: string, port: string) => ({ node, port });
const sig = [...code.keys()].find((k) => k.startsWith('sig:')) as string;

/** What a wire to `name` writes at the top level, where a host's live mark could take a bare name. */
const first = (name: string) => ({ name, resolver: 'first' });

describe('jobOf', () => {
  it('reads a voice or group by its top, start and end, and a signal or mark by its bottom', () => {
    expect(['n', 'w', 'e', 's'].map((p) => jobOf(code, 'voice:a', p))).toEqual([
      'weight',
      'start',
      'end',
      null,
    ]);
    expect(jobOf(code, 'group:g', 'e')).toBe('end');
    expect(jobOf(code, 'level:x', 's')).toBe('signal');
    expect(jobOf(code, sig, 's')).toBe('signal');
    expect(jobOf(code, 'level:x', 'n')).toBe(null);
    expect(jobOf(code, 'mark:beat', 's')).toBe('mark');
    expect(jobOf(code, 'ch:glow', 's')).toBe(null);
  });
});

describe('wired', () => {
  it('makes a level dropped on a voice its weight, read either way round', () => {
    const want = { code: 'level("x")' };
    expect(wired(base, code, end('level:x', 's'), end('voice:a', 'n'))?.voices[0]?.weight).toEqual(
      want,
    );
    expect(wired(base, code, end('voice:a', 'n'), end('level:x', 's'))?.voices[0]?.weight).toEqual(
      want,
    );
  });

  it('takes a signal call by its source, and weights a group too', () => {
    const next = wired(base, code, end(sig, 's'), end('group:g', 'n'));
    expect(next?.groups?.[0]?.weight).toEqual({ code: "slew(level('x'), { riseMs: 100 })" });
  });

  it('refuses a weight it already has, and a signal on a start', () => {
    const again = wired(base, code, end(sig, 's'), end('voice:b', 'n'));
    expect(again).toBe(null);
    expect(wired(base, code, end('level:x', 's'), end('voice:a', 'w'))).toBe(null);
  });

  it('sets a blend’s signal for a voice in one', () => {
    const c = flowOf(blend).code;
    const v = blend.voices[0];
    const level = [...c.keys()].find((k) => k.startsWith('level:')) as string;
    const next = wired(blend, c, end(level, 's'), end(`voice:${v?.id}`, 'n'));
    const role = v?.role as string;
    expect(next?.blends?.[role]).toEqual({ code: c.get(level) });
  });

  it('anchors by start and end: with a start, after an end, dropping the paired slot', () => {
    const c = {
      ...base,
      voices: base.voices.map((v) => (v.id === 'b' ? { ...v, anchor: { in: 5 } } : v)),
    };
    expect(wired(c, code, end('voice:a', 'e'), end('voice:b', 'w'))?.voices[1]?.anchor).toEqual({
      start: { after: first('a') },
    });
    expect(wired(c, code, end('voice:a', 'w'), end('voice:b', 'e'))?.voices[1]?.anchor).toEqual({
      in: 5,
      end: { with: first('a') },
    });
  });

  it('anchors a group, and to a mark either way round', () => {
    expect(
      wired(base, code, end('voice:a', 'e'), end('group:g', 'w'))?.groups?.[0]?.anchor,
    ).toEqual({ start: { after: first('a') } });
    const want = { start: { with: 'beat' } };
    const beat = markId(undefined, 'beat');
    expect(wired(base, code, end(beat, 's'), end('voice:a', 'w'))?.voices[0]?.anchor).toEqual(want);
    expect(wired(base, code, end('voice:a', 'w'), end(beat, 's'))?.voices[0]?.anchor).toEqual(want);
  });

  it('refuses a start under a span, a node to itself, and a top to a start', () => {
    const spanned = {
      ...base,
      voices: [
        ...base.voices.map((v) => ({ ...v, loop: false })),
        voice({ id: 'j', patch: keys, loop: false, owner: 's' }),
      ],
    };
    const codes = flowOf(spanned).code;
    expect(wired(spanned, codes, end('voice:j', 'e'), end('voice:k', 'w'))).toBe(null);
    expect(wired(spanned, codes, end('voice:j', 'e'), end('voice:k', 'e'))).not.toBe(null);
    expect(wired(base, code, end('voice:a', 'e'), end('voice:a', 'w'))).toBe(null);
    expect(wired(base, code, end('voice:a', 'n'), end('voice:b', 'w'))).toBe(null);
  });

  it('anchors a grouped voice to a mark by its score, and refuses an unscored one it never hears', () => {
    const c = {
      ...base,
      voices: [...base.voices, voice({ id: 'o', patch: keys, owner: 'g' })],
    };
    const codes = flowOf(c).code;
    expect(
      wired(c, codes, end(markId('song', 'drop'), 's'), end('voice:o', 'w'))?.voices[3]?.anchor,
    ).toEqual({ start: { with: { name: 'drop', score: 'song' } } });
    expect(wired(c, codes, end(markId(undefined, 'beat'), 's'), end('voice:o', 'w'))).toBe(null);
  });

  it('anchors a same-named voice to an announced mark on a different score', () => {
    const c = {
      ...comp([voice({ id: 'beat', patch: keys })]),
      announced: [{ name: 'beat', score: 'guide', at: 500 }],
    };
    const next = wired(c, new Map(), end(markId('guide', 'beat'), 's'), end('voice:beat', 'w'));
    expect(next?.voices[0]?.anchor).toEqual({ start: { with: { name: 'beat', score: 'guide' } } });
  });

  it('refuses a wire from a voice left out for a name another holds', () => {
    const c = {
      ...base,
      voices: [...base.voices, voice({ id: 'a2', name: 'a', patch: keys })],
    };
    const codes = flowOf(c).code;
    expect(wired(c, codes, end('voice:a', 'e'), end('voice:b', 'w'))).not.toBe(null);
    expect(wired(c, codes, end('voice:a2', 'e'), end('voice:b', 'w'))).toBe(null);
  });

  it('refuses a wire between two members of one blend, which would name the source itself', () => {
    const c = flowOf(blend).code;
    const [m, n] = blend.voices;
    expect(wired(blend, c, end(`voice:${m?.id}`, 'e'), end(`voice:${n?.id}`, 'w'))).toBe(null);
  });

  it('allows a timing loop that can start independently via an any fallback', () => {
    const c = {
      ...comp([
        voice({
          id: 'a',
          patch: keys,
          loop: false,
          anchor: { start: { any: [{ after: 'b' }, { with: 'beat' }] } },
        }),
        voice({ id: 'b', patch: keys, loop: false }),
      ]),
      announced: [{ name: 'beat', at: 200 }],
    };
    expect(
      wired(c, new Map(), end('voice:a', 'e'), end('voice:b', 'w'))?.voices[1]?.anchor,
    ).toEqual({ start: { after: first('a') } });
  });

  it('refuses a cycle through a plain owner’s implicit end', () => {
    const c = comp(
      [
        voice({
          id: 'child',
          patch: keys,
          owner: 'holder',
          score: 's',
          anchor: { end: { with: { name: 'other', score: 's' } } },
        }),
        voice({ id: 'other', patch: keys, score: 's' }),
      ],
      [group({ id: 'holder', score: 's' })],
    );
    expect(wired(c, new Map(), end('group:holder', 'e'), end('voice:other', 'w'))).toBeNull();
  });

  it('refuses a wire that closes a loop of anchors', () => {
    const c = {
      ...base,
      voices: base.voices.map((v) =>
        v.id === 'a' ? { ...v, anchor: { start: { after: 'b' } } } : v,
      ),
    };
    const codes = flowOf(c).code;
    expect(wired(c, codes, end('voice:a', 'e'), end('voice:b', 'w'))).toBe(null);
    expect(wired(c, codes, end('voice:b', 'e'), end('voice:a', 'e'))).not.toBe(null);
  });

  it('refuses to anchor a voice to one outside its group, which blits never finds', () => {
    expect(wired(base, code, end('voice:a', 'e'), end('voice:k', 'e'))).toBe(null);
    expect(wired(base, code, end('group:s', 'e'), end('voice:a', 'w'))).not.toBe(null);
  });
});

it('wires an announcement ahead of a same-name voice and plays from the announcement', () => {
  const c = {
    ...comp([voice({ id: 'beat', patch: keys, start: 800 }), voice({ id: 'reply', patch: keys })]),
    announced: [{ name: 'beat', at: 200 }],
  };
  const next = wired(c, new Map(), end(markId(undefined, 'beat'), 's'), end('voice:reply', 'w'));
  if (next === null) throw new Error('expected the host mark wire');
  expect(next.voices[1]?.anchor).toEqual({ start: { with: { name: 'beat', resolver: 'first' } } });
  const built = compile(next, subjects);
  built.transport.sync(0);
  built.transport.sync(300);
  expect(liveOf(built, 300).at('reply', 'start')).toBe(200);
});

it('wires the host mark when a blend member has the same name', () => {
  const c = {
    ...comp([
      voice({ id: 'layer', patch: keys, role: 'mix' }),
      voice({ id: 'beat', patch: keys, role: 'mix' }),
    ]),
    blends: { mix: { code: '() => 0.5' } },
    announced: [{ name: 'beat', at: 500 }],
  };
  const next = wired(c, new Map(), end(markId(undefined, 'beat'), 's'), end('voice:layer', 'w'));
  expect(next?.voices.map((v) => v.anchor)).toEqual([
    { start: { with: { name: 'beat', resolver: 'first' } } },
    { start: { with: { name: 'beat', resolver: 'first' } } },
  ]);
});

it('accepts blank exact names in shorthand and explicit queries', () => {
  for (const withName of ['', { name: '' }]) {
    const placement = { start: { with: withName } };
    expect(parsePlacement(JSON.stringify(placement))).toEqual({ placement });
  }
});

it('allows a same-name query whose tag or writes filter excludes the asker', () => {
  const intro = voice({ id: 'intro', patch: keys });
  for (const filter of [{ tag: 'lead' }, { writes: 'turn' }]) {
    expect(
      waitsOnSelf(comp([intro]), intro, { start: { with: { name: 'intro', ...filter } } }),
    ).toBe(false);
  }
});

it('allows a time-based query when another candidate can place it independently', () => {
  const a = voice({ id: 'a', patch: keys });
  const b = voice({ id: 'b', patch: keys, tags: ['lead'], anchor: { start: { with: 'a' } } });
  const independent = voice({ id: 'c', patch: keys, tags: ['lead'], start: 200 });
  expect(
    // Blits checks `b` as it is cued, so the voice that frees it has to be cued by then.
    waitsOnSelf(comp([a, independent, b]), a, {
      start: { with: { tag: 'lead', resolver: 'earliest' } },
    }),
  ).toBe(false);
});

it.each(['scene', ''])('uses an explicit score to wire across different owners on %j', (score) => {
  const c = comp(
    [
      voice({ id: 'source', owner: 'left', score, patch: keys, loop: false }),
      voice({ id: 'target', owner: 'right', score, patch: keys }),
    ],
    [group({ id: 'left' }), group({ id: 'right' })],
  );
  const next = wired(c, new Map(), end('voice:source', 'e'), end('voice:target', 'w'));
  if (next === null) throw new Error('expected a score-qualified wire');
  const anchor = { start: { after: { name: 'source', score } } };
  expect(next.voices[1]?.anchor).toEqual(anchor);
  const edit = editOf(c, {
    clip: 'target',
    kind: 'link',
    link: { from: { clip: 'target', edge: 'start' }, to: { clip: 'source', edge: 'end' } },
  });
  expect(edit.voices[1]?.anchor).toEqual(anchor);
  const built = compile(next, subjects, { listed: false });
  try {
    built.transport.sync(0);
    built.transport.sync(600);
    expect(built.errors).toEqual([]);
    expect(liveOf(built, 600).at('target', 'start')).toBe(500);
  } finally {
    built.mix.close();
  }
});

it('wires a same-named voice to its announcement on the same score', () => {
  const c = {
    ...comp([voice({ id: 'beat', patch: keys })]),
    announced: [{ name: 'beat', at: 100 }],
  };
  const next = wired(c, new Map(), end(markId(undefined, 'beat'), 's'), end('voice:beat', 'w'));
  if (next === null) throw new Error('expected its own name to resolve to the host mark');
  const built = compile(next, subjects, { listed: false });
  try {
    built.transport.sync(0);
    built.transport.sync(200);
    expect(liveOf(built, 200).at('beat', 'start')).toBe(100);
  } finally {
    built.mix.close();
  }
});

it('retains the chosen announcement and declines an occurrence no resolver can select', () => {
  const c = {
    ...comp([voice({ id: 'reply', patch: keys })]),
    announced: [100, 300, 500].map((at) => ({ name: 'beat', at })),
  };
  const drop = (rank: number) =>
    wired(c, new Map(), end(markId(undefined, 'beat', rank), 's'), end('voice:reply', 'w'));
  expect(drop(1)).toBeNull();
  for (const [rank, at] of [
    [0, 100],
    [2, 500],
  ] as const) {
    const next = drop(rank);
    if (next === null) throw new Error('expected an expressible occurrence');
    const built = compile(next, subjects, { listed: false });
    try {
      built.transport.sync(0);
      built.transport.sync(600);
      expect(liveOf(built, 600).at('reply', 'start')).toBe(at);
    } finally {
      built.mix.close();
    }
  }
});

it('lets a first host announcement break a cycle through a same-named voice', () => {
  const c = {
    ...comp([
      voice({ id: 'lead', patch: keys, anchor: { start: { with: 'follower' } } }),
      voice({ id: 'follower', patch: keys }),
    ]),
    announced: [{ name: 'lead', at: 100 }],
  };
  const next = wired(c, new Map(), end(markId(undefined, 'lead'), 's'), end('voice:follower', 'w'));
  if (next === null) throw new Error('expected the first announcement wire');
  expect(next.voices[1]?.anchor).toEqual({ start: { with: { name: 'lead', resolver: 'first' } } });
  expectPlacement(next, 'follower', 100);
});

function expectPlacement(c: ReturnType<typeof comp>, id: string, at: number) {
  const built = compile(c, subjects, { listed: false });
  try {
    expect(built.handles.has(id)).toBe(true);
    built.transport.sync(0);
    built.transport.sync(600);
    expect(liveOf(built, 600).at(id, 'start')).toBe(at);
  } finally {
    built.mix.close();
  }
}

it.each([
  [
    [
      { name: 'beat', at: 100 },
      { name: 'beat', at: 300, tags: ['accent'] },
      { name: 'beat', at: 500, tags: ['accent'] },
    ],
    300,
  ],
  [
    [
      { name: 'beat', at: 300 },
      { name: 'beat', at: 100 },
      { name: 'beat', at: 500 },
    ],
    100,
  ],
  [
    [
      { name: 'beat', at: 300 },
      { name: 'beat', at: 500 },
      { name: 'beat', at: 100 },
    ],
    500,
  ],
])('wires a tagged or uniquely time-extreme middle occurrence', (announced, at) => {
  const c = {
    ...comp([voice({ id: 'reply', patch: keys })]),
    announced: structuredClone([...announced]),
  };
  const next = wired(c, new Map(), end(markId(undefined, 'beat', 1), 's'), end('voice:reply', 'w'));
  if (next === null) throw new Error('expected an expressible middle occurrence');
  expectPlacement(next, 'reply', at);
});

it('ignores omitted same-name items when wiring to the last announcement', () => {
  const c = {
    ...comp([
      voice({ id: 'beat', patch: { kind: 'fn', period: 500, writes: ['glow'], at: '=>' } }),
      voice({ id: 'reply', patch: keys }),
    ]),
    announced: [
      { name: 'beat', at: 100 },
      { name: 'beat', at: 500 },
    ],
  };
  const built = compile(c, subjects, { listed: false });
  try {
    expect(built.handles.has('beat')).toBe(false);
    const next = wired(
      c,
      new Map(),
      end(markId(undefined, 'beat', 1), 's'),
      end('voice:reply', 'w'),
    );
    if (next === null)
      throw new Error('expected the last announcement to resolve without the omitted voice');
    expectPlacement(next, 'reply', 500);
  } finally {
    built.mix.close();
  }
});

/** Where `id` starts in `c` when the host announces `name` at 50 ms as it plays. */
function startUnder(c: ReturnType<typeof comp>, id: string, name: string) {
  const built = compile(c, subjects, { listed: false });
  try {
    built.transport.sync(0);
    built.transport.sync(50);
    built.mix.announce(name);
    built.transport.sync(100);
    built.transport.sync(1000);
    return liveOf(built, 1000).at(id, 'start');
  } finally {
    built.mix.close();
  }
}

it('follows the voice or mark a wire came from when the host announces its name live', () => {
  const reply = voice({ id: 'reply', patch: keys });
  const source = comp([voice({ id: 'beat', patch: keys, loop: false }), reply]);
  const fromVoice = wired(source, new Map(), end('voice:beat', 'e'), end('voice:reply', 'w'));
  if (fromVoice === null) throw new Error('expected the voice wire');
  expect(startUnder(fromVoice, 'reply', 'beat')).toBe(500);

  const marked = { ...comp([reply]), announced: [{ name: 'beat', at: 300 }] };
  const beat = end(markId(undefined, 'beat'), 's');
  const fromMark = wired(marked, new Map(), beat, end('voice:reply', 'w'));
  if (fromMark === null) throw new Error('expected the mark wire');
  expect(startUnder(fromMark, 'reply', 'beat')).toBe(300);
});

it('names an announcement as the last of its tag, past a voice of its name too', () => {
  const reply = voice({ id: 'reply', patch: keys });
  const said = (tags: (string[] | undefined)[]) =>
    tags.map((tag, i) => ({ name: 'beat', at: 100 + 200 * i, ...(tag ? { tags: tag } : {}) }));
  const accent = ['accent'];
  const middle = { ...comp([reply]), announced: said([accent, accent, undefined]) };
  const beaten = {
    ...comp([reply, voice({ id: 'beat', patch: keys, start: 900 })]),
    announced: said([accent, accent, accent]),
  };
  for (const [c, rank, at] of [
    [middle, 1, 300],
    [beaten, 2, 500],
  ] as const) {
    const mark = end(markId(undefined, 'beat', rank), 's');
    const next = wired(c, new Map(), mark, end('voice:reply', 'w'));
    if (next === null) throw new Error('expected a tagged wire');
    expect(next.voices[0]?.anchor).toEqual({ start: { with: { name: 'beat', tag: 'accent' } } });
    expectPlacement(next, 'reply', at);
  }
});

it("draws a wire's anchor as one link to its voice until an announcement answers first", () => {
  const c = comp([voice({ id: 'a', patch: keys, loop: false }), voice({ id: 'b', patch: keys })]);
  const next = wired(c, new Map(), end('voice:a', 'e'), end('voice:b', 'w'));
  if (next === null) throw new Error('expected the wire');
  expect(timingOf(next).edges.map((e) => [e.from, e.to])).toEqual([['voice:a', 'voice:b']]);
  const link = { from: { clip: 'b', edge: 'start' }, to: { clip: 'a', edge: 'end' } };
  expect(linksOf(next)).toEqual([link]);
  const rival = { ...next, announced: [{ name: 'a', at: 100 }] };
  const mark = markId(undefined, 'a');
  // `first` picks the announcement made before the voice was cued, so no link reaches the voice.
  expect(Object.values(timingOf(rival).picks).map((p) => p.from)).toEqual([[mark]]);
  expect(linksOf(rival)).toEqual([]);
  expectPlacement(rival, 'b', 100);
});

it('references a blank custom mark but still requires a mark field', () => {
  const placement = { start: { of: 'intro', mark: '' } };
  expect(parsePlacement(JSON.stringify(placement))).toEqual({ placement });
  expect(parsePlacement('{"start":{"of":"intro"}}')).toHaveProperty('error');
  const c = comp([
    voice({ id: 'intro', patch: keys, marks: { '': 250 } }),
    voice({ id: 'follower', patch: keys, anchor: placement }),
  ]);
  const built = compile(c, subjects);
  built.transport.sync(0);
  const follower = built.handles.get('follower');
  expect(follower && built.mix.timing(follower).plays?.from).toBe(250);
  close(built);
});

it.each([undefined, 'song'])('wires tagged time extremes on score %s', (score) => {
  const scope = score === undefined ? {} : { score };
  const reply = voice({ id: 'reply', patch: keys, ...scope });
  const c = {
    ...comp([reply]),
    announced: [50, 300, 100, 500, 400, 600].map((at) => ({
      name: 'beat',
      at,
      ...scope,
      ...([300, 100, 500, 400].includes(at) ? { tags: ['accent'] } : {}),
    })),
  };
  for (const [rank, resolver] of [
    [2, 'earliest'],
    [3, 'latest'],
  ] as const) {
    const next = wired(
      c,
      new Map(),
      end(markId(score, 'beat', rank), 's'),
      end('voice:reply', 'w'),
    );
    expect(next?.voices[0]?.anchor).toEqual({
      start: { with: { name: 'beat', tag: 'accent', resolver } },
    });
  }
});

it('wires the latest authored beat when a same-named voice starts earlier', () => {
  const c = {
    ...comp([voice({ id: 'beat', patch: keys, start: 100 }), voice({ id: 'reply', patch: keys })]),
    announced: [
      { name: 'beat', at: 200 },
      { name: 'beat', at: 300 },
    ],
  };
  const next = wired(c, new Map(), end(markId(undefined, 'beat', 1), 's'), end('voice:reply', 'w'));
  expect(next?.voices[1]?.anchor).toEqual({
    start: { with: { name: 'beat', resolver: 'latest' } },
  });
});
