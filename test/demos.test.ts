import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const site = new URL('../site/src/', import.meta.url);

/** What a demo is written on: the modules that may listen, ask for frames, and read a clock. */
const harness = new Set([
  'live/loop.ts',
  'live/demo.ts',
  'live/gpu-demo.ts',
  'live/play.ts',
  'live/settle.ts',
  'live/gpu-grid.ts',
  'live/examples/preview-picks.ts',
]);

/** Files that are no demo, or whose subject is what the harness does, and why. */
const apart: Record<string, string> = {
  'live/guides/frame-loop.ts': 'shows a ticker, which is the frame loop here',
  'live/logo.ts': "the site's sign, which naps, follows the pointer, and survives a lost GPU",
  'explainers/score/sing.ts': 'books sound on an audio clock, and unlocks it on a press',
};

const demos = readdirSync(site, { recursive: true, encoding: 'utf8' })
  .filter(
    (path) =>
      /^(?:live|explainers)\/.*\.tsx?$/.test(path) &&
      !/\.test\.tsx?$|test-clock\.ts$/.test(path) &&
      !path.startsWith('explainers/kit/') &&
      !harness.has(path) &&
      apart[path] === undefined,
  )
  .sort();
const template = /`(?:[^`\\$]|\\[\s\S]|\$(?!\{)|\$\{(?:[^`{}]|\{[^`{}]*\})*\})*`/g;
/** A file with its template text left out, innermost first, since WGSL has a `let` of its own. */
function read(path: string): string {
  let text = readFileSync(new URL(path, site), 'utf8');
  for (let was = ''; was !== text; ) {
    was = text;
    text = text.replace(template, "''");
  }
  return text;
}

// What the harness does for a demo: painting after a seek or a wake, frames, input, and time.
const reaches: Record<string, RegExp> = {
  onSeek: /\.onSeek\(/,
  onWake: /\.onWake\(/,
  frame: /\brequestAnimationFrame\(/,
  listener: /\.addEventListener\(/,
  timer: /\bset(?:Timeout|Interval)\(/,
  hook: /\buse(?:State|Ref|Reducer)\b[(<]/,
  clock: /\b(?:performance|Date)\.now\(/,
};

const reachReasons: Record<string, string[]> = {
  'passes clock events to the harness while updating the grid controls and capped paint': [
    'live/guides/frame-loop-grid.ts: onSeek',
    'live/guides/frame-loop-grid.ts: onWake',
  ],
  'written on `loop` alone, for a first page with no harness to explain': [
    'live/start-dom.ts: listener',
  ],
  'watches the window or the pointer, which no seek moves': [
    'live/guides/react-stage.tsx: listener',
    'live/guides/three-fit.ts: listener',
  ],
  "React's own way to hold a mix and its elements, with what it shows read from the mix each paint":
    ['live/guides/react-stage.tsx: hook'],
  'a request, which the world answers in its own time': [
    'live/guides/status-lights.ts: clock',
    'live/guides/status-lights.ts: listener',
  ],
};

/**
 * Each thing a demo keeps between frames, as `file: name`: a `let` that a function nested below it
 * assigns, and a `Map` or `Set` it starts empty. Biome's indentation is the scope.
 */
function keeps(path: string): string[] {
  const lines = read(path).split('\n');
  const out = new Set<string>();
  lines.forEach((line, i) => {
    const indent = line.search(/\S/);
    const made = /^\s*(?:export )?const (\w+)(?:: [^=]+)? = new (?:Map|Set)\b[^(]*\(\);$/.exec(
      line,
    );
    if (made) out.add(`${path}: ${made[1]}`);
    const held = /^\s*let (\w+)\b/.exec(line);
    if (!held) return;
    const writes = new RegExp(
      `(?<![\\w.]|(?:const|let) )${held[1]}(?:\\s*(?:[-+*/%]|\\?\\?|\\|\\||&&)?=(?![=>])|\\+\\+|--)`,
    );
    // Whether a function opened between the `let` and the write, and still encloses it.
    const open: number[] = [];
    for (let j = i + 1; j < lines.length; j++) {
      const text = lines[j] as string;
      const at = text.search(/\S/);
      if (at < 0) continue;
      if (at < indent) break;
      while (open.length > 0 && at <= (open.at(-1) as number)) open.pop();
      const opens =
        /=>|\bfunction\b|^\s*(?:get |set )?\w*\([^)]*\)(?:: [^{]+)? \{$|^\s*\): .*\{$/.test(text);
      const head = /=>\s*\{?$/.test(text) ? '' : text.slice(text.indexOf('=>') + 2);
      if (writes.test(open.length > 0 ? text : opens ? head : '')) {
        out.add(`${path}: ${held[1]}`);
        break;
      }
      if (opens && /[{(]$/.test(text)) open.push(at);
    }
  });
  return [...out];
}

const keepReasons: Record<string, string[]> = {
  'where the viewer is: the pointer, the focus, and what the viewer asked to read': [
    'live/examples/glow.ts: hovered',
    'live/guides/debugging.ts: picked',
    'live/guides/patch-library.ts: pointer',
    'live/guides/react-stage.tsx: focused',
    'live/guides/react-stage.tsx: pointed',
    'live/guides/three.ts: focused',
    'live/guides/three.ts: pointer',
    'live/start/field.ts: client',
  ],
  'how far a slider reaches, which a seek back leaves as it was': [
    'live/guides/in-order.ts: far',
    'live/guides/scrubbing.ts: latest',
  ],
  'a request, its replies, and the network, which go on while the mix is rewound': [
    'live/guides/status-lights.ts: before',
    'live/guides/status-lights.ts: fails',
    'live/guides/status-lights.ts: dirty',
    'live/guides/status-lights.ts: pending',
  ],
  'where a choice made before the GPU is ready waits for its mix': [
    'live/examples/blend-modes.ts: chosen',
    'live/examples/blend-modes.ts: select',
    'live/examples/hit-flash.ts: chosen',
    'live/examples/hit-flash.ts: select',
    'live/examples/number-rules.ts: chosen',
    'live/examples/number-rules.ts: select',
    'live/examples/light-board.ts: looks',
    'live/examples/stack-order.ts: choose',
    'live/examples/threshold-wipe.ts: remix',
  ],
  'made again from the pick its paint finds playing': [
    'live/examples/blend-modes.ts: large1',
    'live/examples/hit-flash.ts: grid',
    'live/examples/number-rules.ts: large1',
    'live/examples/stack-order.ts: mode',
    'live/examples/stack-order.ts: order',
    'live/examples/threshold-wipe.ts: chosen',
    'live/examples/threshold-wipe.ts: grid',
  ],
  'a record of what was drawn last, to skip drawing it again': [
    'live/examples/stack-order.ts: drawnAt',
    'live/examples/stack-order.ts: drawnStamp',
    'live/guides/in-order.ts: count',
  ],
  'set once and looked up after': [
    'explainers/Role.tsx: curves',
    'explainers/hues.ts: clock',
    'explainers/hues.ts: logo',
    'live/guides/status-lights.ts: byQuery',
    'live/guides/status-lights.ts: names',
    'live/guides/status-lights.ts: states',
  ],
  'setup, teardown, and layout, over before a frame or after the last': [
    'explainers/score/instrument.ts: ended',
    'explainers/score/song.ts: onset',
    'explainers/score/stage.ts: ball',
    'explainers/score/stage.ts: x',
    'live/examples/light-board-looks.ts: ordered',
    'live/guides/three-fit.ts: fitted',
    'live/guides/three-fit.ts: query',
    'live/guides/three.ts: pickingOwner',
    'live/start/field.ts: width',
  ],
  "the capped lane's next frame, taken by the sync it was asked in": [
    'live/guides/frame-loop-grid.ts: queued',
    'live/guides/frame-loop-grid.ts: cappedTicked',
    'live/guides/frame-loop-grid.ts: cappedSeek',
    'live/guides/frame-loop-grid.ts: cappedRebase',
    'live/guides/frame-loop-grid.ts: playback',
  ],
};
const listed = (reasons: Record<string, string[]>) => Object.values(reasons).flat().sort();

test('every template is found, so the rules below read all the code there is', () => {
  expect(demos.filter((path) => read(path).includes('`'))).toEqual([]);
});

