import { expect, it, vi } from 'vitest';

const DOTS = 6;

/** A material that keeps the color last written to it. */
const material = () => {
  const made = { hex: 0, color: { setHex: (hex: number) => (made.hex = hex) } };
  return Object.assign(made, { clone: material, dispose: () => {} });
};
/** A mesh that keeps the position last written to it. */
const mesh = () => {
  const made = {
    at: [0, 0, 0],
    position: { set: (...to: number[]) => (made.at = to) },
    quaternion: { set: () => {} },
    scale: { setScalar: () => {} },
    material: material(),
  };
  return made;
};

/** The listing on stand-ins for three's objects, with each animation frame given by hand. */
async function scene() {
  vi.resetModules();
  let next: ((now: number) => void) | undefined;
  vi.stubGlobal('requestAnimationFrame', (fn: typeof next) => {
    next = fn;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    next = undefined;
  });
  const document = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal('document', document);
  vi.spyOn(performance, 'now').mockReturnValue(1000);
  const meshes = [mesh(), mesh()];
  let hit: ReturnType<typeof mesh> | undefined;
  vi.stubGlobal('meshUnderPointer', () => hit);
  const array = new Float32Array(DOTS * 16);
  const layout = { columns: 6 };
  const render = vi.fn();
  vi.stubGlobal('meshes', meshes);
  vi.stubGlobal('scene', {});
  vi.stubGlobal('camera', {});
  vi.stubGlobal('renderer', { render });
  vi.stubGlobal('field', {
    count: DOTS,
    instanceMatrix: { array, needsUpdate: false },
    computeBoundingSphere: () => {},
  });
  vi.stubGlobal('grid', (i: number) => ({
    x: i % layout.columns,
    z: Math.floor(i / layout.columns),
  }));
  const listing = await import('./meshes');
  return {
    ...listing,
    meshes,
    point(at?: ReturnType<typeof mesh>) {
      hit = at;
      listing.pointerChanged();
    },
    layout,
    render,
    document,
    /** Runs the frame asked for, and says whether there was one. */
    frame(now: number) {
      const run = next;
      next = undefined;
      run?.(now);
      return run !== undefined;
    },
    /** How high each instance was last drawn. */
    heights: () => Array.from({ length: DOTS }, (_, i) => array[i * 16 + 13] as number),
    finish() {
      listing.stop();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    },
  };
}

it('leaves the time a tab spent hidden out of the scene', async () => {
  const { show, frame, document, finish } = await scene();
  try {
    frame(1016);
    frame(1100);
    document.hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    document.hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    const before = show.now;
    frame(9000);
    frame(9016);
    expect(show.now - before).toBeLessThan(50);
  } finally {
    finish();
  }
});

it('glows the part whose mesh a raycast hit, until the pointer leaves', async () => {
  const { point, frame, meshes, finish } = await scene();
  const hexes = () => meshes.map((m) => m.material.hex);
  try {
    frame(1016);
    const [first, second] = meshes as [(typeof meshes)[0], (typeof meshes)[0]];
    expect(hexes()).toEqual([0x8899aa, 0x8899aa]);
    point(second);
    for (let now = 1032; now < 1400; now += 16) frame(now);
    expect(hexes()).toEqual([0x8899aa, 0xff8a3d]);
    point();
    for (let now = 1400; now < 2000; now += 16) frame(now);
    expect(hexes()).toEqual([0x8899aa, 0x8899aa]);
    // Another object in the host's scene is no part.
    expect(() => point({ ...first })).not.toThrow();
  } finally {
    finish();
  }
});

it('lets a hover end, or begin, after the scene has stopped', async () => {
  const { point, stop, frame, meshes, finish } = await scene();
  const [first] = meshes as [(typeof meshes)[0]];
  try {
    frame(1016);
    point(first);
    stop();
    expect(() => point()).not.toThrow();
    expect(() => point(first)).not.toThrow();
  } finally {
    finish();
  }
});

it.each(['playing', 'sought back', 'at rate 0'])(
  'ripples the field by the grid it is drawn on after a reflow, %s',
  async (state) => {
    const { show, instances, layout, heights, frame, finish } = await scene();
    let now = 1000;
    const play = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        now += 16;
        frame(now);
      }
    };
    const at = (ripple: number) => 0.3 * Math.sin(2 * Math.PI * (show.now / 1800 - ripple / 30));
    // Its cue is at the setup sync, the zero of its passes.
    const start = show.now;
    const expected = (ripples: number[]) => ripples.map((r) => at(r + start / 60));
    const close = (ripples: number[]) => {
      const want = expected(ripples);
      for (const [i, h] of heights().entries()) expect(h).toBeCloseTo(want[i] as number, 4);
    };
    try {
      play(40);
      close([0, 1, 2, 3, 4, 5]);
      if (state === 'sought back') show.seek(show.now - 300);
      if (state === 'at rate 0') {
        show.rate = 0;
        play(2);
      }
      layout.columns = 2;
      if (state === 'at rate 0') instances.mix.touch();
      play(1);
      close([0, 1, 1, 2, 2, 3]);
    } finally {
      finish();
    }
  },
);

it('draws the pose sought with no frame running', async () => {
  const { show, frame, meshes, render, finish } = await scene();
  try {
    frame(1016);
    const [first] = meshes as [(typeof meshes)[0]];
    const early = first.at;
    for (let now = 1032; now < 1500; now += 16) frame(now);
    expect(first.at).not.toEqual(early);
    render.mockClear();
    show.seek(show.now - 480);
    expect(render).toHaveBeenCalledTimes(1);
    expect(first.at).toEqual(early);
  } finally {
    finish();
  }
});
