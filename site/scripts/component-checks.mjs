import assert from 'node:assert/strict';

export async function componentChecks(browser, base) {
  const phone = await browser.newPage({
    viewport: { width: 300, height: 800 },
    hasTouch: true,
  });
  try {
    await phone.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          async writeText(text) {
            if (text !== 'npm install @msb235/blits') throw new Error('Clipboard refused');
          },
        },
      });
    });
    await phone.goto(base);
    const install = phone.locator('button[data-copy]');
    await install.tap();
    const feedback = phone.getByRole('status').filter({ hasText: 'Copied' });
    await feedback.waitFor({ timeout: 4000 });
    const box = await feedback.boundingBox();
    assert(box && box.x >= 0 && box.x + box.width <= 300, 'install feedback fits on a phone');

    for (const [route, visible] of [
      ['patch-library', 'type Lamp'],
      ['in-order', 'interface Pose'],
      ['frame-loop', 'interface CardPose'],
    ]) {
      await phone.goto(`${base}guides/${route}/`);
      await phone.locator('pre.astro-code').filter({ hasText: visible }).first().waitFor();
    }
    const block = phone.locator('.code').first();
    const copy = block.getByRole('button', { name: 'Copy', exact: true });
    assert.equal(await copy.evaluate((button) => getComputedStyle(button).opacity), '1');
    assert(
      await phone.evaluate(() =>
        Array.from(document.styleSheets).some(
          (sheet) =>
            (sheet.href === null || new URL(sheet.href).origin === location.origin) &&
            Array.from(sheet.cssRules).some(
              (rule) =>
                rule instanceof CSSMediaRule &&
                rule.conditionText.includes('(any-pointer: coarse)') &&
                rule.cssText.includes('.code .copy'),
            ),
        ),
      ),
      'a coarse secondary pointer also gets a visible copy button',
    );
    await copy.tap();
    await block.getByRole('status').filter({ hasText: 'Select and copy' }).waitFor();
    assert.equal(await copy.textContent(), 'Copy');
  } finally {
    await phone.close();
  }

  const page = await browser.newPage({ viewport: { width: 1024, height: 800 } });
  try {
    await page.addInitScript(() => {
      const context = HTMLCanvasElement.prototype.getContext;
      window.webglAttempts = 0;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl2' || type === 'webgl') {
          window.webglAttempts++;
          return null;
        }
        return context.call(this, type, ...args);
      };
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${base}guides/three/`);
    const live = page.locator('.live').first();
    await live.scrollIntoViewIfNeeded();
    await live.getByRole('status').filter({ hasText: 'This demo could not start' }).waitFor();
    assert.equal(await live.getByRole('button', { name: 'Pause' }).count(), 0);
    assert.equal(await live.getByText('focus to resume').count(), 0);
    const attempts = await page.evaluate(() => window.webglAttempts);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await live.getByRole('button', { name: 'Run again' }).click();
    await page.waitForFunction((before) => window.webglAttempts > before, attempts);
    await live.getByRole('status').filter({ hasText: 'This demo could not start' }).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
