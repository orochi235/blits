declare module 'bidi-js' {
  export interface EmbeddingLevels {
    /** One per UTF-16 unit, odd where it reads right to left. */
    levels: Uint8Array;
    paragraphs: { start: number; end: number; level: number }[];
  }
  export default function bidiFactory(): {
    getEmbeddingLevels(text: string, direction?: 'ltr' | 'rtl' | 'auto'): EmbeddingLevels;
    /** The index in `text` of the unit at each place on screen, left to right. */
    getReorderedIndices(text: string, levels: EmbeddingLevels): number[];
  };
}
