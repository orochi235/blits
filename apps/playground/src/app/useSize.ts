import { useCallback, useEffect, useState } from 'react';

interface Size {
  width: number;
  height: number;
}

/** The content box of the element the returned ref lands on, kept current. */
export function useSize(): [Size | null, (el: HTMLElement | null) => void] {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [measured, setMeasured] = useState<{ el: HTMLElement; size: Size } | null>(null);
  useEffect(() => {
    if (el === null) return;
    let observing = true;
    const ro = new ResizeObserver(([entry]) => {
      if (!observing || entry === undefined) return;
      const { width, height } = entry.contentRect;
      setMeasured((was) =>
        was?.el === el && was.size.width === width && was.size.height === height
          ? was
          : { el, size: { width, height } },
      );
    });
    ro.observe(el);
    return () => {
      observing = false;
      ro.disconnect();
    };
  }, [el]);
  const ref = useCallback((target: HTMLElement | null) => {
    setEl(target);
    setMeasured(null);
  }, []);
  return [measured?.el === el ? measured.size : null, ref];
}
