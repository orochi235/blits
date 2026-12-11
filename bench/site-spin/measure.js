// Measures frames requested and main-thread time per second on the docs site in three states
// (playing, paused, unfocused). Run through the playwright MCP (browser_run_code_unsafe) against
// a dev server on :4880, after prefixing a PAGES array, e.g.
//   const PAGES = [{ name: "home", path: "/" }, { name: "guide", path: "/guides/frame-loop/", scroll: ".live" }];
// Raw output goes to bench/runs/<date>-site-spin-*.json.

async (page) => {
  const BASE = 'http://localhost:4880';
  const WINDOW = 3000;
  const p = await page.context().newPage();
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    const s = { req: 0, ran: 0, cbMs: 0, timeouts: 0 };
    window.__spin = s;
    window.requestAnimationFrame = (cb) => {
      s.req++;
      return raf((t) => {
        s.ran++;
        const a = performance.now();
        try {
          cb(t);
        } finally {
          s.cbMs += performance.now() - a;
        }
      });
    };
    const st = window.setTimeout.bind(window);
    window.setTimeout = (...a) => {
      s.timeouts++;
      return st(...a);
    };
    window.__focus = true;
    document.hasFocus = () => window.__focus;
  });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  let events = [];
  cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
  const r = (x) => Math.round(x * 10) / 10;
  const sample = async () => {
    events = [];
    await cdp.send('Tracing.start', {
      categories: 'devtools.timeline,disabled-by-default-devtools.timeline,toplevel,__metadata',
      transferMode: 'ReportEvents',
    });
    const a = await p.evaluate(() => {
      console.timeStamp('spin-mark');
      return { ...window.__spin };
    });
    const t0 = Date.now();
    await p.waitForTimeout(WINDOW);
    const b = await p.evaluate(() => ({ ...window.__spin }));
    const sec = (Date.now() - t0) / 1000;
    const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
    await cdp.send('Tracing.end');
    await done;
    const mark = events.find(
      (e) => e.name === 'TimeStamp' && e.args?.data?.message === 'spin-mark',
    );
    const pid = mark?.pid;
    const main = mark?.tid;
    const traced = events.filter((e) => e.pid === pid && e.tid === main && e.ph === 'X' && e.dur);
    const ts = traced.map((e) => e.ts);
    const span = ts.length
      ? (Math.max(...traced.map((e) => e.ts + e.dur)) - Math.min(...ts)) / 1e6
      : sec;
    const sum = (name) =>
      traced.filter((e) => e.name === name).reduce((s, e) => s + e.dur / 1000, 0);
    const per = Math.max(span, sec);
    return {
      seconds: r(sec),
      rafPerSec: r((b.req - a.req) / sec),
      rafCallbackMsPerSec: r((b.cbMs - a.cbMs) / sec),
      timeoutsPerSec: r((b.timeouts - a.timeouts) / sec),
      mainBusyMsPerSec: r(sum('RunTask') / per),
      animationFrameMsPerSec: r(sum('FireAnimationFrame') / per),
      paintsPerSec: r(traced.filter((e) => e.name === 'Paint').length / per),
      traced: !!main,
    };
  };
  const results = [];
  try {
    for (const pg of PAGES) {
      await p.goto(BASE + pg.path, { waitUntil: 'domcontentloaded', timeout: 90000 });
      if (pg.scroll)
        await p.evaluate(
          (sel) => document.querySelector(sel)?.scrollIntoView({ block: 'center' }),
          pg.scroll,
        );
      await p.waitForTimeout(9000);
      const playing = await sample();
      const controls = await p.$$eval('.stage-control[data-glyph="pause"]', (bs) => {
        const vis = bs.filter((b) => {
          const q = b.getBoundingClientRect();
          return q.bottom > 0 && q.top < innerHeight;
        });
        for (const b of vis) b.click();
        return vis.length;
      });
      await p.waitForTimeout(800);
      const paused = await sample();
      await p.$$eval('.stage-control[data-glyph="play"]', (bs) => {
        for (const b of bs) {
          const q = b.getBoundingClientRect();
          if (q.bottom > 0 && q.top < innerHeight) b.click();
        }
      });
      await p.waitForTimeout(800);
      await p.evaluate(() => {
        window.__focus = false;
        window.dispatchEvent(new Event('blur'));
      });
      await p.waitForTimeout(1500);
      const unfocused = await sample();
      results.push({
        page: pg.name,
        path: pg.path,
        pausedControls: controls,
        playing,
        paused,
        unfocused,
      });
    }
  } finally {
    await p.close();
  }
  return JSON.stringify({
    at: new Date().toISOString(),
    server: 'astro dev',
    viewport: '1280x800',
    windowMs: WINDOW,
    results,
  });
};
