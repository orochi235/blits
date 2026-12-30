import { Overlay } from './overlay.js';

/** The box drawn over a subject on the page while it is hovered or picked from. */
export class Outline {
  private readonly overlay = new Overlay('outline', 1);

  show(rect: DOMRect | undefined): void {
    if (rect === undefined) {
      this.overlay.close();
      return;
    }
    if (this.overlay.el === null)
      Object.assign(this.overlay.open().style, {
        boxShadow: 'inset 0 0 0 2px #e0457b',
        borderRadius: '2px',
        boxSizing: 'border-box',
      });
    Object.assign(this.overlay.open().style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${Math.abs(rect.width)}px`,
      height: `${Math.abs(rect.height)}px`,
    });
  }
}