test('a demo leaves repainting, frames, input, and time to the harness', () => {
  const found = demos.flatMap((path) => {
    const text = read(path);
    return Object.keys(reaches)
      .filter((name) => (reaches[name] as RegExp).test(text))
      .map((name) => `${path}: ${name}`);
  });
  expect(found.sort()).toEqual(listed(reachReasons));
});

test('what a demo keeps outside its mix is listed here with its reason', () => {
  expect(demos.flatMap(keeps).sort()).toEqual(listed(keepReasons));
});

test('a file set apart still does what it is set apart for', () => {
  const idle = [...harness, ...Object.keys(apart)].filter(
    (path) =>
      path !== 'live/examples/preview-picks.ts' &&
      !Object.values(reaches).some((reach) => reach.test(read(path))) &&
      keeps(path).length === 0,
  );
  expect(idle).toEqual([]);
});

test('the browser check covers every demo on a page, in the order the page has them', () => {
  const pages = readdirSync(new URL('pages/', site), { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.mdx'))
    .sort();
  const shown = pages.flatMap((path) => {
    const page = path.replace(/(?:\/index)?\.mdx$/, '');
    const text = readFileSync(new URL(`pages/${path}`, site), 'utf8');
    const explainers = new Set(
      [...text.matchAll(/^import (.+?) from ['"][^'"]*\/explainers\/[^'"]+['"]/gm)].flatMap(
        (m) => m[1]?.match(/[A-Z]\w*/g) ?? [],
      ),
    );
    return [...text.matchAll(/<([A-Z]\w*)\b([^>]*)>/g)].flatMap(
      ([, component = '', attrs = '']) => {
        if (component === 'Live') {
          const of = attrs.match(/\bof="([^"]+)"/)?.[1];
          return of ? [`${page}: live ${of}`] : [];
        }
        return explainers.has(component) ? [`${page}: explainer ${component}`] : [];
      },
    );
  });
  const list = readFileSync(new URL('../scripts/panel-demos.json', site), 'utf8');
  const checked = (JSON.parse(list) as { page: string; of: string; explainer?: boolean }[]).map(
    ({ page, of, explainer }) => `${page}: ${explainer ? 'explainer' : 'live'} ${of}`,
  );
  for (const page of new Set(pages.map((path) => path.replace(/(?:\/index)?\.mdx$/, '')))) {
    const on = (list: string[]) => list.filter((entry) => entry.startsWith(`${page}: `));
    expect(on(checked), page).toEqual(on(shown));
  }
  expect(checked).toHaveLength(shown.length);
});
