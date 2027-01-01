// @vitest-environment happy-dom
import { kit, mix, patch, sum, watched } from '@msb235/blits';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '../src/mount.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const K = kit<{ x: number }>({ x: sum() });

afterEach(() => {
  watched().history = undefined;
  for (const el of document.querySelectorAll('[data-blits-panel]')) el.remove();
  document.body.innerHTML = '';
});

describe('mount', () => {
  it('puts the pill in a shadow root, and unmounting leaves the page as it was', async () => {
    const before = document.body.innerHTML;
    let unmount = () => {};
    await act(async () => {
      unmount = mount();
    });
    const host = document.querySelector('[data-blits-panel]');
    expect(host?.shadowRoot?.querySelector('.bp-pill')).not.toBeNull();
    await act(async () => {
      unmount();
    });
    expect(document.querySelector('[data-blits-panel]')).toBeNull();
    expect(document.body.innerHTML).toBe(before);
  });

  it('gives mixes made after it 10 s of history with a tape, and takes that back on unmount', async () => {
    let unmount = () => {};
    await act(async () => {
      unmount = mount();
    });
    const m = mix<unknown, { x: number }>(K, { name: 'mounted' });
    const entry = watched()
      .entries()
      .find((e) => e.mix === m);
    expect(entry?.history).toEqual({ ms: 10_000, tape: true, added: true });
    await act(async () => {
      unmount();
    });
    expect(watched().history).toBeUndefined();
    m.close();
  });

  it("leaves a history the app set, and a second panel's, standing", async () => {
    const own = { ms: 3000 };
    watched().history = own;
    let one = () => {};
    let two = () => {};
    await act(async () => {
      one = mount();
    });
    expect(watched().history).toBe(own);
    watched().history = undefined;
    await act(async () => {
      one();
      one = mount();
      two = mount();
    });
    const first = watched().history;
    expect(first?.ms).toBe(10_000);
    await act(async () => {
      two();
    });
    expect(watched().history).toBe(first);
    await act(async () => {
      one();
    });
    expect(watched().history).toBeUndefined();
  });

  it("leaves no panel's history behind once both are off, taken off in the order they went on", async () => {
    let one = () => {};
    let two = () => {};
    await act(async () => {
      one = mount();
      two = mount({ history: 5000 });
    });
    expect(watched().history?.ms).toBe(5000);
    await act(async () => {
      one();
    });
    expect(watched().history?.ms).toBe(5000);
    await act(async () => {
      two();
    });
    expect(watched().history).toBeUndefined();
  });

  it('adds no history when told not to', async () => {
    let unmount = () => {};
    await act(async () => {
      unmount = mount({ history: false });
    });
    expect(watched().history).toBeUndefined();
    await act(async () => {
      unmount();
    });
  });
});

it('keeps no default of a panel replaced before it was taken off', async () => {
  const own = { ms: 3000 };
  watched().history = own;
  const all = (globalThis as unknown as Record<symbol, WeakMap<object, { before?: object }>>)[
    Symbol.for('@msb235/blits-panel/history-defaults@1')
  ];
  /** The panels' defaults under the one in force, down to the app's own history. */
  const depth = () => {
    let n = 0;
    let at: object | undefined = watched().history;
    for (; at !== undefined && at !== own; n++) at = all?.get(at)?.before;
    expect(at).toBe(own);
    return n;
  };
  let off = () => {};
  await act(async () => {
    off = mount({ history: 1000 });
  });
  for (let i = 0; i < 4; i++)
    await act(async () => {
      const last = off;
      off = mount({ history: 1000 + i });
      expect(depth()).toBe(2);
      last();
      expect(depth()).toBe(1);
    });
  await act(async () => off());
  expect(watched().history).toBe(own);
});

it('keeps shared panel history until both default panels are disposed', async () => {
  let one = () => {};
  let two = () => {};
  await act(async () => {
    one = mount();
    two = mount();
  });
  const history = watched().history;
  await act(async () => {
    one();
  });
  try {
    expect(watched().history).toBe(history);
  } finally {
    await act(async () => {
      two();
    });
  }
  expect(watched().history).toBeUndefined();
});

it('removes its host and restores history when agent setup throws', () => {
  const history = { ms: 3000 };
  watched().history = history;
  const m = mix<string, { x: number }>(K, {
    name: 'mount-gives-up',
    labelOf: () => {
      throw new Error('broken subject label');
    },
  });
  m.cue({
    patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: ['subject'],
  });
  try {
    expect(() => mount({ history: 5000 })).toThrow('broken subject label');
    expect(watched().history).toBe(history);
    expect(document.querySelector('[data-blits-panel]')).toBeNull();
  } finally {
    m.close();
  }
});

