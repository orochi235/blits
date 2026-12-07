import { markdownToHtml } from 'satteri';
import { describe, expect, it, vi } from 'vitest';
import { linkExports } from './prose';

const fixture = vi.hoisted(() => {
  const category = (word: string) => ({
    summary: [],
    blockTags: [{ tag: '@category', content: [{ kind: 'text', text: word }] }],
  });
  const num = { type: 'intrinsic', name: 'number' };
  return [
    {
      id: 1,
      name: 'Mix',
      kind: 256,
      comment: category('mix'),
      children: [{ id: 2, name: 'seek', kind: 2048, signatures: [{ name: 'seek', type: num }] }],
    },
  ];
});

vi.mock('./typedoc', async () => ({
  ...(await import('./schema')),
  exports: fixture,
  exported: new Set(fixture.map((n) => n.name)),
}));

const html = async (md: string) =>
  (await markdownToHtml(md, { mdastPlugins: [linkExports('/')] })).html;

describe('linkExports', () => {
  it('points a reference link whose definition names a member at its entry', async () => {
    expect(await html('[seek][s]\n\n[s]: Mix.seek\n')).toContain('href="/mix/#api-Mix.seek"');
  });

  it("leaves a reference link's code label to the author's destination", async () => {
    const out = await html('[`Mix`][guide]\n\n[guide]: https://example.com/guide\n');
    expect(out).toContain('href="https://example.com/guide"');
    expect(out).not.toContain('#api-Mix');
  });
});
