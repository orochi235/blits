/** `text` with the line breaks a textarea makes of it: each CR and CRLF an LF. */
export const asShown = (text: string): string => text.replace(/\r\n?/g, '\n');

/** Whether an input method took this key press. Safari ends composing before the press that confirmed
 *  it, which then says so only by its deprecated `keyCode`. */
export const tookByIme = (e: KeyboardEvent): boolean => e.isComposing || e.keyCode === 229;
