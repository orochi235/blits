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
  // Found through its island, which the page is served with. Each figure comes as its island hydrates,
  // in any order, so the first figure after a heading can be a later demo's.
  const demoAfter = (heading) =>
    page
      .getByRole('heading', { name: heading })
      .locator('xpath=following::astro-island[1]')
      .locator('.live');
  const style = (locator, property) =>
    locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  const contrast = (locator, glow) =>
    locator.evaluate((original, peak) => {
      const el = peak === undefined ? original : original.cloneNode(true);
      if (peak !== undefined) {
        el.style.setProperty('--glow', String(peak));
        original.after(el);
      }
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
      if (peak !== undefined) el.remove();
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    }, glow);
  try {
    await visit('');
    const ledger = page.getByRole('region', { name: 'Voice ledger' }).first();
    await ledger.getByRole('checkbox', { name: 'Tint', exact: true }).check();
    await page.waitForFunction(() => {
      const entries = globalThis[Symbol.for('@msb235/blits/watch/1')]?.entries() ?? [];
      const logo = entries.find((entry) => entry.name === 'logo')?.mix;
      const home = entries.find((entry) => {
        const names = entry.mix.voices().map((handle) => entry.voice(handle)?.name);
        return names.includes('Tint') && names.includes('Wave');
      })?.mix;
      return !!logo && !!home && logo.transport === home.transport && Number.isFinite(home.now);
    });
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
    const goneValue = ledger.locator('tr.gone td').first();
    assert.equal(await style(goneValue, 'opacity'), '1');
    assert.equal(
      await style(goneValue, 'color'),
      await style(ledger.locator('thead th').first(), 'color'),
    );
    assert.match(await style(page.locator('.timeline').first(), 'touch-action'), /pan-y/);

    const glowWidths = (locator) =>
      locator.evaluate((el) => {
        const copy = el.cloneNode(true);
        el.after(copy);
        const widths = [0, 1].map((glow) => {
          copy.style.setProperty('--glow', String(glow));
          return getComputedStyle(copy).outlineWidth;
        });
        copy.remove();
        return widths;
      });

    await visit('guides/in-order/');
    const report = page.locator('.in-order');
    // The card goes in empty and its first painted frame fills it, so wait for text, not for the card.
    await report.locator('.in-order-heading', { hasText: /\S/ }).waitFor();
    const accessible = await report.ariaSnapshot();
    assert.match(accessible, /heading "Quarterly report"/);
    assert.match(accessible, /paragraph: Revenue rose twelve percent on the quarter\./);
    await page.getByRole('button', { name: 'Data loaded' }).click();
    const badge = page.locator('.in-order-badge');
    await badge.waitFor({ state: 'visible' });
    const ratio = await contrast(badge);
    assert.ok(ratio >= 4.5, `the live badge contrast is ${ratio.toFixed(2)}:1`);

    await visit('engine/');
    const benchmark = page.getByRole('table').filter({ hasText: 'CPU drawing' });
    assert.ok(
      await benchmark.evaluate((table) => {
        const scroll = table.closest('.table-scroll');
        return (
          document.documentElement.scrollWidth === innerWidth &&
          scroll !== null &&
          scroll.scrollWidth > scroll.clientWidth &&
          getComputedStyle(scroll).overflowX === 'auto'
        );
      }),
      'the wide benchmark scrolls within the phone viewport',
    );

    await visit('channel/');
    await demoAfter('Two kinds of color').scrollIntoViewIfNeeded();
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

    for (const [width, fontSize] of [
      [320, 32],
      [200, 16],
    ]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate((size) => {
        document.documentElement.style.fontSize = `${size}px`;
      }, fontSize);
      await page.locator('.live-stage').first().scrollIntoViewIfNeeded();
      const fetch = page.getByRole('button', { name: 'Fetch builds' });
      const builds = page.locator('.status-row').filter({ has: fetch });
      await fetch.dispatchEvent('click');
      assert.ok(
        await builds.evaluate((row) => {
          const list = row.closest('.status-list').getBoundingClientRect();
          const name = document.createRange();
          name.selectNodeContents(row.children[1]);
          const label = name.getBoundingClientRect();
          const state = row.querySelector('.status-state').getBoundingClientRect();
          const action = row.querySelector('button').getBoundingClientRect();
          const overlapsState =
            label.right > state.left && label.bottom > state.top && label.top < state.bottom;
          return !overlapsState && action.left >= list.left && action.right <= list.right;
        }),
        `the query name and Fetch fit at ${width}px with a ${fontSize}px root font`,
      );
    }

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

    assert.equal(await style(page.locator('.debug-read'), 'white-space'), 'pre');
    assert.equal(await style(page.locator('.debug-read'), 'overflow-x'), 'auto');
    assert.notEqual(
      ...(await lamp.evaluate((el) => {
        const copy = el.cloneNode(true);
        el.after(copy);
        const widths = [0, 1].map((glow) => {
          copy.style.setProperty('--glow', String(glow));
          return getComputedStyle(copy, '::after').borderTopWidth;
        });
        copy.remove();
        return widths;
      })),
    );

    await visit('guides/in-order/');
    assert.notEqual(...(await glowWidths(page.locator('.in-order-badge'))));
    const rule = page.locator('.in-order-rule');
    assert.notEqual(
      await style(rule, 'background-color'),
      await style(page.locator('.in-order'), 'background-color'),
    );

    await visit('examples/retheme/');
    await page.locator('.live').first().scrollIntoViewIfNeeded();
    const mock = page.locator('.mock-primary');
    assert.equal(await style(mock, 'forced-color-adjust'), 'none');
    const previous = await style(mock, 'background-color');
    await page.getByRole('button', { name: 'Teal', exact: true }).click();
    const teal = page.getByRole('button', { name: 'Teal', exact: true });
    await page.waitForFunction(
      () => document.querySelector('.rig-row button[aria-pressed="true"]')?.textContent === 'Teal',
    );
    assert.equal(await style(teal, 'border-top-style'), 'double');
    await page.waitForFunction(
      (before) =>
        getComputedStyle(document.querySelector('.mock-primary')).backgroundColor !== before,
      previous,
    );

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
    const glow = demoAfter('Hover glow');
    // A demo builds its cards only once its stage is on screen.
    await glow.scrollIntoViewIfNeeded();
    const hit = glow.locator('.card-hit').first();
    await hit.scrollIntoViewIfNeeded();
    const cardBounds = await hit.boundingBox();
    const cardX = cardBounds.x + cardBounds.width / 2;
    const face = hit.locator('.card');
    assert.notEqual(...(await glowWidths(face)));
    const waitForGlow = async () =>
      page.waitForFunction(
        (el) => Number(el.style.getPropertyValue('--glow')) > 0.95,
        await face.elementHandle(),
      );
    await page.mouse.move(cardX, cardBounds.y + cardBounds.height - 2);
    await waitForGlow();
    assert.equal(await hit.evaluate((el) => el.matches(':hover')), true);
    await page.mouse.move(cardX, cardBounds.y - 3);
    assert.equal(await face.evaluate((el) => el.matches(':hover')), true);
    await waitForGlow();

    const crossfade = demoAfter('Crossfade between loops');
    await crossfade.scrollIntoViewIfNeeded();
    const dot = crossfade.locator('.dot').first();
    assert.equal(await style(dot, 'border-top-style'), 'solid');
    const dotHandle = await dot.elementHandle();
    await page.waitForFunction((el) => el.style.backgroundColor !== '', dotHandle);
    const waveColor = await style(dot, 'background-color');
    await crossfade.getByRole('button', { name: 'Switch to pulse' }).click();
    await page.waitForFunction(
      ({ el, before }) => getComputedStyle(el).backgroundColor !== before,
      { el: dotHandle, before: waveColor },
    );
    assert.ok(
      await crossfade.locator('.dots').evaluate((row) => {
        const stage = row.closest('.live-stage').getBoundingClientRect();
        for (const dot of row.children) dot.style.transform = 'scale(1.5)';
        return [...row.children].every((dot) => {
          const rect = dot.getBoundingClientRect();
          return rect.left >= stage.left && rect.right <= stage.right;
        });
      }),
      'pulse dots fit the 320px stage at maximum scale',
    );

    await page.emulateMedia({ forcedColors: 'none', colorScheme: 'dark' });
    await visit('guides/debugging/');
    assert.ok(
      (await contrast(page.locator('.debug-lamp').first(), 1)) >= 4.5,
      'the brightest dark-mode lamp keeps its label legible',
    );
    await page.emulateMedia({ colorScheme: 'light' });
    await page.setViewportSize({ width: 200, height: 844 });
    await visit('examples/stack-order/?engine=cpu');
    await page.locator('.live').first().scrollIntoViewIfNeeded();
    assert.ok(
      await page.locator('.rig-pair').evaluate((pair) => {
        const bounds = pair.closest('.live-stage').getBoundingClientRect();
        return [...pair.querySelectorAll('canvas')].every((canvas) => {
          const rect = canvas.getBoundingClientRect();
          return rect.left >= bounds.left && rect.right <= bounds.right + 1;
        });
      }),
      'each comparison canvas fits a single narrow column',
    );
    const stage = page.locator('.live-output').first();
    await page.setViewportSize({ width: 320, height: 844 });
    for (const size of [16, 32]) {
      await page.evaluate((size) => {
        document.documentElement.style.fontSize = `${size}px`;
        window.dispatchEvent(new Event('blur'));
      }, size);
      const hint = page.getByText('Paused — focus to resume', { exact: true }).first();
      await hint.waitFor();
      const before = await stage.boundingBox();
      assert.ok(
        await stage.evaluate((output) => {
          const artwork = output.getBoundingClientRect();
          const controls = output.closest('.live').querySelector('.stage-controls');
          return [...controls.children].every((el) => {
            const box = el.getBoundingClientRect();
            return box.right <= artwork.right && box.bottom <= artwork.top;
          });
        }),
        'the Live controls and hint stay above the artwork at enlarged text sizes',
      );
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await hint.waitFor({ state: 'hidden' });
      assert.equal((await stage.boundingBox()).y, before.y);
    }
    await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
    await stage.evaluate((el) => {
      el.dataset.failed = '';
    });
    await page
      .locator('.stage-controls')
      .first()
      .getByRole('button', { name: 'Pause' })
      .waitFor({ state: 'hidden' });
    await stage.evaluate((el) => {
      delete el.dataset.failed;
    });
    await page.locator('.stage-controls').first().getByRole('button', { name: 'Pause' }).waitFor();

    await page.setViewportSize({ width: 640, height: 844 });
    await visit('guides/react/');
    const card = page.getByRole('button', { name: 'Channel', exact: true });
    await card.click();
    await card.locator('..').getByText('lifted', { exact: true }).waitFor();
    assert.ok(
      await card.evaluate((button) => {
        const face = button.querySelector('.card');
        const before = face.style.transform;
        face.style.setProperty('transform', 'translateY(-10px)', 'important');
        const box = button.getBoundingClientRect();
        const at = document.elementFromPoint(box.left + box.width / 2, box.top - 5);
        face.style.transform = before;
        return getComputedStyle(face).pointerEvents === 'none' && !button.contains(at);
      }),
      'the transformed card face does not extend the button hit area',
    );

    await page.setViewportSize({ width: 320, height: 844 });

    await page.emulateMedia({ forcedColors: 'active' });
    await visit('');
    const head = page.locator('.timeline-head').first();
    assert.notEqual(await style(head, 'background-color'), await style(head, 'outline-color'));
  } finally {
    await page.close();
  }
}