it('shows why the floating debugger is unavailable while any modal dialog is open', async () => {
  // The test DOM has no modal top layer. Give :modal the dialogs the browser would report.
  const query = document.querySelector.bind(document);
  const selector = vi
    .spyOn(document, 'querySelector')
    .mockImplementation((s) => query(s === 'dialog:modal' ? 'dialog[data-modal][open]' : s));
  const open = (parent: HTMLElement) => {
    const dialog = parent.appendChild(document.createElement('dialog'));
    dialog.dataset.modal = '';
    dialog.open = true;
    return dialog;
  };
  const first = open(document.body);
  let unmount = () => {};
  try {
    await act(async () => {
      unmount = mount();
    });
    const shadow = query('[data-blits-panel]')?.shadowRoot;
    const notice = shadow?.querySelector<HTMLElement>('[role="status"]');
    const status = () => shadow?.querySelector('[role="status"]')?.textContent;
    expect(status()).toContain('modal dialog');
    await act(async () => {
      first.open = false;
    });
    expect(status()).toBeUndefined();
    await act(async () =>
      shadow?.querySelector<HTMLButtonElement>('button[aria-label="open"]')?.click(),
    );
    const window = shadow?.querySelector<HTMLElement>('.bp-window');
    expect(window).toBe(notice);
    if (window === undefined || window === null) throw new Error('missing window');
    window.style.width = '543px';
    window.style.height = '321px';
    let outer = first;
    let inner = first;
    await act(async () => {
      outer = open(document.body);
    });
    expect(status()).toContain('modal dialog');
    await act(async () => {
      inner = open(outer);
    });
    await act(async () => {
      inner.remove();
    });
    expect(status()).toContain('modal dialog');
    await act(async () => {
      outer.remove();
    });
    expect(status()).toBeUndefined();
    expect(shadow?.querySelector('.bp-window')).toBe(window);
    expect([window.style.width, window.style.height]).toEqual(['543px', '321px']);
  } finally {
    await act(async () => unmount());
    selector.mockRestore();
  }
});

it('tracks open-shadow modals and clears blocking when a moved dialog stops being modal', async () => {
  const query = document.querySelector.bind(document);
  const shadowQuery = ShadowRoot.prototype.querySelector;
  const matches = Element.prototype.matches;
  const selector = (s: string) => (s === 'dialog:modal' ? 'dialog[data-modal][open]' : s);
  const mocks = [
    vi.spyOn(document, 'querySelector').mockImplementation((s) => query(selector(s))),
    vi.spyOn(ShadowRoot.prototype, 'querySelector').mockImplementation(function (
      this: ShadowRoot,
      s,
    ) {
      return shadowQuery.call(this, selector(s));
    }),
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, s) {
      return matches.call(this, selector(s));
    }),
  ];
  const outer = document.body.appendChild(document.createElement('div'));
  const shadow = outer.attachShadow({ mode: 'open' });
  const dialog = shadow.appendChild(document.createElement('dialog'));
  dialog.open = true;
  dialog.dataset.modal = '';
  let unmount = () => {};
  try {
    await act(async () => {
      unmount = mount();
    });
    const panel = query('[data-blits-panel]')?.shadowRoot;
    const status = () => panel?.querySelector('[role="status"]')?.textContent;
    expect(status()).toContain('modal dialog');
    await act(async () => {
      document.body.appendChild(dialog);
      // A modal loses its top-layer state on removal, even when the open attribute stays.
      delete dialog.dataset.modal;
    });
    expect(status()).toBeUndefined();
    await act(async () => {
      dialog.open = false;
      dialog.dataset.modal = '';
      dialog.open = true;
    });
    expect(status()).toContain('modal dialog');
    await act(async () => {
      shadow.appendChild(dialog);
      delete dialog.dataset.modal;
    });
    expect(dialog.isConnected).toBe(true);
    expect(status()).toBeUndefined();
    const host = document.body.appendChild(document.createElement('div'));
    await act(async () => {
      // Attach to an existing host. Its root creation itself produces no child-list mutation.
      const fresh = host.attachShadow({ mode: 'open' });
      fresh.appendChild(dialog);
      dialog.dataset.modal = '';
      dialog.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
    });
    expect(status()).toContain('modal dialog');
    await act(async () => host.remove());
    expect(status()).toBeUndefined();
  } finally {
    await act(async () => unmount());
    for (const mock of mocks) mock.mockRestore();
  }
});
