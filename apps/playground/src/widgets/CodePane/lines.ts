/** `text` with the line breaks a textarea makes of it: each CR and CRLF an LF. */
export const asShown = (text: string): string => text.replace(/\r\n?/g, '\n');

/** How many lines a textarea shows `text` on. */
export const lineCount = (text: string): number => asShown(text).split('\n').length;
