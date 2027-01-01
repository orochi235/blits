import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// The mix's fields that are kept in step with its voice list, or with what `pull` last read, and
// the only modules that may assign each. A module that needs one changed calls its owner.
const owners: Record<string, string[]> = {
  named: ['roster.ts', 'chain.ts'],
  naming: ['roster.ts', 'chain.ts'],
  roleVoices: ['roster.ts'],
  anchored: ['roster.ts'],
  general: ['roster.ts', 'move.ts', 'chain.ts'],
  sharers: ['roster.ts', 'move.ts', 'everyone.ts'],
  owners: ['roster.ts'],
  detours: ['roster.ts'],
  pulled: ['pull.ts'],
  pulling: ['pull.ts'],
  pulledHeads: ['pull.ts'],
  pulledSlots: ['pull.ts'],
  pulledVersion: ['pull.ts'],
  pulledRelinks: ['pull.ts'],
};

/** Methods that change an array, a `Map`, a `Set` or a `Filed` in place. */
const mutators =
  'push|pop|shift|unshift|splice|sort|reverse|fill|copyWithin|set|add|delete|clear|file|unfile';
/** Functions that change the index passed them first, from named.ts. */
const changers = 'file|unfile';

const src = new URL('../src/', import.meta.url);

/** Every `field: module` where a module other than `mixer.ts` assigns or mutates a field of a mix. */
function assigned(): string[] {
  const out = new Set<string>();
  for (const path of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    const file = path.split('/').at(-1) ?? path;
    if (!file.endsWith('.ts') || file === 'mixer.ts') continue;
    const text = readFileSync(new URL(path, src), 'utf8');
    const mixes = new Set([...text.matchAll(/\b(\w+)\??: (?:readonly )?Mixer</g)].map((m) => m[1]));
    for (const name of mixes) {
      const field = `\\b${name}\\.(\\w+)`;
      const assign = new RegExp(
        `${field}(?:\\[[^\\]]*\\])?\\s*(?:[-+*/|&?]{0,2}=(?!=)|\\+\\+|--)`,
        'g',
      );
      const call = new RegExp(`${field}\\??\\.(?:${mutators})\\(`, 'g');
      const passed = new RegExp(`\\b(?:${changers})\\(${name}\\.(\\w+)`, 'g');
      for (const m of [...text.matchAll(assign), ...text.matchAll(call), ...text.matchAll(passed)])
        out.add(`${m[1]}: ${file}`);
    }
  }
  return [...out].sort();
}

test('a field of the mix with an owner is assigned by no other module', () => {
  const strays = assigned().filter((entry) => {
    const [field, file] = entry.split(': ') as [string, string];
    return owners[field] !== undefined && !owners[field].includes(file);
  });
  expect(strays).toEqual([]);
});

test('every owner named still assigns its field', () => {
  const found = new Set(assigned());
  const idle = Object.entries(owners).flatMap(([field, files]) =>
    files.filter((file) => !found.has(`${field}: ${file}`)).map((file) => `${field}: ${file}`),
  );
  expect(idle).toEqual([]);
});

test('a setting is made only by the engine, so a read outside play cannot drift from play', () => {
  const homes = ['engine/voice/setting.ts', 'engine/voice/sample-setting.ts'];
  const made = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((path) => {
    if (!path.endsWith('.ts') || path.startsWith('types/') || homes.includes(path)) return false;
    const text = readFileSync(new URL(path, src), 'utf8');
    // A setting of one's own is a class that says so, or a `keep` and a `send` given side by side.
    const given = (name: string) =>
      new RegExp(`^\\s*${name}(?:: .*=>|<.*\\{$|\\(.*\\{$)`, 'm').test(text);
    return /\bimplements Setting\b/.test(text) || (given('keep') && given('send'));
  });
  expect(made).toEqual([]);
});

test('only the time map turns a clock or a remap around', () => {
  const homes = ['engine/time/clock.ts', 'engine/time/map.ts', 'values/motion/easing/remap.ts'];
  const naming = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(
    (path) =>
      path.endsWith('.ts') &&
      /\b(?:timeWith|backWith|crossingWith|ownTimeFor)\b/.test(
        readFileSync(new URL(path, src), 'utf8'),
      ),
  );
  expect(naming.sort()).toEqual(homes);
});

