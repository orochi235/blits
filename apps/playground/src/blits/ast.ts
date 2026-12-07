import { parse } from 'acorn';

/** A node of acorn's syntax tree, read loosely. */
export type AstNode = { type: string; start: number; end: number; [k: string]: unknown };

export const isAst = (v: unknown): v is AstNode =>
  typeof v === 'object' && v !== null && typeof (v as AstNode).type === 'string';

export const STRICT = '"use strict";\n';
export const expressionBody = (code: string) => `${STRICT}return (${code}\n);`;

export function parseExpression(code: string): { root: AstNode; source: string } | null {
  const source = `function expression() { ${expressionBody(code)} }`;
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

const FUNCTIONS = new Set(['FunctionExpression', 'ArrowFunctionExpression', 'FunctionDeclaration']);
const KEYED = new Set(['Property', 'PropertyDefinition', 'MethodDefinition']);
const LABELED = new Set(['LabeledStatement', 'BreakStatement', 'ContinueStatement']);

/** The names `root` reads that nothing inside it binds. */
export function freeOf(root: AstNode): Set<string> {
  const used = new Set<string>();
  const bound = new Set<string>();
  const each = (v: unknown, f: (x: unknown) => void) => {
    if (Array.isArray(v)) for (const x of v) f(x);
    else f(v);
  };
  const bind = (p: unknown): void => {
    if (!isAst(p)) return;
    if (p.type === 'Identifier') bound.add(p.name as string);
    else if (p.type === 'AssignmentPattern') {
      bind(p.left);
      visit(p.right);
    } else if (p.type === 'RestElement') bind(p.argument);
    else if (p.type === 'ArrayPattern') each(p.elements, bind);
    else if (p.type === 'ObjectPattern')
      for (const q of p.properties as AstNode[]) {
        if (q.type === 'RestElement') bind(q.argument);
        else {
          if (q.computed) visit(q.key);
          bind(q.value);
        }
      }
    else visit(p);
  };
  const visit = (n: unknown): void => {
    if (!isAst(n)) return;
    if (n.type === 'Identifier') used.add(n.name as string);
    else if (n.type === 'MemberExpression') {
      visit(n.object);
      if (n.computed) visit(n.property);
    } else if (KEYED.has(n.type)) {
      if (n.computed) visit(n.key);
      visit(n.value);
    } else if (FUNCTIONS.has(n.type)) {
      bind(n.id);
      each(n.params, bind);
      visit(n.body);
    } else if (n.type === 'VariableDeclarator') {
      bind(n.id);
      visit(n.init);
    } else if (n.type === 'CatchClause') {
      bind(n.param);
      visit(n.body);
    } else if (n.type === 'ClassDeclaration' || n.type === 'ClassExpression') {
      bind(n.id);
      visit(n.superClass);
      visit(n.body);
    } else if (LABELED.has(n.type)) visit(n.body);
    else for (const v of Object.values(n)) each(v, visit);
  };
  visit(root);
  for (const name of bound) used.delete(name);
  return used;
}
