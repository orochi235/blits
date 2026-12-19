import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Shared by the lifecycle tables here and in each companion's tests: what each member of a public
// object does once the host has ended it. `docs/superpowers/specs/2026-12-18-lifecycle-design.md`
// has the rules the tables hold to.

// biome-ignore lint/suspicious/noExplicitAny: each member is called by name
type Any = any;

/** The public names an exported interface or class declares, read from its source. */
export function membersOf(file: URL, name: string): string[] {
  const text = readFileSync(file, 'utf8');
  const body = new RegExp(
    `^export (?:interface|class) ${name}\\b[^{]*\\{\\n([\\s\\S]*?)^\\}`,
    'm',
  ).exec(text);
  if (body === null) throw new Error(`no interface or class ${name} in ${file.pathname}`);
  const names = [...(body[1] as string).matchAll(/^ {2}(?:readonly |get )?(\w+)\??(?=[<(:])/gm)];
  return [...new Set(names.map((m) => m[1] as string))].filter((n) => n !== 'constructor').sort();
}

/**
 * An object its host has ended, and what each member does from then on. `refuses` throw, as they
 * would start something. `quiet` do nothing, and `answers` still answer.
 */
export interface Ended {
  members: () => string[];
  make: () => Any;
  refuses?: Record<string, (x: Any) => unknown>;
  quiet?: Record<string, (x: Any) => unknown>;
  answers?: Record<string, (x: Any) => unknown>;
}

/** Holds `thing` to its table, and the table to every member the thing has. */
export function holdsEnded(name: string, thing: Ended): void {
  describe(name, () => {
    it('says what every member does', () => {
      const said = { ...thing.refuses, ...thing.quiet, ...thing.answers };
      expect(Object.keys(said).sort()).toEqual(thing.members());
    });
    for (const [member, call] of Object.entries(thing.refuses ?? {}))
      it(`refuses ${member}`, () => {
        const ended = thing.make();
        expect(() => call(ended)).toThrow(/^blits(?:-\w+)?: /);
      });
    for (const [member, call] of Object.entries(thing.quiet ?? {}))
      it(`does nothing on ${member}`, () => {
        const ended = thing.make();
        expect(() => call(ended)).not.toThrow();
      });
    for (const [member, call] of Object.entries(thing.answers ?? {}))
      it(`answers ${member}`, () => {
        expect(call(thing.make())).toBeDefined();
      });
  });
}