test('only the list of them builds a stint, so every clock a voice was given is on it', () => {
  const homes = ['engine/time/old-clocks.ts', 'engine/time/stints.ts', 'engine/time/trim.ts'];
  const building = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((path) => {
    if (!path.endsWith('.ts')) return false;
    const text = readFileSync(new URL(path, src), 'utf8');
    // A literal with the fields only a stint has, or a list put in place of a voice's.
    return (
      /\bsince\b[^;{}]*\bsought\b[^;{}]*\}(?! = )/.test(
        text.replace(/\b(?:const|let) \{[^}]*\}/g, ''),
      ) || /\.stints\.(?:push|pop|splice|unshift|shift)\(/.test(text)
    );
  });
  expect(building.sort()).toEqual(homes);
});

// Each `let` a module may keep, by what makes it safe when a callback makes the same call again.
const kept: Record<string, string[]> = {
  'a count that only goes up': [
    'engine/history/pack.ts: scopeCount',
    'engine/history/pose-archive.ts: scope',
    'engine/lanes/keys/fill.ts: marks',
    'engine/lanes/keys/keyrows.ts: eased',
    'engine/lanes/keys/keyrows.ts: timed',
    'engine/mix/held-poses.ts: epochs',
    'engine/mix/move.ts: frames',
    'engine/mix/signals/signals.ts: projectionWake',
    'engine/time/grid.ts: revision',
    'engine/time/stints.ts: written',
    'engine/time/stops.ts: stopRevision',
    'gpu/shader-patch.ts: made',
    'values/motion/laws/stretch.ts: nextClock',
    'values/motion/laws/stretch.ts: nextEvent',
    'values/motion/laws/stretch.ts: versionOrder',
  ],
  'made once, by the first call to need it, and the same from then on': [
    'values/motion/laws/stretch.ts: pageSession',
  ],
  'a switch a bench, a test or the platform sets': [
    'engine/lanes/pull/written.ts: refused',
    'engine/lanes/qualify.ts: callsOff',
    'engine/voice/records/everyone.ts: shareFrames',
    'gpu/anchors.ts: least',
    'gpu/weight.ts: reads',
  ],
  'written and read with no callback between': [
    'values/motion/laws/closed.ts: dys',
    'values/motion/laws/closed.ts: ys',
    'values/motion/motions.ts: shared',
  ],
  'a stack each caller puts back in a finally': [
    'engine/mix/signals/signals.ts: peakRead',
    'values/motion/laws/chain.ts: releasing',
  ],
  'trials a fit takes only where they ask just what it would': ['engine/time/span-plan.ts: tried'],
};

