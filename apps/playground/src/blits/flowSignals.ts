import type { Flow, FlowEdge, FlowNode } from '@pg/widgets/FlowDiagram/types';
import {
  type AstNode,
  childrenOf,
  flatCode,
  freeReferences,
  isAst,
  parseExpression,
  unwrapped,
} from './ast';
import type { Expr, Level } from './composition';
import { EXPR_NAMES } from './expr';
import type { ChannelName } from './kit';
import { clipLabel, levelParams } from './params';

const GLOBALS = new Set([
  'Array',
  'ArrayBuffer',
  'BigInt',
  'BigInt64Array',
  'BigUint64Array',
  'Boolean',
  'DataView',
  'Date',
  'Error',
  'EvalError',
  'Float16Array',
  'Float32Array',
  'Float64Array',
  'Function',
  'Infinity',
  'Int8Array',
  'Int16Array',
  'Int32Array',
  'Intl',
  'JSON',
  'Map',
  'Math',
  'NaN',
  'Number',
  'Object',
  'Promise',
  'Proxy',
  'RangeError',
  'ReferenceError',
  'Reflect',
  'RegExp',
  'Set',
  'SharedArrayBuffer',
  'String',
  'Symbol',
  'SyntaxError',
  'TypeError',
  'URIError',
  'Uint8Array',
  'Uint8ClampedArray',
  'Uint16Array',
  'Uint32Array',
  'WeakMap',
  'WeakRef',
  'WeakSet',
  'decodeURI',
  'decodeURIComponent',
  'encodeURI',
  'encodeURIComponent',
  'globalThis',
  'isFinite',
  'isNaN',
  'parseFloat',
  'parseInt',
  'structuredClone',
  'undefined',
]);
const OPS = new Set(['input', 'gate', 'lag', 'around', 'peak', 'share', 'slew']);
/** A voice's fields that act on what it plays, in the order the mix asks them: who, then when, then how much. */
export const STEPS = ['target', 'stagger', 'weight'] as const;

const MAX_LABEL = 28;

const clip = (s: string) => clipLabel(flatCode(s), MAX_LABEL);

function bodyOf(parsed: ReturnType<typeof parseExpression>, code: string): string {
  if (parsed === null) return code;
  const root = unwrapped(parsed.root);
  return root.type === 'ArrowFunctionExpression' && isAst(root.body)
    ? parsed.source.slice(root.body.start, root.body.end)
    : code;
}

const STATIC = new Set([
  'Literal',
  'ObjectExpression',
  'ArrayExpression',
  'Property',
  'UnaryExpression',
  'BinaryExpression',
]);

function stableArgument(at: AstNode): boolean {
  const node = unwrapped(at);
  if (node.type === 'Property')
    return (
      isAst(node.value) &&
      stableArgument(node.value) &&
      (!node.computed || (isAst(node.key) && stableArgument(node.key)))
    );
  return STATIC.has(node.type) && Array.from(childrenOf(node)).every(stableArgument);
}

function calleeOf(n: AstNode): AstNode | null {
  if (n.type !== 'CallExpression' || !isAst(n.callee)) return null;
  const callee = unwrapped(n.callee);
  return callee.type === 'Identifier' ? callee : null;
}

/** Recognize a name written as a string, with optional parentheses or concatenation. */
function staticName(n: AstNode): string | null {
  const arg = unwrapped(n);
  if (arg.type === 'Literal' && typeof arg.value === 'string') return arg.value;
  if (arg.type === 'TemplateLiteral') {
    const [text, ...rest] = arg.quasis as (AstNode & { value: { cooked: string | null } })[];
    if (rest.length === 0) return text?.value.cooked ?? null;
  }
  if (
    arg.type === 'BinaryExpression' &&
    arg.operator === '+' &&
    isAst(arg.left) &&
    isAst(arg.right)
  ) {
    const left = staticName(arg.left);
    const right = staticName(arg.right);
    if (left !== null && right !== null) return left + right;
  }
  return null;
}

function levelNameOf(n: AstNode): string | null {
  const [first] = n.arguments as AstNode[];
  return first === undefined ? null : staticName(first);
}

function argText(n: AstNode, code: string): string {
  if (n.type !== 'ObjectExpression') return code.slice(n.start, n.end);
  return (n.properties as AstNode[])
    .map((p) => {
      if (p.type === 'SpreadElement') return code.slice(p.start, p.end);

      const key = isAst(p.key) ? code.slice(p.key.start, p.key.end) : '';
      const value = isAst(p.value) ? code.slice(p.value.start, p.value.end) : '';
      return `${p.computed ? `[${key}]` : key} ${value}`;
    })
    .join(', ');
}

/** A flow, with the source of each node that stands for a signal: a level, a signal call that
 *  reads only what `compileExpr` binds, or a whole `weight`. */
export interface SignalFlow extends Flow {
  code: ReadonlyMap<string, string>;
  /** What each written channel folds from in the composition's kit, as text; absent for no rest. */
  rests: ReadonlyMap<ChannelName, string>;
}

/** Whether an expression compiled, or failed to; `unchecked` where the compile never reached it. */
export type Check = 'compiled' | 'failed' | 'unchecked';

