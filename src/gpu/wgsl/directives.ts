import { trimWgsl, wgslSpace } from './source.js';

export const SEVERITIES = ['off', 'info', 'warning', 'error'] as const;

export interface Diagnostic {
  readonly rule: string;
  readonly severity: (typeof SEVERITIES)[number];
}

/** Hoists the module directives at the beginning of one runner's authored helpers. */
export function shaderDirectives(src: string): {
  directives: (string | Diagnostic)[];
  declarations: string;
} {
  const pattern = new RegExp(
    String.raw`${wgslSpace}*(?:(enable|requires)${wgslSpace}+([^;]+)|diagnostic${wgslSpace}*\(([^;]*)\))${wgslSpace}*;`,
    'y',
  );
  const directives: (string | Diagnostic)[] = [];
  let end = 0;
  for (let match = pattern.exec(src); match !== null; match = pattern.exec(src)) {
    end = pattern.lastIndex;
    if (match[3] !== undefined) {
      const args = match[3].replace(new RegExp(wgslSpace, 'g'), '').replace(/,$/, '');
      const [level, rule, ...extra] = args.split(',');
      const severity = SEVERITIES.find((value) => value === level);
      if (rule && severity !== undefined && extra.length === 0) directives.push({ rule, severity });
      else directives.push(`diagnostic(${args});`);
    } else {
      for (const feature of (match[2] ?? '').split(',')) {
        const name = trimWgsl(feature);
        if (name !== '') directives.push(`${match[1]} ${name};`);
      }
    }
  }
  return { directives, declarations: src.slice(end) };
}
