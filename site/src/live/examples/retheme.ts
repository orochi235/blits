import {
  color,
  hue,
  ink,
  kit,
  layHex,
  mix,
  oklab,
  patch,
  saturation,
  toHex,
  transport,
} from '@msb235/blits';
import { demo } from '../demo';
import { handoff } from '../handoff';
import { frameTime } from '../loop';
import { unrecorded } from '../play';

/** One color token of one element: the custom property it sets, and the color it was designed in. */
interface Token {
  el: HTMLElement;
  prop: '--bg' | '--fg' | '--line';
  base: number;
}
interface Theme {
  brand?: number[];
  mute?: number[];
}

// Brand shifts the hue, with gamut mapping when needed. Mute takes the chroma away.
const THEME = kit<Theme>({ brand: ink(hue()), mute: color(saturation()) });

const full = (rgb: number) => oklab(rgb);

const BRANDS = [
  { name: 'Indigo', rgb: 0x3b5bdb },
  { name: 'Teal', rgb: 0x0c8f80 },
  { name: 'Coral', rgb: 0xe0533d },
  { name: 'Plum', rgb: 0x9c36b5 },
];

const brand = (rgb: number) =>
  patch<Token, Theme>(0, () => ({ brand: full(rgb) }), { writes: ['brand'] });

/** Round the hue circle once over `ms`, with every source hue inside sRGB. */
const CYCLE = 8000;
const cycle = patch<Token, Theme>(
  CYCLE,
  (phase) => {
    const h = 2 * Math.PI * phase;
    return { brand: [0.5, 0.075 * Math.cos(h), 0.075 * Math.sin(h), 1] };
  },
  { writes: ['brand'] },
);

const mute = patch<Token, Theme>(0, () => ({ mute: [0.5, 0, 0, 1] }), { writes: ['mute'] });
/** Mute at no coverage, which changes nothing: what turning the mute off crossfades to. */
const unmute = patch<Token, Theme>(0, () => ({ mute: [0.5, 0, 0, 0] }), { writes: ['mute'] });

/** The mock's markup: each element's class, its text, and its tokens as designed, in indigo. */
const PARTS: [string, string, Partial<Record<Token['prop'], number>>][] = [
  ['mock-bar', 'Dashboard', { '--bg': 0x3b5bdb, '--fg': 0xffffff }],
  ['mock-title', 'Weekly report', { '--fg': 0x1c2236 }],
  [
    'mock-text',
    'Signups rose 12% on the week, led by the new onboarding flow.',
    { '--fg': 0x596079 },
  ],
  ['mock-chip', 'Draft', { '--bg': 0xdbe4ff, '--fg': 0x2b44a8 }],
  ['mock-chip', 'Q4', { '--bg': 0xe9ecef, '--fg': 0x495057 }],
  ['mock-primary', 'Publish', { '--bg': 0x3b5bdb, '--fg': 0xffffff }],
  ['mock-secondary', 'Preview', { '--bg': 0xedf2ff, '--fg': 0x2b44a8, '--line': 0x91a7ff }],
  ['mock-link', 'View history', { '--fg': 0x3b5bdb }],
];

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

