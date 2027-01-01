export interface ClientPoint {
  readonly x: number;
  readonly y: number;
}

type Frame = HTMLIFrameElement | HTMLFrameElement;
type Root = Document | ShadowRoot;

// Constructors belong to the document the node came from.
export const isElement = (node: unknown): node is Element => (node as Node | null)?.nodeType === 1;
export const isDocument = (node: unknown): node is Document =>
  (node as Node | null)?.nodeType === 9;
export const isShadow = (node: unknown): node is ShadowRoot =>
  (node as Node | null)?.nodeType === 11 && 'host' in (node as Node);
export const isFrame = (node: unknown): node is Frame =>
  isElement(node) &&
  node.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
  (node.localName === 'iframe' || node.localName === 'frame');

const frames = new WeakMap<Document, Frame>();

/** The accessible document displayed in a frame, if any. */
export function frameDocument(frame: Frame): Document | null {
  const doc = frame.contentDocument;
  if (doc !== null) frames.set(doc, frame);
  return doc;
}

export function frameOf(doc: Document): Frame | undefined {
  const native = doc.defaultView?.frameElement;
  const frame = isFrame(native) ? native : frames.get(doc);
  return frame?.isConnected && frame.contentDocument === doc ? frame : undefined;
}

/** The frame's content origin and the two directions of its viewport coordinates. */
function viewport(frame: Frame) {
  const width = frame.clientWidth;
  const height = frame.clientHeight;
  const quads = (
    frame as Frame & {
      getBoxQuads?: (options: { box: 'content' }) => DOMQuad[];
    }
  ).getBoxQuads;
  const quad = width > 0 && height > 0 ? quads?.call(frame, { box: 'content' })[0] : undefined;
  if (quad !== undefined) {
    const { p1, p2, p4 } = quad;
    return {
      x: p1.x,
      y: p1.y,
      xx: (p2.x - p1.x) / width,
      xy: (p2.y - p1.y) / width,
      yx: (p4.x - p1.x) / height,
      yy: (p4.y - p1.y) / height,
    };
  }
  const box = frame.getBoundingClientRect();
  const xx = frame.offsetWidth > 0 ? box.width / frame.offsetWidth : 1;
  const yy = frame.offsetHeight > 0 ? box.height / frame.offsetHeight : 1;
  return {
    x: box.left + frame.clientLeft * xx,
    y: box.top + frame.clientTop * yy,
    xx,
    xy: 0,
    yx: 0,
    yy,
  };
}

export function insideFrame(frame: Frame, p: ClientPoint): ClientPoint | null {
  const { x, y, xx, xy, yx, yy } = viewport(frame);
  const dx = p.x - x;
  const dy = p.y - y;
  const det = xx * yy - xy * yx;
  if (det === 0) return null;
  return { x: (yy * dx - yx * dy) / det, y: (xx * dy - xy * dx) / det };
}

function pageSpace(doc: Document) {
  let x = 0;
  let y = 0;
  let xx = 1;
  let xy = 0;
  let yx = 0;
  let yy = 1;
  for (let d = doc; d !== document; ) {
    const frame = frameOf(d);
    if (frame === undefined) return null;
    const space = viewport(frame);
    const topX = space.x + space.xx * x + space.yx * y;
    const rightX = space.xx * xx + space.yx * xy;
    const downX = space.xx * yx + space.yx * yy;
    y = space.y + space.xy * x + space.yy * y;
    xy = space.xy * xx + space.yy * xy;
    yy = space.xy * yx + space.yy * yy;
    x = topX;
    xx = rightX;
    yx = downX;
    d = frame.ownerDocument;
  }
  return { x, y, xx, xy, yx, yy };
}

export function toPage(doc: Document, x: number, y: number): ClientPoint | null {
  const space = pageSpace(doc);
  if (space === null) return null;
  return { x: space.x + space.xx * x + space.yx * y, y: space.y + space.xy * x + space.yy * y };
}

export function boxToPage(doc: Document, rect: DOMRect): DOMRect | undefined {
  const s = pageSpace(doc);
  if (s === null) return undefined;
  const x = s.x + s.xx * rect.left + s.yx * rect.top;
  const y = s.y + s.xy * rect.left + s.yy * rect.top;
  const wx = s.xx * rect.width;
  const wy = s.xy * rect.width;
  const hx = s.yx * rect.height;
  const hy = s.yy * rect.height;
  return new DOMRect(
    x + Math.min(0, wx) + Math.min(0, hx),
    y + Math.min(0, wy) + Math.min(0, hy),
    Math.abs(wx) + Math.abs(hx),
    Math.abs(wy) + Math.abs(hy),
  );
}

/** Watches frame insertion, removal and navigation while page picking has document listeners. */
export function watchPickingDocuments(listen: (doc: Document) => () => void): () => void {
  const roots = new Map<Root, () => void>();
  let watching = true;
  const present = (doc: Document) => {
    for (let d = doc; d !== document; ) {
      const frame = frameOf(d);
      if (frame === undefined) return false;
      d = frame.ownerDocument;
    }
    return true;
  };
  const prune = () => {
    for (const [root, stop] of roots) {
      if (isDocument(root) ? present(root) : root.isConnected && present(root.host.ownerDocument))
        continue;
      roots.delete(root);
      stop();
    }
  };
  const visit = (el: Element) => {
    if (isFrame(el)) {
      const doc = frameDocument(el);
      if (doc !== null) observe(doc);
    }
    const root = el.shadowRoot;
    if (root !== null && !el.hasAttribute('data-blits-panel')) observe(root);
  };
  const scan = (node: Element | Root) => {
    if (isElement(node)) visit(node);
    for (const el of node.querySelectorAll('*')) visit(el);
  };
  const loaded = ({ target }: Event) => {
    if (!isFrame(target)) return;
    prune();
    visit(target);
  };
  const focused = (event: Event) => {
    for (const node of event.composedPath())
      if (isShadow(node) && node.mode === 'open' && !node.host.hasAttribute('data-blits-panel'))
        observe(node);
  };
  const observe = (root: Root) => {
    if (!watching || roots.has(root)) return;
    const unlisten = isDocument(root) ? listen(root) : undefined;
    const changes = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes) if (isElement(node) && node.isConnected) scan(node);
      if (records.some(({ removedNodes }) => removedNodes.length > 0)) prune();
    });
    changes.observe(root, { childList: true, subtree: true });
    root.addEventListener('load', loaded, true);
    root.addEventListener('focusin', focused, true);
    roots.set(root, () => {
      changes.disconnect();
      root.removeEventListener('load', loaded, true);
      root.removeEventListener('focusin', focused, true);
      unlisten?.();
    });
    scan(root);
  };
  observe(document);
  return () => {
    watching = false;
    for (const stop of roots.values()) stop();
    roots.clear();
  };
}
