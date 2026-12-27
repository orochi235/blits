// @vitest-environment happy-dom
import { useDraft } from '@pg/widgets/draft';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('commits the latest edit and takes a draft once it is no longer refused', async () => {
  const root = createRoot(document.createElement('div'));
  const sent = vi.fn();
  const inSpan = () => 'a span places it';
  let field: ReturnType<typeof useDraft> | undefined;
  function Field({ spanned }: { spanned: boolean }) {
    field = useDraft('old', sent, spanned ? inSpan : undefined);
    return null;
  }
  try {
    await act(async () => root.render(createElement(Field, { spanned: true })));
    await act(async () => {
      field?.setDraft('new');
      field?.commit();
      field?.commit();
    });
    expect(sent).not.toHaveBeenCalled();
    expect(field?.refused).toBe('a span places it');
    await act(async () => root.render(createElement(Field, { spanned: false })));
    expect(field?.refused).toBeNull();
    await act(async () => {
      field?.commit();
      field?.commit();
    });
    expect(sent.mock.calls).toEqual([['new']]);
    await act(async () => {
      field?.setDraft('discarded');
      field?.revert();
      field?.commit();
    });
    expect(sent.mock.calls).toEqual([['new']]);
  } finally {
    await act(async () => root.unmount());
  }
});
