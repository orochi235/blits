import assert from 'node:assert/strict';

/** Exercises the reference's search and navigation in a built site. */
export async function referenceChecks(browser, root, viewport) {
  const page = await browser.newPage({ viewport });
  try {
    await page.goto(new URL('404.html', root).href);
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex');
    assert.equal(await page.locator('link[rel="canonical"]').count(), 0);

    for (const [query, on] of [
      ['?panel=off', false],
      ['?panel', true],
      ['', true],
    ]) {
      await page.goto(`${root}${query}`);
      await page.evaluate(
        ({ query, on }) => {
          const key = 'blits-site:panel';
          if (on && query) localStorage.removeItem(key);
          else localStorage.setItem(key, 'on');
          window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        },
        { query, on },
      );
      const panel = page.locator('[data-blits-panel]');
      await panel.waitFor({ state: on ? 'attached' : 'detached' });
      assert.equal(
        await page.evaluate(() => localStorage.getItem('blits-site:panel')),
        on ? 'on' : null,
      );
      await page.evaluate(() => localStorage.removeItem('blits-site:panel'));
    }

    let imports = 0;
    await page.route('**/pagefind/pagefind.js*', async (route) => {
      if (++imports === 1) {
        await route.fulfill({ status: 503 });
        return;
      }
      await route.fulfill({
        contentType: 'text/javascript',
        body: `
          const broken = ${imports === 2 || imports === 4};
          export async function options() {}
          export async function debouncedSearch(q) {
            if (broken && q === 'index error') throw new Error('index');
            const hits = [{ async data() {
              if (broken && q === 'result error') throw new Error('result');
              if (q.startsWith('wait')) await new Promise((resolve) => { window.finishSearch = resolve; });
              return { url: '#example', meta: { title: q }, excerpt: 'Example' };
            }}];
            if (q === 'overlap') hits.push(...Array.from({ length: 7 }, () => hits[0]));
            if (q === 'partial') hits.unshift({ async data() { throw new Error('one hit'); } });
            return { results: hits };
          }
        `,
      });
    });
    await page.goto(root);
    assert.equal(await page.locator('.rail .mark').getAttribute('aria-current'), 'page');
    const input = page.locator('.search input');
    const results = page.locator('.search .results');
    const result = results.getByRole('link');
    const unavailable = results.getByText('Search is unavailable. Try again.');
    await input.fill('offline');
    await unavailable.waitFor();
    await input.click();
    await results.getByRole('link', { name: 'offline' }).waitFor();
    const field = await input.boundingBox();
    const popup = await results.boundingBox();
    assert.ok(
      field && popup && popup.y >= field.y + field.height,
      'mobile results cover the input',
    );

    await input.press('Tab');
    assert.equal(await result.evaluate((el) => el === document.activeElement), true);
    await result.press('Escape');
    assert.equal(await input.evaluate((el) => el === document.activeElement), true);
    await results.waitFor({ state: 'hidden' });

    for (const bad of ['index error', 'result error']) {
      if (bad === 'result error') await page.reload();
      await input.fill('good');
      await results.getByRole('link', { name: 'good' }).waitFor();
      await input.fill(bad);
      await unavailable.waitFor();
      assert.equal(await result.count(), 0);
      await input.click();
      await results.getByRole('link', { name: bad }).waitFor();
    }
    await input.fill('overlap');
    await results.getByRole('link', { name: 'overlap' }).last().waitFor();
    assert.ok(
      await page
        .locator('.rail .out a')
        .first()
        .evaluate((link) => {
          const box = link.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return Boolean(hit?.closest('.search .results'));
        }),
      'open mobile results receive taps over the rail footer',
    );

    await input.fill('partial');
    await results.getByRole('link', { name: 'partial' }).waitFor();
    for (const [name, dismiss] of [
      ['clear', () => input.fill('')],
      ['escape', () => input.press('Escape')],
      ['outside', () => page.locator('.rail').click({ position: { x: 3, y: 3 } })],
    ]) {
      await input.fill(`wait ${name}`);
      await page.waitForFunction(() => typeof window.finishSearch === 'function');
      await dismiss();
      await page.evaluate(() => {
        window.finishSearch();
        delete window.finishSearch;
      });
      assert.equal(await results.isVisible(), false);
    }

    await page.goto(`${root}guides/frame-loop/`);
    const sibling = page.locator('.rail .sub a[href$="/guides/in-order/"]');
    assert.equal(await sibling.isVisible(), true, 'mobile sibling link is hidden');

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(`${root}reference/`);
    assert.equal(await page.locator('.api-entry pre:not([tabindex="0"])').count(), 0);
    await page.keyboard.press('Tab');
    const focus = await page.locator('.skip').evaluate((link) => {
      const box = link.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return {
        focused: document.activeElement === link,
        onTop: hit === link,
        actualFocus: document.activeElement?.className,
        hit: hit?.className,
        position: getComputedStyle(link).position,
        box: box.toJSON(),
      };
    });
    assert.ok(focus.focused && focus.onTop, JSON.stringify(focus));
    await page.locator('.api-filter').focus();
    await page.keyboard.press('Tab');
    assert.ok(
      await page
        .locator('.api-order button')
        .first()
        .evaluate(
          (button) =>
            document.activeElement === button &&
            parseFloat(getComputedStyle(button).outlineOffset) < 0,
        ),
      'the reference sort focus outline stays inside its button',
    );
    const exports = page.locator('.api-index a');
    await exports.nth(35).focus();
    for (let i = 34; i >= 30; i--) {
      await page.keyboard.press('Shift+Tab');
      assert.ok(
        await exports.nth(i).evaluate((link) => {
          const top = document.querySelector('.api-index-controls').getBoundingClientRect().bottom;
          return link === document.activeElement && link.getBoundingClientRect().top >= top - 1;
        }),
        'the focused export stays below the controls',
      );
    }
    const contrast = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d');
      const luminance = (color) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((n) => {
          const s = n / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return [
        ...document.querySelectorAll('.api-badge, .api-sig :is(.tk-type, .tk-lit, .tk-ref)'),
      ].map((el) => {
        const bg = luminance(getComputedStyle(el.closest('.api-sig') ?? el).backgroundColor);
        const fg = luminance(getComputedStyle(el).color);
        return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      });
    });
    assert.ok(
      contrast.length > 0 && Math.min(...contrast) >= 4.5,
      'reference text meets 4.5:1 contrast',
    );
    const fenced = page.locator('.api-doc > .code:has(> pre > code)').first();
    await fenced.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      Object.defineProperty(navigator.clipboard, 'writeText', {
        value: async (text) => {
          window.copiedExample = text;
        },
      });
    });
    await fenced.getByRole('button', { name: 'Copy', exact: true }).click();
    await fenced.getByRole('status').filter({ hasText: 'Copied' }).waitFor();
    assert.equal(
      await page.evaluate(() => window.copiedExample),
      await fenced.locator('pre').innerText(),
    );
    await page.setViewportSize(viewport);
    const filter = page.locator('.api-filter');
    await filter.fill('offlane');
    assert.equal(
      await page.locator('.api-index a[aria-current="location"]').getAttribute('href'),
      '#api-OffLane',
    );
    const offLane = page.locator('#api-OffLane .api-doc > ul > li');
    assert.ok(await offLane.filter({ hasText: 'travels a path' }).count());
    assert.ok(await offLane.filter({ hasText: 'runs through a remap' }).count());
    await filter.fill('no export will match this');
    await page
      .locator('.api-none[role=status]')
      .filter({ hasText: 'No export matches.' })
      .waitFor();
    assert.equal(await page.locator('.api-index a[aria-current="location"]').count(), 0);

    await filter.fill('mix');
    const link = page.locator('#api-mix .tk-ref[href="#api-Kit"]').first();
    await link.focus();
    await link.press('/');
    assert.equal(await link.evaluate((el) => el === document.activeElement), true);
    await link.press('ControlOrMeta+k');
    assert.equal(await filter.evaluate((el) => el === document.activeElement), true);
    assert.equal(await page.locator('#api-Kit').isVisible(), false);
    await link.click();
    assert.equal(await page.locator('#api-Kit').isVisible(), true);
    assert.equal(new URL(page.url()).hash, '#api-Kit');
  } finally {
    await page.close();
  }
}
