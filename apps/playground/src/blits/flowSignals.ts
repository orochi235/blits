import type { Flow, FlowEdge, FlowNode } from '@pg/widgets/FlowDiagram/types';
import { parseExpressionAt, tokenizer, tokTypes } from 'acorn';
import { type AstNode, freeOf, isAst } from './ast';
import type { Expr, Level } from './composition';
import { EXPR_NAMES } from './expr';
import { levelParams } from './params';

const OPS = new Set(['gate', 'lag', 'around', 'peak', 'slew']);
/** A voice's fields that act on what it plays, in the order they act: when, then who, then how much. */
export const STEPS = ['stagger', 'target', 'weight'] as const;

const MAX_LABEL = 28;

const clip = (s: string) => {
  const flat = s.replace(/\s+/g, ' ').trim();
  return flat.length > MAX_LABEL ? `${flat.slice(0, MAX_LABEL - 1)}…` : flat;
};
const bodyOf = (code: string) => code.replace(/^\s*(\([^)]*\)|\w+)\s*=>\s*/, '');

const calleeOf = (n: AstNode): string | null =>
  n.type === 'CallExpression' && isAst(n.callee) && n.callee.type === 'Identifier'
    ? (n.callee.name as string)
    : null;

/** `n` without the parentheses around it. */
const unwrapped = (n: AstNode): AstNode =>
  n.type === 'ParenthesizedExpression' && isAst(n.expression) ? unwrapped(n.expression) : n;

function levelNameOf(n: AstNode): string | null {
  if (calleeOf(n) !== 'level') return null;
  const [arg] = n.arguments as AstNode[];
  return arg?.type === 'Literal' && typeof arg.value === 'string' ? arg.value : null;
}

function argText(n: AstNode, code: string): string {
  if (n.type !== 'ObjectExpression') return code.slice(n.start, n.end);
  return (n.properties as AstNode[])
    .map((p) => {
      const key = isAst(p.key) ? code.slice(p.key.start, p.key.end) : '';
      const value = isAst(p.value) ? code.slice(p.value.start, p.value.end) : '';
      return `${key} ${value}`;
    })
    .join(', ');
}

/** The expression `code` is, or null when it is not one: what `compileExpr` compiles, so a
 *  comment after it or parentheses around it are still the expression. */
function parse(code: string): AstNode | null {
  try {
    const opts = { ecmaVersion: 'latest', preserveParens: true } as const;
    const root = parseExpressionAt(code, 0, opts) as unknown as AstNode;
    const rest = tokenizer(code.slice(root.end), opts).getToken();
    return rest.type === tokTypes.eof ? root : null;
  } catch {
    return null;
  }
}

/** A flow, with the source of each node that stands for a signal: a level, a signal call that
 *  reads only what `compileExpr` binds, or a whole `weight`. */
export interface SignalFlow extends Flow {
  code: ReadonlyMap<string, string>;
}

export class Builder {
  readonly nodes = new Map<string, FlowNode>();
  readonly edges = new Map<string, FlowEdge>();
  readonly code = new Map<string, string>();
  constructor(private readonly levels: ReadonlyMap<string, Level>) {}

  node(n: FlowNode): string {
    if (!this.nodes.has(n.id)) this.nodes.set(n.id, n);
    return n.id;
  }

  /** An edge; one with a `port` carries a parameter into that named input of `to`. */
  edge(from: string, to: string, label?: string, port?: string) {
    const id = `${from}->${to}${label ? `:${label}` : ''}`;
    if (!this.edges.has(id))
      this.edges.set(id, {
        id,
        from,
        to,
        ...(label ? { label } : {}),
        ...(port ? { param: true, port } : {}),
      });
  }

  level(name: string): string {
    const l = this.levels.get(name);
    this.code.set(`level:${name}`, `level(${JSON.stringify(name)})`);
    return this.node({
      id: `level:${name}`,
      kind: 'level',
      label: name,
      ...(l ? { params: levelParams(l) } : { detail: 'missing: reads 0', faulted: true }),
    });
  }

  /** The node a signal call stands for, or null when `n` is not one. */
  signal(at: AstNode, code: string, path: string): string | null {
    const n = unwrapped(at);
    const name = levelNameOf(n);
    if (name !== null) return this.level(name);
    const op = calleeOf(n);
    if (op === null || !OPS.has(op)) return null;
    const parts: string[] = [];
    const inputs: string[] = [];
    for (const [i, arg] of (n.arguments as AstNode[]).entries()) {
      const input = this.signal(arg, code, `${path}.${i}`);
      if (input !== null) inputs.push(input);
      else {
        parts.push(argText(arg, code));
        inputs.push(...this.inputs(arg, code, `${path}.${i}`));
      }
    }
    const id = this.node({
      id: `sig:${path}`,
      kind: 'signal',
      label: clip(`${op}(${parts.join(', ')})`),
    });
    // Only a call that reads nothing but compileExpr's names still compiles copied elsewhere.
    if ([...freeOf(n)].every((x) => EXPR_NAMES.has(x)))
      this.code.set(id, code.slice(n.start, n.end));
    for (const input of inputs) this.edge(input, id);
    return id;
  }

  /** Every outermost signal call under `root`. */
  inputs(root: AstNode, code: string, path: string): string[] {
    const found: string[] = [];
    let k = 0;
    const walk = (n: AstNode) => {
      const id = this.signal(n, code, `${path}.${k}`);
      if (id !== null) {
        k++;
        if (!found.includes(id)) found.push(id);
        return;
      }
      for (const v of Object.values(n)) {
        if (Array.isArray(v)) for (const c of v) isAst(c) && walk(c);
        else if (isAst(v)) walk(v);
      }
    };
    walk(root);
    return found;
  }

  /** The node of `expr`, which `field` of `owner` is: a voice's, a group's or a blend's node id. */
  field(owner: string, field: (typeof STEPS)[number], expr: Expr): string {
    const path = `${owner}:${field}`;
    const root = parse(expr.code);
    const whole = root && this.signal(root, expr.code, `${path}:0`);
    if (whole) return whole;
    const id = this.node({
      id: `expr:${path}`,
      kind: 'expr',
      label: clip(bodyOf(expr.code)),
      ...(root ? {} : { faulted: true }),
    });
    if (root && field === 'weight') this.code.set(id, expr.code);
    if (root) for (const input of this.inputs(root, expr.code, `${path}:e`)) this.edge(input, id);
    return id;
  }
}
