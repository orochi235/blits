import assert from 'node:assert/strict';

export async function explainerChecks(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 844 },
    colorScheme: 'light',
    reducedMotion: 'no-preference',
  });
  const visit = async (path) => {
    await page.goto(new URL(path, base).href);
    if (path.startsWith('guides/')) await page.locator('.live').first().scrollIntoViewIfNeeded();
  };
  const style = (locator, property) =>
    locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  try {
    await visit('');
    const ledger = page.getByRole('region', { name: 'Voice ledger' }).first();
    await ledger.getByRole('checkbox', { name: 'Tint', exact: true }).check();
    const pulse = ledger.getByRole('checkbox', { name: 'Pulse', exact: true });
    await pulse.uncheck();
    await pulse.focus();
    assert.equal(await ledger.evaluate((el) => getComputedStyle(el).overflowX), 'auto');
    const bounds = await ledger.evaluate((el) => ({
      right: el.getBoundingClientRect().right,
      outer: el.clientWidth,
      inner: el.scrollWidth,
    }));
    assert.ok(bounds.right <= 320, 'the ledger scrolls within the phone viewport');
    assert.ok(bounds.inner > bounds.outer, 'wide values remain available by scrolling');
    assert.equal(await style(ledger.locator('tr.gone th').first(), 'opacity'), '1');
    assert.equal(await style(ledger.locator('tr.gone td').first(), 'opacity'), '0.4');
    assert.match(await style(page.locator('.timeline').first(), 'touch-action'), /pan-y/);

    await visit('guides/in-order/');
    await page.getByRole('button', { name: 'Data loaded' }).click();
    const badge = page.locator('.in-order-badge');
    await badge.waitFor({ state: 'visible' });
    const ratio = await badge.evaluate((el) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d');
      const luminance = (color) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((n) => {
          const s = n / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const style = getComputedStyle(el);
      const fg = luminance(style.color);
      const bg = luminance(style.backgroundColor);
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    });
    assert.ok(ratio >= 4.5, `the live badge contrast is ${ratio.toFixed(2)}:1`);

    await page.emulateMedia({ forcedColors: 'active' });
    await visit('guides/scrubbing/');
    const dots = page.locator('.scrub-dot');
    await dots.first().waitFor();
    assert.ok(
      await dots.evaluateAll((buttons) =>
        buttons.every((el) => {
          const { width, height } = el.getBoundingClientRect();
          return Math.abs(width - height) < 0.1 && width >= 24;
        }),
      ),
      'the seven dots keep their circular hit areas',
    );
    assert.notEqual(
      await style(dots.first(), 'background-color'),
      await style(page.locator('.scrub-demo'), 'background-color'),
    );
    assert.equal(await style(dots.first(), 'forced-color-adjust'), 'none');
    const glyphs = await page.evaluate(() => {
      return ['play', 'pause'].map((name) => {
        const button = document.createElement('button');
        button.dataset.glyph = name;
        document.body.append(button);
        const face = getComputedStyle(button, '::before');
        return [face.forcedColorAdjust, face.clipPath, face.backgroundImage];
      });
    });
    assert.equal(glyphs[0][0], 'none');
    assert.match(glyphs[0][1], /polygon/);
    assert.equal(glyphs[1][0], 'none');
    assert.match(glyphs[1][2], /linear-gradient/);

    await visit('guides/debugging/');
    const lamp = page.locator('.debug-lamp').nth(2);
    await lamp.click();
    assert.equal(await lamp.getAttribute('aria-pressed'), 'true');
    assert.equal(await style(lamp, 'border-top-style'), 'double');

    await visit('guides/patch-library/');
    const lampColors = await page
      .locator('.glow-lamp')
      .first()
      .evaluate((el) => {
        const copy = el.cloneNode();
        el.after(copy);
        return [0, 1].map((glow) => {
          copy.style.setProperty('--glow', String(glow));
          return getComputedStyle(copy).backgroundColor;
        });
      });
    assert.notEqual(...lampColors);

    await visit('examples/');
    const crossfade = page
      .getByRole('heading', { name: 'Crossfade between loops' })
      .locator('xpath=following::figure[contains(@class, "live")][1]');
    await crossfade.scrollIntoViewIfNeeded();
    assert.equal(await style(crossfade.locator('.dot').first(), 'border-top-style'), 'solid');
    await visit('');
    const head = page.locator('.timeline-head').first();
    assert.notEqual(await style(head, 'background-color'), await style(head, 'outline-color'));
  } finally {
    await page.close();
  }
}
