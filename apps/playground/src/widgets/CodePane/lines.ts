import { asShown } from '../textarea';

/** How many lines a textarea shows `text` on. */
export const lineCount = (text: string): number => asShown(text).split('\n').length;