export default demo((d) => {
  const { root } = d;
  const wrap = document.createElement('div');
  wrap.className = 'rig';
  const mock = document.createElement('div');
  mock.className = 'mock';
  const body = document.createElement('div');
  body.className = 'mock-body';
  const chips = document.createElement('div');
  chips.className = 'mock-row';
  const actions = document.createElement('div');
  actions.className = 'mock-row';
  const tokens: Token[] = [];
  let primary: HTMLElement | undefined;
  for (const [cls, text, props] of PARTS) {
    const el = document.createElement(
      cls === 'mock-title' ? 'h4' : cls === 'mock-text' ? 'p' : 'span',
    );
    el.className = cls;
    el.textContent = text;
    if (cls === 'mock-bar') mock.append(el);
    else if (cls === 'mock-chip') chips.append(el);
    else if (cls === 'mock-primary' || cls === 'mock-secondary') actions.append(el);
    else body.append(el);
    if (cls === 'mock-primary') primary = el;
    for (const [prop, base] of Object.entries(props))
      tokens.push({ el, prop: prop as Token['prop'], base: base as number });
  }
  body.insertBefore(chips, body.querySelector('.mock-link'));
  body.insertBefore(actions, body.querySelector('.mock-link'));
  mock.append(body);

  const row = document.createElement('div');
  row.className = 'rig-row';
  const button = (text: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    row.append(b);
    return b;
  };
  const brandButtons = BRANDS.map((b) => button(b.name));
  const cycleButton = button('Cycle');
  const muteButton = button('Disabled');
  const readout = document.createElement('p');
  readout.className = 'rig-read';
  wrap.append(mock, row, readout);
  root.append(wrap);
  d.stops(() => wrap.remove());

  const show = transport({ history: d.history(2 * CYCLE) });
  const m = mix<Token, Theme>(THEME, d.options('retheme', { transport: show }));
  d.closes(m);

  // Brands share a role, so changing brand crossfades one hue into the next, and so do the mute
  // and its unmute. Which brand is up and whether it is disabled are read from the mix, which a
  // seek back puts as it was: each voice is tagged with what it plays, and each change cues its
  // voice last, so the newest is in charge, fading or not, as the focus settle fades it.
  show.sync(frameTime());
  const fade = 700;
  const shown = (tag: string, as: string) => {
    const v = m.voices(tag).at(-1);
    return v !== undefined && m.voices(as).includes(v);
  };
  const picked = () =>
    m.voices('brand').length === 0 ? undefined : BRANDS.findIndex((b) => shown('brand', b.name));
  const muted = () => shown('mute', 'Disabled');
  const locked = unrecorded(m);
  const press = () => {
    const lock = locked();
    const i = picked();
    const off = muted();
    brandButtons.forEach((el, j) => {
      el.ariaPressed = String(j === i);
      el.disabled = lock;
    });
    cycleButton.ariaPressed = String(i === -1);
    muteButton.ariaPressed = String(off);
    cycleButton.disabled = lock;
    muteButton.disabled = lock;
  };
  const scene = (i: number) => {
    const b = BRANDS[i];
    const name = b?.name ?? 'Cycle';
    return {
      patch: b === undefined ? cycle : brand(b.rgb),
      role: 'brand',
      name,
      tags: ['brand', name],
      loop: b === undefined,
    };
  };
  const pick = (i: number) => {
    if (locked() || picked() === i) return;
    const leaving = m.voices('brand');
    const entering = scene(i);
    let seek = 0;
    const token = tokens[0];
    if (i === -1 && leaving.length > 0 && token !== undefined) {
      // Start the moving hue where this handoff begins, even if the stage is settled to rest.
      const { gain } = m;
      m.gain = 1;
      try {
        const brand = m.probe(token).brand;
        if (brand !== undefined) {
          const [, a = 0, b = 0] = oklab(toHex(brand, token.base));
          const phase = Math.atan2(b, a) / (2 * Math.PI);
          seek = ((phase + 1) % 1) * CYCLE;
        }
      } finally {
        m.gain = gain;
      }
    }
    const byBrand = BRANDS.map((b) => m.voices(b.name));
    // Freeze a departing cycle at its current hue so the short arc cannot change mid-handoff.
    if (i >= 0) for (const voice of m.voices('Cycle')) voice.rate = 0;
    handoff(
      m,
      tokens,
      leaving,
      (h) => scene(byBrand.findIndex((voices) => voices.includes(h))),
      { ...entering, seek },
      fade,
    );
  };
  brandButtons.forEach((el, i) => {
    d.on(el, 'click', () => pick(i));
  });
  d.on(cycleButton, 'click', () => pick(-1));

  d.on(muteButton, 'click', () => {
    if (locked()) return;
    const on = !muted();
    const mutedVoices = new Set(m.voices('Disabled'));
    const scene = (disabled: boolean) => {
      const name = disabled ? 'Disabled' : 'Enabled';
      return { patch: disabled ? mute : unmute, role: 'mute', name, tags: ['mute', name] };
    };
    const leaving = m.voices('mute');
    if (leaving.length === 0)
      m.cue({ ...scene(on), subjects: tokens, fade: { in: 500, out: 500 } });
    else handoff(m, tokens, leaving, (v) => scene(mutedVoices.has(v)), scene(on), 500);
  });
  pick(-1);

  const NONE = [0, 0, 0, 0];
  const pose: Theme = {};
  const paint = () => {
    press();
    let fill = 0;
    for (const t of tokens) {
      m.probe(t, pose);
      const out = layHex([pose.brand ?? NONE, pose.mute ?? NONE], t.base);
      t.el.style.setProperty(t.prop, hex(out));
      if (t.el === primary && t.prop === '--bg') fill = out;
    }
    const L = oklab(fill)[0] ?? 0;
    readout.textContent = `Publish ${hex(fill)}   lightness ${L.toFixed(3)}, as designed ${(oklab(0x3b5bdb)[0] ?? 0).toFixed(3)}`;
  };
  d.frame(show, (now) => show.sync(now), paint, { settle: [m] });
});
