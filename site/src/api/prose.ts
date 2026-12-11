import { defineMdastPlugin } from 'satteri';
import { hrefFor, target } from './links';

/** A link target that is an export's name, `Mix` or `Mix.seek`, rather than a path or URL. */
const NAMED = /^[A-Za-z_$][\w$]*(\.[\w$]+)?$/;

/**
 * Links each inline code span in a page's prose that names an export to that export's entry, and
 * points each link or link definition whose target is an export's name, ``[`seek`](Mix.seek)``,
 * at that entry. A named target that resolves to nothing fails the build.
 */
export function linkExports(base: string) {
  const named = (url: string): string | undefined => {
    if (!NAMED.test(url)) return undefined;
    const hit = target(url);
    if (!hit) throw new Error(`a link targets \`${url}\`, which names no export or member`);
    return `${base}${hit.entry.word}/#${hit.anchor}`;
  };
  return defineMdastPlugin({
    name: 'link-exports',
    link(node, ctx) {
      const url = named(node.url);
      if (url) ctx.setProperty(node, 'url', url);
    },
    definition(node, ctx) {
      const url = named(node.url);
      if (url) ctx.setProperty(node, 'url', url);
    },
    inlineCode(node, ctx) {
      let up: ReturnType<typeof ctx.parent> | undefined = ctx.parent(node);
      while (up && up.type !== 'root') {
        if (
          up.type === 'link' ||
          up.type === 'linkReference' ||
          up.type === 'heading' ||
          ((up.type === 'mdxJsxFlowElement' || up.type === 'mdxJsxTextElement') && up.name === 'a')
        )
          return;
        up = ctx.parent(up);
      }
      const url = hrefFor(node.value, '', base);
      if (url) ctx.wrapNode(node, { type: 'link', url, children: [] });
    },
  });
}

/** Keep prose tables semantic while allowing them to scroll on small screens. */
export const wrapTables = defineMdastPlugin({
  name: 'wrap-tables',
  table(node, ctx) {
    ctx.wrapNode(node, {
      type: 'mdxJsxFlowElement',
      name: 'div',
      attributes: [{ type: 'mdxJsxAttribute', name: 'className', value: 'table-scroll' }],
      children: [],
    });
  },
});
