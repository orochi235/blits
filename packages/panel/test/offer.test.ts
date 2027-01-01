import { expect, it } from 'vitest';
import { offer, offered } from '../src/offer.js';

it('registers prototype callbacks with their adapter as receiver', () => {
  class Adapter {
    offset = 10;
    pick(x: number) {
      return x + this.offset;
    }
    outline() {
      return { left: this.offset } as DOMRect;
    }
    screen(x: number, y: number): [number, number] {
      return [x + this.offset, y];
    }
  }
  offer(new Adapter());
  try {
    const { pick, outline, screen } = offered();
    expect(pick?.(2, 3)).toBe(12);
    expect(outline?.(null)?.left).toBe(10);
    expect(screen?.(2, 3)).toEqual([12, 3]);
  } finally {
    offer({});
  }
});
