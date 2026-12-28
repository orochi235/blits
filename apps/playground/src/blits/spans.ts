import { placesStart, SPAN_PLACES_START } from './anchor';
import { type Group, spanPatchFault, type Voice } from './composition';
import type { FieldError } from './spec';

/** Why blits would refuse `x` as a span's child, as field errors; a span places what it holds. */
export function spanRefusals(x: Voice | Group): FieldError[] {
  const out: FieldError[] = [];
  const no = (field: string, error: string) => out.push({ voice: x.id, field, error, line: null });
  if (placesStart(x.anchor)) no('anchor', SPAN_PLACES_START);
  if (x.start !== 0) no('start', 'a span places it, so it takes no start');
  if ('patch' in x) {
    const fault = spanPatchFault(x.patch);
    if (fault !== null) no('patch', fault);
    else if (x.loop === true) no('loop', 'a span cannot fit a voice that loops for good');
  }
  return out;
}
