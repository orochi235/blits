import { parse, tokenizer } from 'acorn';

/** A node of acorn's syntax tree, read loosely. */
export type AstNode = { type: string; start: number; end: number; [k: string]: unknown };

export const isAst = (v: unknown): v is AstNode =>
  typeof v === 'object' && v !== null && typeof (v as AstNode).type === 'string';

export const STRICT = '"use strict";\n';
export const expressionBody = (code: string) => `${STRICT}return (${code}\n);`;

export const expressionSource = (code: string) =>
  `function expression() { ${expressionBody(code)} }`;

export function parseExpression(code: string): { root: AstNode; source: string } | null {
  const source = expressionSource(code);
  try {
    const tree = parse(source, { ecmaVersion: 'latest', preserveParens: true });
    const [wrapper] = tree.body;
    if (wrapper?.type !== 'FunctionDeclaration' || tree.body.length !== 1) return null;
    const [directive, returned] = wrapper.body.body;
    if (directive?.type !== 'ExpressionStatement' || returned?.type !== 'ReturnStatement')
      return null;
    const root: unknown = returned.argument;
    if (wrapper.body.body.length !== 2 || !isAst(root) || !isAst(root.expression)) return null;
    return { root: root.expression, source };
  } catch {
    return null;
  }
}

/** Unwrap parentheses that acorn retains for source offsets. */
export function unwrapped(n: AstNode): AstNode {
  while (n.type === 'ParenthesizedExpression' && isAst(n.expression)) n = n.expression;
  return n;
}

/** Compact the gaps between tokens, leaving literal text alone. */
export function flatCode(code: string): string {
  let flat = '';
  let end = 0;
  try {
    for (const token of tokenizer(code, { ecmaVersion: 'latest' })) {
      flat += code
        .slice(end, token.start)
        .replace(/\s+/g, (gap) => (/[\r\n\u2028\u2029]/.test(gap) ? '\n' : ' '));
      flat += code.slice(token.start, token.end);
      end = token.end;
    }
    return flat.trim();
  } catch {
    return code.trim();
  }
}

export const FUNCTIONS: ReadonlySet<string> = new Set([
  'FunctionExpression',
  'ArrowFunctionExpression',
  'FunctionDeclaration',
]);
const KEYED = new Set(['Property', 'MethodDefinition']);
const privateName = (node: AstNode): string => `#${node.name}`;
const BLOCKS = new Set([
  'BlockStatement',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'SwitchStatement',
]);

export function* childrenOf(node: AstNode): Iterable<AstNode> {
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) if (isAst(child)) yield child;
    } else if (isAst(value)) yield value;
  }
}

const RECEIVER = Symbol();
type Binding = string | typeof RECEIVER;
type Scope = { parent: Scope | null; names: Set<Binding>; variable: boolean };
const scopeOf = (parent: Scope | null, variable = false): Scope => ({
  parent,
  names: new Set(),
  variable,
});

function hasBinding(scope: Scope | null, name: Binding): boolean {
  for (let s = scope; s !== null; s = s.parent) if (s.names.has(name)) return true;
  return false;
}

/** References whose bindings are outside this tree, retaining each read's location. */
export function freeReferences(root: AstNode): Set<AstNode> {
  const reads: { node: AstNode; scope: Scope; binding: Binding }[] = [];
  const bind = (p: unknown, binding: Scope, read: Scope): void => {
    if (!isAst(p)) return;
    if (p.type === 'Identifier') binding.names.add(p.name as string);
    else if (p.type === 'AssignmentPattern') {
      bind(p.left, binding, read);
      visit(p.right, read);
    } else if (p.type === 'RestElement') bind(p.argument, binding, read);
    else if (p.type === 'ArrayPattern') {
      for (const item of p.elements as unknown[]) bind(item, binding, read);
    } else if (p.type === 'ObjectPattern') {
      for (const q of p.properties as AstNode[]) {
        if (q.type === 'RestElement') bind(q.argument, binding, read);
        else {
          if (q.computed) visit(q.key, read);
          bind(q.value, binding, read);
        }
      }
    } else visit(p, read);
  };
  const visit = (node: unknown, scope: Scope): void => {
    if (!isAst(node)) return;
    const n = node;
    if (n.type === 'Identifier') reads.push({ node: n, scope, binding: n.name as string });
    else if (n.type === 'PrivateIdentifier')
      reads.push({ node: n, scope, binding: privateName(n) });
    else if (n.type === 'ThisExpression' || n.type === 'Super' || n.type === 'MetaProperty')
      reads.push({ node: n, scope, binding: RECEIVER });
    else if (n.type === 'MemberExpression') {
      visit(n.object, scope);
      if (n.computed || (isAst(n.property) && n.property.type === 'PrivateIdentifier'))
        visit(n.property, scope);
    } else if (n.type === 'PropertyDefinition') {
      if (n.computed) visit(n.key, scope);
      const init = scopeOf(scope);
      init.names.add(RECEIVER);
      visit(n.value, init);
    } else if (KEYED.has(n.type)) {
      if (n.computed) visit(n.key, scope);
      visit(n.value, scope);
    } else if (FUNCTIONS.has(n.type)) {
      const params = scopeOf(scope);
      if (n.type === 'FunctionDeclaration') bind(n.id, scope, scope);
      else bind(n.id, params, params);
      if (n.type !== 'ArrowFunctionExpression') {
        params.names.add('arguments');
        params.names.add(RECEIVER);
      }
      for (const p of n.params as unknown[]) bind(p, params, params);
      visit(n.body, scopeOf(params, true));
    } else if (n.type === 'VariableDeclaration') {
      let binding = scope;
      if (n.kind === 'var') {
        while (binding.parent !== null && !binding.variable) binding = binding.parent;
      }
      for (const d of n.declarations as AstNode[]) {
        bind(d.id, binding, scope);
        visit(d.init, scope);
      }
    } else if (n.type === 'CatchClause') {
      const caught = scopeOf(scope);
      bind(n.param, caught, caught);
      visit(n.body, caught);
    } else if (n.type === 'ClassDeclaration' || n.type === 'ClassExpression') {
      const body = scopeOf(scope);
      bind(n.id, n.type === 'ClassDeclaration' ? scope : body, scope);
      visit(n.superClass, body);
      const members = scopeOf(body);
      if (isAst(n.body)) {
        for (const member of n.body.body as AstNode[]) {
          if (isAst(member.key) && member.key.type === 'PrivateIdentifier')
            members.names.add(privateName(member.key));
        }
        visit(n.body, members);
      }
    } else if (n.type === 'LabeledStatement') visit(n.body, scope);
    else if (n.type === 'SwitchStatement') {
      visit(n.discriminant, scope);
      const cases = scopeOf(scope);
      for (const branch of n.cases as AstNode[]) visit(branch, cases);
    } else if (!['BreakStatement', 'ContinueStatement'].includes(n.type)) {
      const inner =
        BLOCKS.has(n.type) || n.type === 'StaticBlock'
          ? scopeOf(scope, n.type === 'StaticBlock')
          : scope;
      if (n.type === 'StaticBlock') inner.names.add(RECEIVER);
      for (const child of childrenOf(n)) visit(child, inner);
    }
  };
  visit(root, scopeOf(null, true));
  return new Set(
    reads.filter(({ binding, scope }) => !hasBinding(scope, binding)).map(({ node }) => node),
  );
}

/** The names `root` reads that nothing inside it binds. */
export const freeOf = (root: AstNode): Set<string> =>
  new Set(
    [...freeReferences(root)]
      .filter((node) => node.type === 'Identifier')
      .map((node) => node.name as string),
  );