export const edgeId = (from: string, to: string, label?: string, port?: string): string =>
  JSON.stringify([from, to, label, port]);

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
    const id = edgeId(from, to, label, port);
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
  signal(
    at: AstNode,
    code: string,
    path: string,
    free: ReadonlySet<AstNode>,
    reusable: boolean,
    whole = false,
  ): string | null {
    const n = unwrapped(at);
    const callee = calleeOf(n);
    if (callee === null || !free.has(callee)) return null;
    const op = callee.name as string;
    if (op === 'level') {
      const name = levelNameOf(n);
      if (name !== null) return this.level(name);
    }
    if (!OPS.has(op)) return null;
    const parts: string[] = [];
    const inputs: string[] = [];
    for (const [i, arg] of (n.arguments as AstNode[]).entries()) {
      const input = this.signal(arg, code, `${path}.${i}`, free, reusable);
      if (input !== null) inputs.push(input);
      else {
        parts.push(argText(arg, code));
        inputs.push(...this.inputs(arg, code, `${path}.${i}`, free, reusable));
      }
    }
    const id = this.node({
      id: `sig:${path}`,
      kind: 'signal',
      label: clip(`${op}(${parts.join(', ')})`),
    });
    // A copied call can read the same compiler bindings and globals, but no enclosing locals.
    const fragment = code.slice(n.start, n.end);
    if (
      reusable &&
      (op !== 'around' || whole || (n.arguments as AstNode[]).every(stableArgument)) &&
      parseExpression(fragment) !== null &&
      [...freeReferences(n)].every(
        (x) =>
          x.type === 'Identifier' &&
          free.has(x) &&
          (EXPR_NAMES.has(x.name as string) || GLOBALS.has(x.name as string)),
      )
    )
      this.code.set(id, fragment);
    for (const input of inputs) this.edge(input, id);
    return id;
  }

  /** Outermost signal calls and conservative level reads through aliases or dynamic names. */
  inputs(
    root: AstNode,
    code: string,
    path: string,
    free: ReadonlySet<AstNode>,
    reusable = true,
  ): string[] {
    const found: string[] = [];
    let k = 0;
    const walk = (n: AstNode) => {
      const id = this.signal(n, code, `${path}.${k}`, free, reusable);
      if (id !== null) {
        k++;
        if (!found.includes(id)) found.push(id);
        return;
      }
      if (n.type === 'Identifier' && n.name === 'level' && free.has(n))
        for (const name of this.levels.keys()) {
          const input = this.level(name);
          if (!found.includes(input)) found.push(input);
        }
      if (n.type === 'Identifier' && n.name === 'around' && free.has(n)) {
        const input = this.node({ id: 'around:reference', kind: 'signal', label: 'around' });
        if (!found.includes(input)) found.push(input);
      }
      for (const child of childrenOf(n)) walk(child);
    };
    walk(root);
    return found;
  }

  /** Signal dependencies of a callback that runs in its owner rather than as a separate step. */
  feed(owner: string, field: string, code: string, check: Check): void {
    const parsed = parseExpression(code);
    if (parsed === null) return;
    const { root, source } = parsed;
    const path = `${owner}:patch:${field}`;
    try {
      for (const input of this.inputs(
        root,
        source,
        path,
        freeReferences(root),
        check === 'compiled',
      ))
        this.edge(input, owner);
    } catch {
      this.discard(path);
      const node = this.nodes.get(owner);
      if (node) this.nodes.set(owner, { ...node, faulted: true });
    }
  }

  /**
   * The node of an expression, attached to its voice or owner's flow. Only one known to have compiled
   * gives its source.
   */
  field(owner: string, field: (typeof STEPS)[number], expr: Expr, check: Check): string {
    let failed = check === 'failed';
    const reusable = check === 'compiled';
    const path = `${owner}:${field}`;
    const parsed = parseExpression(expr.code);
    let inputs: string[] = [];
    if (parsed) {
      try {
        const free = freeReferences(parsed.root);
        const whole =
          !failed && this.signal(parsed.root, parsed.source, `${path}:0`, free, reusable, true);
        if (whole) return whole;
        inputs = this.inputs(parsed.root, parsed.source, `${path}:e`, free, reusable);
      } catch {
        this.discard(path);
        failed = true;
      }
    }
    const id = this.node({
      id: `expr:${path}`,
      kind: 'expr',
      label: clip(bodyOf(parsed, expr.code)),
      ...(!parsed || failed ? { faulted: true } : {}),
    });
    if (reusable && !failed && field === 'weight') this.code.set(id, expr.code);
    for (const input of inputs) this.edge(input, id);
    return id;
  }

  /** Removes partial signal analysis for one field without touching shared level nodes. */
  private discard(path: string): void {
    const starts = `sig:${path}`;
    for (const id of this.nodes.keys()) {
      if (!id.startsWith(starts)) continue;
      this.nodes.delete(id);
      this.code.delete(id);
    }
    for (const [id, edge] of this.edges)
      if (edge.from.startsWith(starts) || edge.to.startsWith(starts)) this.edges.delete(id);
  }
}
