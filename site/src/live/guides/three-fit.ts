import type { PerspectiveCamera, WebGLRenderer } from 'three';

/**
 * Sizes `renderer` and `camera` to a CSS width and pixel ratio, `height` tall, the first time and
 * whenever either changes, and leaves them alone otherwise.
 */
export function createFit(
  renderer: Pick<WebGLRenderer, 'setPixelRatio' | 'setSize'>,
  camera: Pick<PerspectiveCamera, 'aspect' | 'fov' | 'updateProjectionMatrix'>,
  height: number,
): (width: number, ratio: number) => void {
  let fitted = '';
  return (width, ratio) => {
    if (!(width > 0)) return;
    const key = `${width} ${ratio}`;
    if (key === fitted) return;
    fitted = key;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Wide enough for the whole row however narrow the column.
    const half = Math.atan(5 / 5.4 / camera.aspect);
    camera.fov = Math.max(34, (2 * half * 180) / Math.PI);
    camera.updateProjectionMatrix();
  };
}

/** A resolution query stops matching when the density changes, even at the same CSS size. */
export function watchPixelRatio(request: () => void): () => void {
  const currentQuery = () => window.matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
  let query = currentQuery();
  const change = () => {
    query.removeEventListener('change', change);
    query = currentQuery();
    query.addEventListener('change', change);
    request();
  };
  query.addEventListener('change', change);
  return () => query.removeEventListener('change', change);
}
