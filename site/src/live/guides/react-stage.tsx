import { keys, kit, type Mix, mix, mul, patch, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { frameTime, isHeld, loop } from '../loop';
import { redraws } from './redraw';

interface CardPose {
  y: number;
  scale: number;
}

const TITLES = ['Channel', 'Patch', 'Voice', 'Mix'];

const CARD = kit<CardPose>({ y: sum(), scale: mul() });

interface Stage {
  mix: Mix<HTMLElement, CardPose> | null;
  track(el: HTMLElement | null): (() => void) | undefined;
  /** Requests a frame for a control change while the demo is paused. */
  redraw(): void;
  /** Calls `fn` after every frame, until the returned function is called. */
  everyFrame(fn: () => void): () => void;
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
  const frames = useRef(new Set<() => void>()).current;
  const requestDraw = useRef<(() => void) | null>(null);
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
    setMix(m);
    const pose = { y: 0, scale: 1 };
    const draw = () => {
      for (const el of elements) {
        m.probe(el, pose);
        el.style.transform = `translateY(${pose.y}px) scale(${pose.scale})`;
      }
      for (const fn of frames) fn();
      frameFn.current();
    };
    const redraw = redraws(m, draw);
    requestDraw.current = redraw.request;
    const settle = {
      get now() {
        return m.now;
      },
      get rate() {
        return m.rate;
      },
      get reduced() {
        return 'reduced' in m && m.reduced === true;
      },
      time(timestamp: number) {
        return m.time(timestamp);
      },
      voices() {
        const hovers = new Set(TITLES.flatMap((title) => m.voices(`hover ${title}`)));
        return m.voices().filter((voice) => !hovers.has(voice));
      },
    };
    const stop = loop(
      m,
      root,
      (now) => {
        m.sync(now);
        redraw.draw(now);
      },
      { settle: [settle] },
    );
    return () => {
      stop();
      redraw.stop();
      requestDraw.current = null;
      m.close();
    };
  }, [elements, frames, root]);

  const stage = useMemo<Stage>(
    () => ({
      mix: m,
      track(el) {
        if (el === null) return undefined;
        elements.add(el);
        return () => {
          elements.delete(el);
          el.style.removeProperty('transform');
          m?.drop(el);
        };
      },
      redraw() {
        if (isHeld(root)) requestDraw.current?.();
      },
      everyFrame(fn) {
        frames.add(fn);
        return () => frames.delete(fn);
      },
    }),
    [m, elements, frames, root],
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
  const hovers = `hover ${title}`;
  const [lifted, setLifted] = useState(false);
  const button = useRef<HTMLButtonElement | null>(null);
  const track = useCallback(
    (el: HTMLButtonElement | null) => {
      button.current = el;
      const untrack = stage.track(el);
      return () => {
        button.current = null;
        untrack?.();
      };
    },
    [stage.track],
  );
  useRendered();
  // Read from every lift on this card in the mix each frame, so a seek into any of them, or one
  // that takes a lift back, shows; React renders only when the answer changes.
  useEffect(
    () =>
      stage.everyFrame(() => {
        const m = stage.mix;
        const on = m?.voices(lifts).some((v) => v.state === 'live' || v.state === 'fading');
        setLifted(on ?? false);
        const tape = m?.tape;
        if (tape !== undefined && tape.depthAt(Infinity) > tape.undoDepth()) return;
        if (!button.current?.matches(':hover')) {
          for (const voice of m?.voices(hovers) ?? []) if (voice.state !== 'fading') voice.fade();
        }
      }),
    [stage, lifts, hovers],
  );
  return (
    <div className="react-card">
      <button
        type="button"
        className="card"
        ref={track}
        onPointerEnter={(e) => {
          const m = stage.mix;
          if (m === null) return;
          const raises = m.voices(hovers);
          // Back during the fade out, it turns that fade around rather than adding a second raise.
          const fading = raises.find((v) => v.state === 'fading');
          if (fading !== undefined) fading.rise({ over: 150 });
          else if (raises.length === 0)
            m.cue({
              patch: raised,
              subjects: [e.currentTarget],
              fade: { in: 150, out: 300 },
              tags: [hovers],
            });
          stage.redraw();
        }}
        onPointerLeave={() => {
          for (const v of stage.mix?.voices(hovers) ?? []) if (v.state !== 'fading') v.fade();
          stage.redraw();
        }}
        onClick={(e) => {
          stage.mix?.cue({ patch: lift, subjects: [e.currentTarget], tags: [lifts] });
          stage.redraw();
        }}
      >
        {title}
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

function Breathe() {
  const { mix, redraw } = useStage();
  useRendered();
  const mounted = useRef(false);
  useEffect(() => {
    if (mix === null) return;
    mounted.current = true;
    // A seek back may have put a breathe voice back already; that one plays on.
    if (!breathingIn(mix)) {
      const fading = mix.voices('breathe').find((voice) => voice.state === 'fading');
      if (fading) fading.rise({ over: 400 });
      else mix.cue({ patch: breathe, loop: true, fade: { in: 400, out: 400 }, tags: ['breathe'] });
      redraw();
    }
    return () => {
      mounted.current = false;
      // StrictMode's rehearsal unmount runs the effect again before this; a fade there would
      // cut off the tape ahead of a seek back that mounted this component.
      queueMicrotask(() => {
        if (mounted.current) return;
        for (const v of mix.voices('breathe')) if (v.state !== 'fading') v.fade();
        redraw();
      });
    };
  }, [mix, redraw]);
  return null;
}

function BreatheSwitch() {
  const { mix } = useStage();
  const [breathing, setBreathing] = useState(true);
  useRendered();
  // The mix says whether it breathes, so a seek across Stop breathing sets the switch to match.
  useEffect(() => mix?.onSeek(() => setBreathing(breathingIn(mix))), [mix]);
  return (
    <>
      {breathing && <Breathe />}
      <button type="button" className="switch" onClick={() => setBreathing((b) => !b)}>
        {breathing ? 'Stop breathing' : 'Breathe'}
      </button>
    </>
  );
}

const RenderCount = createContext<() => void>(() => {});

/** Counts each commit of the calling component, once even where StrictMode runs effects twice. */
function useRendered() {
  const counted = useContext(RenderCount);
  const commit = {};
  const last = useRef<object | null>(null);
  useEffect(() => {
    if (last.current === commit) return;
    last.current = commit;
    counted();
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
  return (
    <RenderCount.Provider value={onRender}>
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