test('what a call keeps while a callback may make it again is lent by nest.ts, not left in a `let`', () => {
  const found = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.ts'))
    .flatMap((path) => {
      // A shader's source is a template, with declarations of its own.
      const text = readFileSync(new URL(path, src), 'utf8').replace(
        /`(?:\\[\s\S]|[^\\`])*`/g,
        '``',
      );
      return [...text.matchAll(/^(?:export )?(?:let|var) (\w+)/gm)].map((m) => `${path}: ${m[1]}`);
    });
  expect(found.sort()).toEqual(Object.values(kept).flat().sort());
});

// Every table the engine holds a voice, a mix, a subject, a record or a motion patch strongly in, by what
// lets go of it. `test/released.test.ts` checks by garbage collection that they do.
const tables: Record<string, string[]> = {
  'one voice leaving for good, in gone/release.ts': ['engine/mix/mixer.ts: parters'],
  'a `Ref` gone/release.ts empties, so a late sweep holds no voice': [
    'engine/marks/marked.ts: base',
    'engine/marks/marked.ts: dirty',
    'engine/marks/marked.ts: fresh',
    'engine/voice/due.ts: refs',
    'engine/time/resolve.ts: owned',
  ],
  'the mark index, told of the voice by gone/release.ts': ['engine/marks/marked.ts: boundaries'],
  'the voice leaving `cued` or `gone`': [
    'engine/marks/scored.ts: by',
    'engine/marks/scored.ts: cued',
    'engine/marks/scored.ts: gone',
    'engine/marks/scored.ts: goneBy',
    'engine/time/resolve.ts: list',
    'engine/mix/mixer.ts: cued',
    'engine/mix/mixer.ts: general',
    'engine/mix/mixer.ts: gone',
    'engine/mix/mixer.ts: named',
    'engine/mix/mixer.ts: owners',
    'engine/mix/mixer.ts: playing',
    'engine/mix/mixer.ts: sharers',
    'engine/voice/gone/filed.ts: lists',
    'engine/voice/gone/filed.ts: seen',
    'engine/voice/gone/gone.ts: general',
    'engine/voice/gone/gone.ts: named',
    'engine/voice/gone/gone.ts: of',
  ],
  'the next move, sync or read': [
    'engine/mix/mixer.ts: balls',
    'engine/mix/mixer.ts: endFits',
    'engine/mix/mixer.ts: leapt',
    'engine/mix/mixer.ts: pins',
    'engine/mix/mixer.ts: retired',
    'engine/mix/mixer.ts: unbooked',
    'engine/mix/mixer.ts: unshown',
    'engine/mix/mixer.ts: pulled',
    'engine/mix/mixer.ts: pulling',
    'engine/mix/mixer.ts: pulledHeads',
    'engine/mix/mixer.ts: staggerFits',
    'engine/lanes/lanes.ts: offBounds',
    'engine/lanes/lanes.ts: offIndex',
    'engine/lanes/lanes.ts: offNamed',
    'engine/lanes/lanes.ts: touched',
  ],
  'the move that takes a retired voice off the list, by `pruneRetired`': [
    'engine/voice/due.ts: every',
  ],
  'the move that visits it, by `finishEvery`': ['engine/voice/due.ts: spare'],
  'the next pull, or `settle` once none is recorded': [
    'engine/lanes/pull/trail.ts: forgotten',
    'engine/lanes/pull/trail.ts: index',
    'engine/lanes/pull/trail.ts: list',
    'engine/lanes/pull/trail.ts: pulls',
  ],
  'the lanes qualifying again, or `bury` as the voice leaves': [
    'engine/lanes/crowd/crowd.ts: motions',
    'engine/lanes/crowd/crowd.ts: records',
    'engine/lanes/crowd/crowd.ts: voices',
    'engine/lanes/lane.ts: members',
    'engine/lanes/lane.ts: records',
    'engine/lanes/lanehost.ts: voices',
    'engine/lanes/lanes.ts: byId',
    'engine/lanes/lanes.ts: crowds',
    'engine/lanes/lanes.ts: dense',
    'engine/lanes/lanes.ts: lanes',
    'engine/lanes/lanes.ts: motionLanes',
    'engine/lanes/lanes.ts: motionSeats',
    'engine/lanes/lanes.ts: roles',
    'engine/lanes/lanes.ts: seats',
    'engine/lanes/lanes.ts: subjects',
  ],
  'the call that fills it, as it returns': [
    'engine/fold/roles/role.ts: helds',
    'engine/fold/roles/role.ts: mVoices',
    'engine/fold/roles/role.ts: voices',
    'engine/history/seek/seek.ts: bookers',
    'engine/history/seek/seek.ts: remade',
    'engine/lanes/pull/pull.ts: heads',
    'engine/lanes/pull/pull.ts: was',
    'engine/marks/course.ts: stages',
    'engine/mix/mixer.ts: asking',
    'engine/mix/mixer.ts: folding',
    'engine/mix/mixer.ts: linkHeld',
    'engine/mix/mixer.ts: linkVoices',
    'engine/mix/mixer.ts: linking',
    'engine/mix/mixer.ts: roleScratch',
    'engine/time/transport/book.ts: into',
    'engine/voice/records/relink.ts: linkHeld',
  ],
  'a drop of the subject, or its collection where it is an object': [
    'engine/history/seek/places.ts: at',
    'engine/history/seek/places.ts: refs',
    'engine/history/seek/restored.ts: went',
    'engine/mix/mixer.ts: chains',
    'engine/mix/mixer.ts: restStamps',
    'engine/subject/numbers.ts: refs',
    'engine/voice/stagger/stray-motions.ts: bySubject',
  ],
  'history no longer reaching it, or a seek': [
    'engine/history/host-touches.ts: subjects',
    'engine/history/seek/leavings.ts: by',
    'engine/history/seek/leavings.ts: list',
    'engine/history/seek/places.ts: bySubject',
    'engine/history/seek/places.ts: parked',
    'engine/history/seek/places.ts: placed',
    'engine/history/seek/places.ts: placements',
    'engine/history/seek/places.ts: unplaced',
    'engine/history/seek/restored.ts: at',
    'engine/history/seek/restored.ts: later',
    'engine/history/seek/restored.ts: standing',
    'engine/mix/mixer.ts: dozed',
    'engine/mix/mixer.ts: hostTouches',
    'engine/mix/mixer.ts: releasedMotions',
    'engine/mix/mixer.ts: staggerJournals',
    'engine/mix/mixer.ts: stepBatches',
    'engine/time/transport/joined.ts: mixes',
    'engine/voice/phase.ts: voices',
    'engine/voice/voice.ts: metRead',
    'engine/voice/stagger/staggers.ts: ahead',
    'engine/voice/stagger/staggers.ts: bySubject',
    'engine/voice/stagger/staggers.ts: last',
    'engine/voice/stagger/staggers.ts: list',
    'engine/voice/stagger/staggers.ts: reserved',
    'engine/voice/stagger/stray-subjects.ts: slots',
  ],
  'the recorded grouped call that remakes the mix, as the tape lets it go': [
    'engine/time/transport/joined.ts: journals',
  ],
  'the voice or plan holding it, which goes with it': [
    'engine/mix/signals/blend.ts: members',
    'engine/mix/signals/blend.ts: reads',
    'engine/subject/named.ts: list',
    'engine/subject/named.ts: places',
    'engine/time/span-plan.ts: kids',
    'engine/time/span-plan.ts: seen',
    'engine/time/span-plan.ts: waiting',
    'engine/voice/records/early.ts: strong',
    'engine/voice/records/early.ts: weak',
    'engine/voice/replaces.ts: going',
    'engine/voice/replaces.ts: lent',
    'engine/voice/voice.ts: met',
    'engine/voice/voice.ts: parted',
    'engine/voice/voice.ts: parts',
    'engine/voice/voice.ts: restedRecords',
    'engine/voice/voice.ts: subjects',
  ],
  'the host, by reading its events, closing its book, or dropping its mix': [
    'engine/mix/mixer.ts: bookers',
    'engine/mix/mixer.ts: sent',
    'engine/time/transport/book.ts: booked',
    'engine/time/transport/book.ts: marked',
    'engine/time/transport/book.ts: retired',
    'engine/time/transport/book.ts: tracks',
    'engine/time/transport/book.ts: voices',
    'engine/time/transport/transport.ts: members',
  ],
  'the read ahead or replay it belongs to, as that ends': [
    'engine/history/tape/ahead.ts: at',
    'engine/history/tape/copy.ts: line',
    'engine/history/tape/tape.ts: frame',
    'engine/history/tape/tape.ts: late',
    'engine/history/tape/tape.ts: members',
    'engine/history/tape/tape.ts: waiting',
    'engine/time/transport/transport.ts: replayJoins',
  ],
  'nothing: it holds only weak references': [
    'engine/mix/debug/tap.ts: pending',
    'engine/subject/named.ts: held',
    'engine/voice/gone/filed.ts: byList',
    'engine/voice/stagger/stray-motions.ts: asking',
    'engine/voice/stagger/stray-motions.ts: shared',
    'engine/voice/stagger/strays.ts: left',
  ],
};

/** Module-level tables that are not weak, by what bounds each. */
const shared: Record<string, string[]> = {
  'words that never change': [
    'gpu/wgsl/authored.ts: BOUND',
    'gpu/wgsl/authored.ts: INPUTS',
    'gpu/wgsl/authored.ts: KEYWORD_ARGS',
    'gpu/wgsl/authored.ts: MODULE',
    'gpu/wgsl/authored.ts: VARIABLE',
    'gpu/wgsl/members.ts: TAKEN',
    'gpu/wgsl/source.ts: access',
    'gpu/wgsl/source.ts: address',
    'gpu/wgsl/source.ts: control',
    'gpu/wgsl/source.ts: variable',
    'show.ts: ANCHOR_KEYS',
    'show.ts: ARC_KEYS',
    'show.ts: FADE_KEYS',
    'show.ts: KIND_KEYS',
    'show.ts: PIECE_KEYS',
    'show.ts: QUERY_KEYS',
    'testing/deep.ts: brands',
  ],
  'always empty, read where there is none': [
    'engine/history/seek/store.ts: noStrong',
    'engine/history/tape/stagger-branches.ts: NONE',
    'engine/marks/scored.ts: noVoices',
    'gpu/kernels.ts: NONE',
  ],
  'a size past which it is cleared': [
    'engine/lanes/keys/keyrows.ts: timings',
    'engine/lanes/pull/written.ts: made',
    'values/motion/motion.ts: writesOf',
  ],
  'the call that adds to it, as it returns': [
    'engine/history/tape/tape.ts: calling',
    'engine/history/tape/tape.ts: walking',
  ],
  'the next drag, which sweeps out each that ended, lost its pointer, or had its target collected':
    ['fling.ts: claims'],
  'nothing: it holds keys of what was collected': [
    'engine/mix/debug/tap.ts: collected',
    'engine/mix/debug/watch.ts: collected',
    'values/motion/laws/stretch.ts: expiredClocks',
  ],
  'the collector: it holds each clock weakly, and drops its entry once the clock is collected': [
    'values/motion/laws/stretch.ts: liveClocks',
  ],
};

test('a table that holds what a mix lets go of says what takes it off', () => {
  const held =
    /\b(?:Voice<|Mixer<|Member\b|Motions<|I\b|Subject<|Arc<|Entry<|Parked<|Placement|Left<|Seat<|Lane<|Crowd<|WaitingRef\b|Any\b)/;
  const found = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.ts') && path.startsWith('engine/'))
    .flatMap((path) => {
      const text = readFileSync(new URL(path, src), 'utf8');
      const field =
        /^ {2}(?:(?:private|public|protected|readonly|declare|override) )*(\w+)\??(: [^;\n]+?)?(?: = ([^;\n]*))?;$/gm;
      return [...text.matchAll(field)].flatMap(([, name, type = '', value = '']) => {
        const said = `${type} ${value}`;
        if (/=>/.test(type) || (type === '' && !/^new /.test(value))) return [];
        if (
          !/(?<!Weak)(?:Map|Set)<|\[\]|Filed<|Array<|Store<|PartedSubjects<|TouchSubjects</.test(
            said,
          ) ||
          !held.test(said)
        )
          return [];
        return [`${path}: ${name}`];
      });
    });
  expect([...new Set(found)].sort()).toEqual(Object.values(tables).flat().sort());
});

test('a table of a module is weak, or says what bounds it', () => {
  const found = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.ts'))
    .flatMap((path) =>
      [
        ...readFileSync(new URL(path, src), 'utf8').matchAll(
          /^(?:export )?const (\w+)(?:: [^=\n]+)? = new (?:Map|Set|Store|Filed|FinalizationRegistry)\b/gm,
        ),
      ].map((m) => `${path}: ${m[1]}`),
    );
  expect(found.sort()).toEqual(Object.values(shared).flat().sort());
});

test('only gone/release.ts lets go of a voice for good', () => {
  const steps = /\bdeparted\.add\(|\bmarkIx\.drop\(|\bref\.voice = |\bparters\.delete\(/;
  const taking = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(
    (path) => path.endsWith('.ts') && steps.test(readFileSync(new URL(path, src), 'utf8')),
  );
  // A dropped subject may empty a voice's ramps, which takes the voice off `parters` while it plays.
  expect(taking.sort()).toEqual(['engine/voice/drop.ts', 'engine/voice/gone/release.ts']);
});
