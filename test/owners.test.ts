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
    'engine/lanes/keys/fill.ts: marks',
    'engine/lanes/keys/keyrows.ts: eased',
    'engine/lanes/keys/keyrows.ts: timed',
    'engine/mix/held-poses.ts: epochs',
    'engine/mix/move.ts: frames',
    'engine/time/grid.ts: revision',
    'gpu/shader-patch.ts: made',
  ],
  'a switch a bench, a test or the platform sets': [
    'engine/lanes/pull/written.ts: refused',
    'engine/lanes/qualify.ts: callsOff',
    'engine/voice/records/everyone.ts: shareFrames',
    'gpu/anchors.ts: least',
    'gpu/weight.ts: reads',
  ],
  'written and read with no callback between': [
    'values/geometry/turns.ts: held',
    'values/geometry/turns.ts: other',
    'values/motion/laws/closed.ts: dys',
    'values/motion/laws/closed.ts: ys',
    'values/motion/motions.ts: shared',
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
