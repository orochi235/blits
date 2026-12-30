import { input, keys, kit, type Mix, mix, mul, patch, slew, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { frameTime, type Loop, loop } from '../loop';
import { unrecorded } from '../play';

interface CardPose {
  y: number;
  scale: number;
}

const TITLES = ['Channel', 'Patch', 'Voice', 'Mix'];

const CARD = kit<CardPose>({ y: sum(), scale: mul() });

interface Stage {
  mix: Mix<HTMLElement, CardPose> | null;
  track(el: HTMLElement): () => void;
  point(el: HTMLElement, over: boolean): void;
  act: Loop['act'];
  edit(fn: () => void): void;
  /** Calls `fn` after every paint, until the returned function is called. */
  everyFrame(fn: (locked: boolean) => void): () => void;
}

const StageContext = createContext<Stage | null>(null);

function useStage(): Stage {
  const stage = useContext(StageContext);
  if (stage === null) throw new Error('useStage needs a <StageProvider> above it');
  return stage;
}

function StageProvider({
  children,
  root,
  onFrame,
}: {
  children: ReactNode;
  root: Element;
  onFrame: () => void;
}) {
  const elements = useRef(new Set<HTMLElement>()).current;
  const hover = useRef<(el: HTMLElement, over: boolean) => void>(() => {});
  const active = useRef<Loop | null>(null);
  const frames = useRef(new Set<(locked: boolean) => void>()).current;
  const editingLocked = useRef<() => boolean>(() => true);
  const [m, setMix] = useState<Mix<HTMLElement, CardPose> | null>(null);
  useRendered();
  // The latest callback, read each frame, so a new one does not make a new mix under the cards.
  const frameFn = useRef(onFrame);
  frameFn.current = onFrame;

  useEffect(() => {
    const m = mix<HTMLElement, CardPose>(CARD, {
      name: 'cards',
      history: { ms: 10_000, tape: createHistory },
    });
    // Synced before anyone can cue on it, or a cue starts at 0 and the first frame finds its fade over.
    m.sync(frameTime());
    startBreathing(m);
    const pointed = new Set<HTMLElement>();
    let focused = document.hasFocus();
    const over = input<HTMLElement>((el) => (focused && pointed.has(el) ? 1 : 0));
    m.cue({
      patch: raised,
      name: 'hover',
      weight: slew(over, { riseMs: 150, fallMs: 300, from: 0 }),
    });
    hover.current = (el, entered) => {
      if (pointed.has(el) === entered) return;
      if (entered) pointed.add(el);
      else pointed.delete(el);
      over.touch();
    };
    const locked = unrecorded(m);
    editingLocked.current = locked;
    setMix(m);
    const blur = () => {
      focused = false;
      over.touch();
    };
    const focus = () => {
      focused = true;
      over.touch();
    };
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    const pose = { y: 0, scale: 1 };
    const paint = () => {
      for (const el of elements.keys()) {
        m.probe(el, pose);
        el.style.transform = `translateY(${pose.y}px) scale(${pose.scale})`;
      }
      const off = locked();
      for (const fn of frames) fn(off);
      frameFn.current();
    };
    const on = loop(m, root, (now) => m.sync(now), paint);
    active.current = on;
    return () => {
      active.current = null;
      editingLocked.current = () => true;
      hover.current = () => {};
      on.stop();
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      m.close();
    };
  }, [elements, frames, root]);

  const stage = useMemo<Stage>(
    () => ({
      mix: m,
      track(el) {
        elements.add(el);
        return () => {
          elements.delete(el);
          hover.current(el, false);
          el.style.removeProperty('transform');
          m?.drop(el);
        };
      },
      point: (el, over) => hover.current(el, over),
      act: (fn) => active.current?.act(fn),
      edit(fn) {
        if (!editingLocked.current()) active.current?.act(fn);
      },
      everyFrame(fn) {
        frames.add(fn);
        return () => frames.delete(fn);
      },
    }),
    [m, elements, frames],
  );
  return <StageContext.Provider value={stage}>{children}</StageContext.Provider>;
}

const lift = keys<HTMLElement, CardPose>(
  400,
  [
    { at: 0, delta: { y: 0, scale: 1 } },
    { at: 0.4, delta: { y: -12, scale: 1.06 }, ease: 'ease-out' },
    { at: 1, delta: { y: 0, scale: 1 }, ease: 'ease-in' },
  ],
  {},
);

const raised = patch<HTMLElement, CardPose>(0, () => ({ y: -6, scale: 1.03 }), {
  writes: ['y', 'scale'],
});

function Card({ title }: { title: string }) {
  const stage = useStage();
  const lifts = `lift ${title}`;
  const [lifted, setLifted] = useState(false);
  const [locked, setLocked] = useState(false);
  const card = useRef<HTMLSpanElement | null>(null);
  const track = useCallback(
    (el: HTMLSpanElement | null) => {
      if (el === null) return;
      card.current = el;
      const untrack = stage.track(el);
      return () => {
        card.current = null;
        untrack();
      };
    },
    [stage],
  );
  useRendered();
  // A seek into a lift, or back before it, updates the label at its next draw.
  useEffect(
    () =>
      stage.everyFrame((off) => {
        setLocked(off);
        const on = stage.mix?.voices(lifts).some((v) => v.state === 'live' || v.state === 'fading');
        setLifted(on ?? false);
      }),
    [stage, lifts],
  );
  return (
    <div className="react-card">
      <button
        type="button"
        className="react-card-hit"
        disabled={locked}
        onPointerEnter={() =>
          stage.act(() => {
            if (card.current !== null) stage.point(card.current, true);
          })
        }
        onPointerLeave={() =>
          stage.act(() => {
            if (card.current !== null) stage.point(card.current, false);
          })
        }
        onClick={() =>
          stage.edit(() => {
            const el = card.current;
            if (el !== null) stage.mix?.cue({ patch: lift, subjects: [el], tags: [lifts] });
          })
        }
      >
        <span className="card" ref={track}>
          {title}
        </span>
      </button>
      <span className="react-card-state">{lifted ? 'lifted' : 'resting'}</span>
    </div>
  );
}

const breathe = patch<HTMLElement, CardPose>(
  2400,
  (phase) => {
    const s = Math.sin(2 * Math.PI * phase);
    return { y: -3 * s, scale: 1 + 0.02 * s };
  },
  { writes: ['y', 'scale'] },
);

/** Whether the mix is breathing: a breathe voice in it that is not fading out. */
const breathingIn = (m: Mix<HTMLElement, CardPose>) =>
  m.voices('breathe').some((v) => v.state !== 'fading');

function startBreathing(m: Mix<HTMLElement, CardPose>) {
  if (breathingIn(m)) return;
  const fading = m.voices('breathe').find((voice) => voice.state === 'fading');
  if (fading) fading.rise({ over: 400 });
  else m.cue({ patch: breathe, loop: true, fade: { in: 400, out: 400 }, tags: ['breathe'] });
}

function BreatheSwitch() {
  const { mix, everyFrame, edit } = useStage();
  const [breathing, setBreathing] = useState(true);
  const [locked, setLocked] = useState(false);
  useRendered();
  // Read recorded starts and stops both after a seek and as the tape plays forward.
  useEffect(() => {
    if (mix === null) return;
    return everyFrame((off) => {
      setLocked(off);
      setBreathing(breathingIn(mix));
    });
  }, [mix, everyFrame]);
  return (
    <button
      type="button"
      className="switch"
      disabled={locked}
      onClick={() =>
        edit(() => {
          if (mix === null) return;
          if (breathingIn(mix)) {
            for (const v of mix.voices('breathe')) if (v.state !== 'fading') v.fade();
          } else startBreathing(mix);
        })
      }
    >
      {breathing ? 'Stop breathing' : 'Breathe'}
    </button>
  );
}

const RenderCount = createContext<{ dirty: boolean; count(): void } | null>(null);

/** Layout effects mark the commit, and its first passive effect counts it. */
function useRendered() {
  const counter = useContext(RenderCount);
  const commit = {};
  const last = useRef<object | null>(null);
  useLayoutEffect(() => {
    if (counter === null || last.current === commit) return;
    last.current = commit;
    counter.dirty = true;
  });
  useEffect(() => {
    if (!counter?.dirty) return;
    counter.dirty = false;
    counter.count();
  });
}

export function Demo({
  root,
  onRender,
  onFrame,
}: {
  root: Element;
  onRender: () => void;
  onFrame: () => void;
}) {
  const counter = useMemo(() => ({ dirty: false, count: onRender }), [onRender]);
  return (
    <RenderCount.Provider value={counter}>
      <StageProvider root={root} onFrame={onFrame}>
        <div className="cards">
          {TITLES.map((title) => (
            <Card key={title} title={title} />
          ))}
        </div>
        <BreatheSwitch />
      </StageProvider>
    </RenderCount.Provider>
  );
}
