import { kit, type Mix, mix, mul, sum } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export interface CardPose {
  y: number;
  scale: number;
}

export const CARD = kit<CardPose>({ y: sum(), scale: mul() });

/** What a component under the provider reaches: the mix once it is made, and a ref for its element. */
export interface Stage {
  mix: Mix<HTMLElement, CardPose> | null;
  /** A ref callback: pass it as `ref` and the loop draws the element until it unmounts. */
  track(el: HTMLElement | null): (() => void) | undefined;
}

const StageContext = createContext<Stage | null>(null);

export function useStage(): Stage {
  const stage = useContext(StageContext);
  if (stage === null) throw new Error('useStage needs a <StageProvider> above it');
  return stage;
}

export function StageProvider({ children }: { children: ReactNode }) {
  // The elements the loop draws, kept outside React state: adding one renders nothing.
  const elements = useRef(new Set<HTMLElement>()).current;
  const [m, setMix] = useState<Mix<HTMLElement, CardPose> | null>(null);

  useEffect(() => {
    const m = mix<HTMLElement, CardPose>(CARD, {
      name: 'cards',
      history: { ms: 10_000, tape: createHistory },
    });
    // Synced before a component can cue on it, so a voice cued now starts now, not at time 0.
    m.sync(performance.now());
    setMix(m);
    const pose = { y: 0, scale: 1 };
    const paint = () => {
      for (const el of elements) {
        m.probe(el, pose);
        el.style.transform = `translateY(${pose.y}px) scale(${pose.scale})`;
      }
    };
    let id = requestAnimationFrame(function frame(now) {
      m.sync(now);
      paint();
      id = requestAnimationFrame(frame);
    });
    // A seek shows at once, even while no frame runs.
    const unseek = m.onSeek(paint);
    const shown = () => document.hidden || m.rebase();
    document.addEventListener('visibilitychange', shown);
    return () => {
      cancelAnimationFrame(id);
      unseek();
      document.removeEventListener('visibilitychange', shown);
      m.close();
    };
  }, [elements]);

  const stage = useMemo<Stage>(
    () => ({
      mix: m,
      track(el) {
        if (el === null) return undefined;
        const transform = el.style.getPropertyValue('transform');
        const priority = el.style.getPropertyPriority('transform');
        elements.add(el);
        return () => {
          elements.delete(el);
          m?.drop(el);
          // Give back the inline transform the host supplied before registration.
          el.style.setProperty('transform', transform, priority);
        };
      },
    }),
    [m, elements],
  );
  return <StageContext.Provider value={stage}>{children}</StageContext.Provider>;
}
