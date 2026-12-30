import { level } from '@msb235/blits';
import { compileExpr } from '@pg/blits/expr';
import { type Subject, subjectsOf } from '@pg/blits/stage';
import { describe, expect, it } from 'vitest';

const scope = { level: () => level<Subject>() };

describe('compileExpr', () => {
  it('compiles an arrow function of the subject', () => {
    const r = compileExpr<(s: { col: number }) => number>({ code: '(s) => s.col * 80' }, scope, 0);
    if ('error' in r) throw new Error(r.error);
    expect(r.fn({ col: 2 })).toBe(160);
  });

  it('reports a syntax error with no function', () => {
    const r = compileExpr({ code: '(s) => s.col *' }, scope, 0);
    expect('error' in r && r.error.length > 0).toBe(true);
  });

  it('reports the author line of a syntax error', () => {
    const r = compileExpr({ code: '(phase) => {\n  return { turn: phase * 360 +\n}' }, scope, 0);
    expect('error' in r && r.line).toBe(3);
    const two = compileExpr({ code: '(s) =>\n  s.col * * 2' }, scope, 0);
    expect('error' in two && two.line).toBe(2);
    const one = compileExpr({ code: '(s) => s.col *' }, scope, 0);
    expect('error' in one && one.line).toBe(1);
  });

  it('reports the author line of a throw while evaluating', () => {
    const r = compileExpr({ code: '(\n(() => { throw new Error("early"); })())' }, scope, 0);
    expect(r).toEqual({ error: 'early', line: 2 });
  });

  it('reports the author line of a SyntaxError thrown while evaluating', () => {
    const r = compileExpr({ code: '(\n(() => { JSON.parse("{"); })())' }, scope, 0);
    expect('error' in r && r.line).toBe(2);
  });

  it('reports code that is not a function', () => {
    const r = compileExpr({ code: '42' }, scope, 0);
    expect(r).toEqual({ error: 'must be a function', line: null });
  });

  it('refuses an async function, and counts a promise returned as a fault', async () => {
    const a = compileExpr({ code: 'async () => { throw new Error("bad weight"); }' }, scope, 0);
    expect(a).toEqual({ error: 'must not be async or a generator', line: null });
    const p = compileExpr<() => number>({ code: '() => Promise.reject(new Error("x"))' }, scope, 0);
    if ('error' in p) throw new Error(p.error);
    expect(p.fn()).toBe(0);
    expect(p.faults.count).toBe(1);
    await new Promise((r) => setTimeout(r, 0));
  });

  it('rests a call that throws, counts it, and keeps the first message', () => {
    const r = compileExpr<(s: { col: number }) => number>(
      { code: '(s) => { if (s.col > 0) throw new Error("boom " + s.col); return 1; }' },
      scope,
      0,
    );
    if ('error' in r) throw new Error(r.error);
    expect(r.fn({ col: 0 })).toBe(1);
    expect(r.fn({ col: 1 })).toBe(0);
    expect(r.fn({ col: 2 })).toBe(0);
    expect(r.faults).toEqual({ count: 2, first: 'boom 1' });
  });

  it('keeps answering for the rest of a stage when some subjects throw', () => {
    const subjects = subjectsOf({ kind: 'dots', cols: 4, rows: 3 });
    const r = compileExpr<(s: Subject) => number>(
      { code: '(s) => (s.col < 2 ? s.col * 80 : s.col.foo.bar)' },
      scope,
      -1,
    );
    if ('error' in r) throw new Error(r.error);
    const out = subjects.map((s) => r.fn(s));
    expect(out).toEqual(subjects.map((s) => (s.col < 2 ? s.col * 80 : -1)));
    expect(r.faults.count).toBe(6);
    expect(r.faults.first).toMatch(/bar/);
  });

  it('has the signal makers and level in scope', () => {
    const r = compileExpr({ code: 'slew(level("mouse"), { riseMs: 100 })' }, scope, 0);
    if ('error' in r) throw new Error(r.error);
    expect(typeof r.fn).toBe('function');
  });

  it('keeps the input mark of a signal built from a level', () => {
    const marked = compileExpr({ code: 'lag(level("mouse"), { riseMs: 50 })' }, scope, 0);
    const plain = compileExpr({ code: '(s) => s.x' }, scope, 0);
    if ('error' in marked || 'error' in plain) throw new Error('did not compile');
    expect((marked.fn as { input?: boolean }).input).toBe(true);
    expect((plain.fn as { input?: boolean }).input).toBeUndefined();
  });

  it('marks an expression that reads a level inline as an input', () => {
    const inline = compileExpr({ code: '(s) => level("amount")(s)' }, scope, 0);
    if ('error' in inline) throw new Error(inline.error);
    expect((inline.fn as { input?: boolean }).input).toBe(true);
  });
});

it.each([
  's => (0, level)("gain")(s)',
  's => { const read = level; return read("gain")(s); }',
  String.raw`s => l\u0065vel("gain")(s)`,
])('tracks level reads through %s', (code) => {
  const made = compileExpr({ code }, scope, 0);
  if ('error' in made) throw new Error(made.error);
  expect((made.fn as { input?: boolean }).input).toBe(true);
});

it('returns the fallback when the thrown error’s message getter also throws', () => {
  const code = '() => { throw new (class extends Error { get message() { throw 1; } })(); }';
  const made = compileExpr<() => number>({ code }, scope, 0);
  if ('error' in made) throw new Error(made.error);
  expect(made.fn()).toBe(0);
  expect(made.faults).toEqual({ count: 1, first: '[object Error]' });
});

it('accepts a synchronous function with a throwing constructor getter', () => {
  const code =
    'Object.defineProperty(() => 1, "constructor", { get() { throw Error("broken"); } })';
  const made = compileExpr<() => number>({ code }, scope, 0);
  if ('error' in made) throw new Error(made.error);
  expect(made.fn()).toBe(1);
});

it('reports an input getter that throws during compilation', () => {
  const code = 'Object.defineProperty(() => 1, "input", { get() { throw Error("broken"); } })';
  expect(compileExpr({ code }, scope, 0)).toMatchObject({ error: 'broken' });
});

it('stores a text message when an Error has a non-text message', () => {
  const code = '() => { throw Object.assign(new Error(), { message: { reason: "bad value" } }); }';
  const result = compileExpr<() => number>({ code }, scope, 0);
  if ('error' in result) throw new Error(result.error);
  expect(result.fn()).toBe(0);
  expect(result.faults.first).toBe('[object Object]');
});

it('locates a syntax error after a valid new.target', () => {
  const code = '() => {\n  const target = new.target;\n  return 1 + ;\n}';
  expect(compileExpr({ code }, scope, 0)).toMatchObject({ line: 3 });
});

it('refuses an async initializer without letting its rejection escape', async () => {
  expect(compileExpr({ code: '(async () => { throw Error("setup"); })()' }, scope, 0)).toEqual({
    error: 'must be a function',
    line: null,
  });
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
});
