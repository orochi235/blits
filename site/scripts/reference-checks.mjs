import assert from 'node:assert/strict';

/** Exercises the reference's search and navigation in a built site. */
export async function referenceChecks(browser, root, viewport) {
  const page = await browser.newPage({ viewport });
  try {
    let imports = 0;
    await page.route('**/pagefind/pagefind.js*', async (route) => {
      if (++imports === 1) {
        await route.fulfill({ status: 503 });
        return;
      }
      await route.fulfill({
        contentType: 'text/javascript',
        body: `
          export async function options() {}
          export async function debouncedSearch(q) {
            if (q === 'index error') throw new Error('index');
            return { results: [{ async data() {
              if (q === 'result error') throw new Error('result');
              if (q.startsWith('wait')) await new Promise((resolve) => { window.finishSearch = resolve; });
              return { url: '#example', meta: { title: q }, excerpt: 'Example' };
            }}] };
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
    await input.fill('retry');
    await results.getByRole('link', { name: 'retry' }).waitFor();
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
      await input.fill('good');
      await results.getByRole('link', { name: 'good' }).waitFor();
      await input.fill(bad);
      await unavailable.waitFor();
      assert.equal(await result.count(), 0);
    }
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

    await page.goto(`${root}reference/`);
    const filter = page.locator('.api-filter');
    await filter.fill('offlane');
    assert.equal(
      await page.locator('.api-index a[aria-current="location"]').getAttribute('href'),
      '#api-OffLane',
    );
    assert.equal(await page.locator('#api-OffLane .api-doc > ul > li').count(), 19);
    await filter.fill('no export will match this');
    assert.equal(await page.locator('.api-index a[aria-current="location"]').count(), 0);

    await filter.fill('mix');
    const link = page.locator('#api-mix .tk-ref[href="#api-Kit"]').first();
    await link.focus();
    for (const key of ['Control+/', 'Meta+/']) {
      await link.press(key);
      assert.equal(await link.evaluate((el) => el === document.activeElement), true);
    }
    await link.press('/');
    assert.equal(await filter.evaluate((el) => el === document.activeElement), true);
    assert.equal(await page.locator('#api-Kit').isVisible(), false);
    await link.click();
    assert.equal(await page.locator('#api-Kit').isVisible(), true);
    assert.equal(new URL(page.url()).hash, '#api-Kit');
  } finally {
    await page.close();
  }
}
