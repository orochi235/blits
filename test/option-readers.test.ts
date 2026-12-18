import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Options of which a host gives one form or another are told apart in one module, which refuses two
// forms and reads a field left undefined as one left out. The rest of the engine reads what it made.
// Two readers of the same fields drift apart, which is the defect these rules stand against.
const src = new URL('../src/', import.meta.url);
const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.ts') && !path.startsWith('types'))
  .map((path) => ({ path, text: readFileSync(new URL(path, src), 'utf8') }));

const rules: { what: string; type: RegExp; homes: string[] }[] = [
  // A module that names the type can read it; these name it only to take it in or hand it on.
  {
    what: 'an anchor',
    type: /\b(?:Anchor|Placement)\b/,
    homes: [
      'engine/time/anchor.ts',
      'engine/mix/describe.ts',
      'engine/time/place.ts',
      'index.ts',
      'show.ts',
    ],
  },
  {
    what: 'a fade',
    type: /\b(?:FadeOptions|MuteOptions|VoiceFade|SubjectFade)\b/,
    homes: [
      'engine/voice/fade-options.ts',
      'engine/voice/handle.ts',
      'engine/mix/mixer.ts',
      'index.ts',
    ],
  },
];

/** The module's code, with its comments taken out. */
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

/** What a module takes from the public types, by import or export. */
const taken = (text: string) =>
  [...text.matchAll(/\{([^{}]*)\} from '[^']*types(?:\.js|\/\w+\.js)'/g)].map((m) => m[1]).join();

const FORMS = 'of|after|with|before|all|any|bezier|linear|steps|subject|subjects|target|deadline';

/** Every `'form' in x`, which tells an option left undefined from one left out. */
const byKey = new RegExp(`'(?:${FORMS})' in \\w+`, 'g');
/** Every test of whether an object has one form or another. */
const byValue =
  /\.(?:after|with|before|all|any|bezier|linear|steps)\s*[!=]==\s*undefined|\.(?:all|any) \?\?/g;

const found = (pattern: RegExp) =>
  files.flatMap(({ path, text }) =>
    [...code(text).matchAll(pattern)].map((m) => `${path}: ${m[0]}`),
  );

test.each(rules)('$what is read by its own module alone', ({ type, homes }) => {
  const naming = files.filter(({ text }) => type.test(taken(code(text)))).map(({ path }) => path);
  expect(naming.sort()).toEqual([...homes].sort());
});

test('no form is told by whether its key is there', () => {
  expect(found(byKey).sort()).toEqual([
    // Refuses a fade's subject given as undefined, which would fade everybody.
    "engine/voice/fade-options.ts: 'subject' in opts",
    // Data of the library's own, which holds one key or the other.
    "values/motion/easing/penner.ts: 'bezier' in ease",
  ]);
});

test('no form is told by its field outside the module that reads it', () => {
  // The tape's own joined stretches have an `after`, which is no anchor's.
  expect(found(byValue)).toEqual(['engine/time/transport/joined.ts: .after !== undefined']);
});

test('every spec a voice is made from is read first', () => {
  const makes = files.filter(({ text }) => /new Voice<I, O>\(/.test(code(text)));
  const callers = makes.map(({ path }) => path).sort();
  expect(callers).toEqual(['engine/voice/cue.ts', 'engine/voice/gone/revive.ts']);
  for (const { text } of makes) expect(text).toMatch(/\breadSpec\(/);
});
