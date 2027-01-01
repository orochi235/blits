import { color, type Handle, kit, mix, mul, patch, toHex } from '@msb235/blits';
import { checkPatch } from '@msb235/blits/testing';
import {
  type GlowPose,
  glowChannels,
  type Lamp,
  nearAt,
  pulse,
} from '../../snippets/guides/patch-library/glow';
import { demo } from '../demo';
import { frameTime } from '../loop';
import { recordedControls } from '../play';

interface Bulb extends Lamp {
  el: HTMLElement;
}
interface Flicker {
  phase: number;
}

type Fault = 'undeclared' | 'shared' | 'subject' | 'unpack';
const FAULTS: [Fault, string][] = [
  ['undeclared', 'Write tint, undeclared'],
  ['shared', 'Share one state'],
  ['subject', 'Change the subject'],
  ['unpack', 'Drop unpack'],
];

/** A stateful flicker in the glow library's shape, with whichever faults are switched on. */
function flicker(faults: ReadonlySet<Fault>) {
  const shared: Flicker = { phase: 0 };
  return patch<Lamp, GlowPose, Flicker>(
    0,
    (_phase, lamp, setting) => {
      if (faults.has('subject')) (lamp as Lamp & { seen?: number }).seen = setting.state.phase;
      const glow = 0.4 * (0.5 - 0.5 * Math.cos(2 * Math.PI * setting.state.phase));
      return faults.has('undeclared') ? { glow, tint: [0.6, 0.1, 0.1, 1] } : { glow };
    },
    {
      writes: ['glow'],
      kit: glowChannels,
      state: () => (faults.has('shared') ? shared : { phase: 0 }),
      step: (state, dt, lamp) => {
        state.phase = (state.phase + (dt * (1 + lamp.x / 400)) / 900) % 1;
      },
      pack: (state) => state.phase,
      unpack: faults.has('unpack') ? undefined : (data) => ({ phase: data as number }),
    },
  );
}

const COUNT = 5;
const SPACING = 80;
const FAR = -10_000;
/** Whether two offsets are one place, less the rounding a scroll leaves in them, px. */
const same = (a: number, b: number) => Math.abs(a - b) < 0.01;
/** Lines the checkPatch readout holds room for. */
const LINES = 6;

