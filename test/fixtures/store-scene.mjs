/**
 * One scene played against a history store, with whichever build of blits it is given, so the records
 * an older build paged out can be read back by this one. `node test/fixtures/store-scene.mjs <dist> <out>`
 * writes a fixture from the build in `<dist>`.
 */

const patch = { form: 'fn', duration: 1e6, writes: ['x'], at: (u) => ({ x: u * 1e6 }) };

/** Plays it into `store`, and hands back the mix with what each frame read live. */
export function play({ kit, mix, sum }, tape, store) {
  const m = mix(kit({ x: sum(), y: sum(), z: sum() }), {
    history: { ms: 150, tape, store, revive: (as) => specs[as] },
  });
  const specs = {
    gone: { as: 'gone', patch, fade: { out: 0 } },
    stays: { as: 'stays', patch: { ...patch, writes: ['y'], at: (u) => ({ y: u * 1e6 }) } },
    // With no owner, it is paged out whole once it has left.
    lone: {
      as: 'lone',
      patch: { ...patch, writes: ['z'], at: (u) => ({ z: u * 1e6 }) },
      fade: { out: 0 },
    },
  };
  const read = [];
  const calls = {
    200: () => {
      gone.rate = 2;
      lone.rate = -2;
      stays.ramp(3, 40);
    },
    260: () => {
      stays.seek(50, { state: 'keep' });
      lone.seek(300);
    },
    // Back over every change, then forward over them again.
    300: () => {
      owner.rate = -1;
    },
    450: () => {
      owner.rate = 1;
    },
    // Back over one of them, where a write hides the one ahead.
    700: () => {
      owner.rate = -1;
    },
    760: () => {
      owner.rate = 1;
    },
    770: () => {
      stays.rate = 0.5;
    },
    500: () => lone.ramp(1, 100),
    900: () => {
      gone.fade({ over: 0 });
      lone.fade({ over: 0 });
    },
  };
  m.sync(0);
  const owner = m.owns({});
  const gone = m.cue({ ...specs.gone, owner, start: 0 });
  const stays = m.cue({ ...specs.stays, owner, start: 0 });
  const lone = m.cue({ ...specs.lone, start: 0 });
  for (let t = 0; t <= 2000; t += 10) {
    m.sync(t);
    calls[t]?.();
    const { x, y, z } = m.probe('a');
    read.push([t, x, y, z]);
  }
  return { m, read };
}

const ODD = { Infinity, '-Infinity': -Infinity, NaN };

export const encode = (value) =>
  JSON.stringify(value, (_, v) =>
    typeof v === 'number' && !Number.isFinite(v)
      ? { $n: String(v) }
      : v === undefined
        ? { $n: 'undefined' }
        : v instanceof Map
          ? { $map: [...v] }
          : v instanceof Set
            ? { $set: [...v] }
            : ArrayBuffer.isView(v)
              ? { $array: v.constructor.name, of: [...v] }
              : v,
  );

/** Undoes `encode`. */
export function decode(text) {
  const walk = (v) => {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(walk);
    if ('$n' in v) return v.$n === 'undefined' ? undefined : ODD[v.$n];
    if ('$map' in v) return new Map(walk(v.$map));
    if ('$set' in v) return new Set(walk(v.$set));
    if ('$array' in v) return globalThis[v.$array].from(walk(v.of));
    return Object.fromEntries(Object.entries(v).map(([k, w]) => [k, walk(w)]));
  };
  return walk(JSON.parse(text));
}

if (process.argv[1]?.endsWith('store-scene.mjs')) {
  const { writeFileSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const [dist, out] = process.argv.slice(2);
  const blits = await import(resolve(dist, 'index.js'));
  const { createHistory } = await import('@weasel-js/history');
  const rows = [];
  const store = {
    page: (all) => rows.push(...all.map((p) => structuredClone(p))),
    load: async () => [],
    cut() {},
  };
  const { read } = play(blits, createHistory, store);
  writeFileSync(out, `${encode({ rows, read })}\n`);
  console.log(rows.length, 'records', [...new Set(rows.map((r) => r.stream))].join(' '));
}
