/** A focused number field with a stepper button, as weasel draws one. */
export function spinner() {
  const frame = document.createElement('div');
  frame.setAttribute('data-stepper-side', 'start');
  const field = document.createElement('input');
  field.setAttribute('role', 'spinbutton');
  const up = document.createElement('button');
  frame.append(field, up);
  document.body.append(frame);
  field.focus();
  return { field, up };
}

export const key = (type: 'keydown' | 'keyup', name: string, on: Element, repeat = false) =>
  on.dispatchEvent(new KeyboardEvent(type, { key: name, repeat, bubbles: true }));

export const pointer = (
  type: 'pointerdown' | 'pointerup' | 'pointercancel',
  on: Element,
  pointerId = 1,
) =>
  on.dispatchEvent(
    new PointerEvent(type, { pointerId, isPrimary: pointerId === 1, bubbles: true }),
  );

export const wheel = (on: Element) =>
  on.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true }));