export default demo((d) => {
  const { root } = d;
  const wrap = document.createElement('div');
  wrap.className = 'rig';
  const stage = document.createElement('div');
  stage.className = 'glow-lamps';
  const bulbs: Bulb[] = Array.from({ length: COUNT }, (_, i) => {
    const el = document.createElement('span');
    el.className = 'glow-lamp';
    stage.append(el);
    return { x: (i - (COUNT - 1) / 2) * SPACING, y: 0, el };
  });
  const faultRow = document.createElement('div');
  faultRow.className = 'rig-row';
  const toggles = FAULTS.map(([fault, text]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.setAttribute('aria-pressed', 'false');
    faultRow.append(b);
    return [fault, b] as const;
  });
  const checked = document.createElement('p');
  checked.className = 'rig-read';
  const clashRow = document.createElement('div');
  clashRow.className = 'rig-row';
  const clashButton = document.createElement('button');
  clashButton.type = 'button';
  clashButton.textContent = 'Cue pulse where glow is mul()';
  clashRow.append(clashButton);
  const refused = document.createElement('p');
  refused.className = 'rig-read glow-refused';
  wrap.append(stage, faultRow, checked, clashRow, refused);
  root.append(wrap);

  const m = mix<Bulb, GlowPose>(
    kit<GlowPose>({ ...glowChannels }),
    d.options('patch-library: lamps', {
      labelOf: (b: Bulb) => `lamp ${bulbs.indexOf(b) + 1}`,
    }),
  );
  d.closes(m);
  // Synced once before the first cues, or the flicker's fade in is over by the first frame.
  m.sync(frameTime());
  m.cue({ patch: pulse, subjects: bulbs, loop: true, weight: 0.5, name: 'pulse' });
  const controls = recordedControls(d, m);
  const positions = new WeakMap<Handle<Bulb>, { x: number; y: number }>();

  let pointer: { id: number; x: number; y: number } | null = null;
  // Keep client coordinates so a layout change can update the distance without a pointer move.
  // A cue owns its pointer coordinates, so an old glow plays on the same fixed lamp positions.
  const measure = () => {
    if (controls.locked()) {
      controls.whenUnlocked(layout);
      return false;
    }
    const at = pointer;
    const box = stage.getBoundingClientRect();
    const inside =
      at !== null && at.x >= box.left && at.x <= box.right && at.y >= box.top && at.y <= box.bottom;
    let x = FAR;
    let y = 0;
    if (inside) {
      // Map the live row into the fixed lamp coordinates the tape uses.
      const first = bulbs[0]?.el.getBoundingClientRect();
      const last = bulbs[COUNT - 1]?.el.getBoundingClientRect();
      if (first !== undefined && last !== undefined) {
        const left = first.left + first.width / 2;
        const right = last.left + last.width / 2;
        const width = right - left;
        const scale = width > 0 ? ((COUNT - 1) * SPACING) / width : 1;
        x = (at.x - (left + right) / 2) * scale;
        y = (at.y - (box.top + box.height / 2)) * scale;
      }
    }
    const voice = m.voices('near').findLast((v) => v.state === 'live');
    const last = voice && positions.get(voice);
    if (same(last?.x ?? FAR, x) && same(last?.y ?? 0, y)) return false;
    voice?.fade({ over: 0 });
    if (x !== FAR) {
      const position = { x, y };
      const next = m.cue({
        patch: nearAt(position),
        subjects: bulbs,
        name: 'near',
        tags: ['near'],
      });
      positions.set(next, position);
    }
    return true;
  };
  const layout = () => {
    if (measure()) d.repaint();
  };
  const resize = new ResizeObserver(layout);
  for (let el: HTMLElement | null = stage; el !== null; el = el.parentElement) resize.observe(el);
  for (const b of bulbs) resize.observe(b.el);
  d.stops(() => resize.disconnect());
  d.on(window, 'resize', measure);
  d.on(window, 'scroll', measure);
  measure();
  d.on(
    window,
    'pointermove',
    (e) => {
      if (pointer === null) pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      else {
        pointer.id = e.pointerId;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
      measure();
    },
    { capture: true },
  );
  const leave = (e: PointerEvent) => {
    if (pointer?.id !== e.pointerId) return;
    pointer = null;
    measure();
  };
  d.on(window, 'pointerout', (e) => {
    if (e.relatedTarget === null) leave(e);
  });
  d.on(window, 'pointercancel', leave);
  d.on(window, 'pointerup', (e) => {
    if (e.pointerType === 'touch') leave(e);
  });

  const check = (faults: ReadonlySet<Fault>): string => {
    const problems = checkPatch(flicker(faults), {
      subject: { x: 0, y: 0 },
      kit: glowChannels,
    });
    const lines = [
      'checkPatch(flicker, { subject, kit: glowChannels })',
      ...(problems.length === 0 ? ['  []'] : problems.map((s) => `  ${s}`)),
    ];
    for (let i = lines.length; i < LINES; i++) lines.push(' ');
    return lines.join('\n');
  };
  // Which faults are on is kept by the flicker voice that has them, the newest one cued, so a seek
  // back puts the buttons and the check back with it.
  const cued = new WeakMap<Handle<Bulb>, { faults: ReadonlySet<Fault>; checked: string }>();
  const current = () => {
    const newest = m.voices('flicker').at(-1);
    return newest && cued.get(newest);
  };
  const recue = (faults: ReadonlySet<Fault>) => {
    // Read from the mix, which a seek back puts as it was, so no flicker it brings back stays on.
    for (const v of m.voices('flicker')) if (v.state !== 'fading') v.fade({ over: 300 });
    const voice = m.cue({
      patch: flicker(faults),
      subjects: bulbs,
      fade: { in: 300 },
      name: 'flicker',
      tags: ['flicker'],
    });
    cued.set(voice, { faults, checked: check(faults) });
  };
  for (const [fault, b] of toggles)
    controls.on(b, 'click', () => {
      const faults = new Set(current()?.faults);
      if (!faults.delete(fault)) faults.add(fault);
      recue(faults);
    });
  recue(new Set());

  const clashKit = kit<GlowPose>({ glow: mul(), tint: color() });
  d.on(clashButton, 'click', () => {
    const other = mix<Bulb, GlowPose>(clashKit, d.options('patch-library: mul host'));
    try {
      other.cue({ patch: pulse, loop: true });
      refused.textContent = 'cue took it';
    } catch (e) {
      refused.textContent = (e as Error).message;
    } finally {
      other.close();
    }
  });
  refused.textContent = ' ';

  const pose = m.pose();
  const paint = () => {
    controls.paint();
    const now = current();
    for (const [fault, b] of toggles)
      b.setAttribute('aria-pressed', String(now?.faults.has(fault) ?? false));
    if (now !== undefined && checked.textContent !== now.checked) checked.textContent = now.checked;
    for (const b of bulbs) {
      m.probe(b, pose);
      b.el.style.setProperty('--glow', Math.min(1, pose.glow).toFixed(3));
      b.el.style.setProperty(
        '--tint',
        `#${toHex(pose.tint, 0xffffff).toString(16).padStart(6, '0')}`,
      );
    }
  };
  d.frame(m, (now) => m.sync(now), paint);
});
