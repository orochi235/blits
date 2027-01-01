import { Overlay } from './overlay.js';

/** The box drawn over a subject on the page while it is hovered or picked from. */
export class Outline {
  private readonly overlay = new Overlay('outline', 1, {
    boxShadow: 'inset 0 0 0 2px #e0457b',
    borderRadius: '2px',
    boxSizing: 'border-box',
  });
  private revision = 0;

  show(rect: DOMRect | undefined): void {
    const revision = ++this.revision;
    if (rect === undefined) {
      this.overlay.close();
      return;
    }
    const el = this.overlay.open();
    if (el === null || revision !== this.revision) return;
    Object.assign(el.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${Math.abs(rect.width)}px`,
      height: `${Math.abs(rect.height)}px`,
    });
  }
}
