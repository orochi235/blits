// @vitest-environment happy-dom
import { useDraft } from '@pg/widgets/draft';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('commits the latest edit and retries a rejected draft in a new context', async () => {
  const root = createRoot(document.createElement('div'));
  const sent = vi.fn();
  let field: ReturnType<typeof useDraft> | undefined;
  function Field({ spanned }: { spanned: boolean }) {
    field = useDraft('old', sent, spanned);
    return null;
  }
  try {
    await act(async () => root.render(createElement(Field, { spanned: true })));
    await act(async () => {
      field?.setDraft('new');
      field?.commit();
      field?.commit();
    });
    expect(sent.mock.calls).toEqual([['new']]);
    await act(async () => root.render(createElement(Field, { spanned: false })));
    await act(async () => field?.commit());
    expect(sent.mock.calls).toEqual([['new'], ['new']]);
    await act(async () => {
      field?.setDraft('discarded');
      field?.revert();
      field?.commit();
    });
    expect(sent.mock.calls).toEqual([['new'], ['new']]);
  } finally {
    await act(async () => root.unmount());
  }
});
