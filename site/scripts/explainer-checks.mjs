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

    await visit('engine/');
    const benchmark = page.getByRole('table').filter({ hasText: 'CPU drawing' });
    assert.ok(
      await benchmark.evaluate(
        (table) =>
          document.documentElement.scrollWidth === innerWidth &&
          table.scrollWidth > table.clientWidth &&
          getComputedStyle(table).overflowX === 'auto',
      ),
      'the wide benchmark scrolls within the phone viewport',
    );

    await visit('channel/');
    await page
      .getByRole('heading', { name: 'Two kinds of color' })
      .locator('xpath=following::figure[contains(@class, "live")][1]')
      .scrollIntoViewIfNeeded();
    const swatches = page.locator('.inks');
    await swatches.waitFor();
    assert.ok(
      await swatches.evaluate((grid) => {
        const stage = grid.closest('.live-stage').getBoundingClientRect();
        return [...grid.children].every((cell) => {
          const rect = cell.getBoundingClientRect();
          return rect.left >= stage.left && rect.right <= stage.right;
        });
      }),
      'ink swatches and labels fit their stage',
    );

    await visit('examples/retheme/');
    await page.locator('.live').first().scrollIntoViewIfNeeded();
    const readout = page.locator('.rig-read').filter({ hasText: 'Publish' });
    await readout.waitFor();
    assert.ok(
      await readout.evaluate((el) => {
        const stage = el.closest('.live-stage').getBoundingClientRect();
        return (
          el.scrollWidth <= el.clientWidth + 1 &&
          el.getBoundingClientRect().left >= stage.left &&
          el.getBoundingClientRect().right <= stage.right &&
          getComputedStyle(el).whiteSpace === 'pre-wrap'
        );
      }),
      'the retheme readout wraps inside its stage',
    );

    await visit('examples/stack-order/');
    await page.locator('.live').first().scrollIntoViewIfNeeded();
    for (const type of ['a', 'b']) {
      const chip = page.locator(`.rig-chip-${type}`).first();
      assert.equal(await style(chip, 'color'), 'rgb(21, 24, 32)');
    }

    await page.setViewportSize({ width: 280, height: 844 });
    await visit('guides/status-lights/');
    const status = page.locator('.status-row').first();
    await status.getByRole('button', { name: 'Fetch' }).click();
    assert.ok(
      await status.evaluate((row) => {
        const stage = row.closest('.live-stage').getBoundingClientRect();
        return [row.querySelector('.status-state'), row.querySelector('button')].every((el) => {
          const rect = el.getBoundingClientRect();
          return rect.left >= stage.left && rect.right <= stage.right;
        });
      }),
      'status text and Fetch both fit at 280 pixels',
    );

    await page.setViewportSize({ width: 320, height: 844 });
    await visit('guides/scrubbing/');
    const slider = page.getByRole('slider', { name: 'Mix time' });
    await slider.waitFor();
    await page.waitForFunction(() => {
      const range = document.querySelector('.scrub-controls input');
      return Number(range.max) - Number(range.min) > 300;
    });
    await slider.press('ArrowLeft');
    const back = await slider.evaluate((el) => [Number(el.value), Number(el.max)]);
    await page.waitForTimeout(80);
    await slider.press('ArrowLeft');
    const older = await slider.evaluate((el) => [Number(el.value), Number(el.max)]);
    assert.ok(older[0] < back[0] && older[1] === back[1], 'keyboard steps hold the recorded range');
    await slider.press('ArrowRight');
    assert.ok(
      (await slider.evaluate((el) => Number(el.value))) > older[0],
      'keyboard scrubbing plays forward too',
    );
    await slider.press('End');
    assert.equal(await slider.evaluate((el) => el.value), await slider.getAttribute('max'));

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
