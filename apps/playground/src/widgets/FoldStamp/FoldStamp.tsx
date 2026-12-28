import { UNBOUNDED } from '@pg/blits/kit';
import { useMemo } from 'react';
import css from './FoldStamp.module.css';
import { type StampOptions, stampUrl } from './stamp';

export type { StampEncoding, StampLine, StampRamp } from './stamp';
export type FoldStampProps = StampOptions;

export function FoldStamp(props: FoldStampProps) {
  const { rule, bounds, size = 128, weight = 1, line, encode, ramp } = props;
  const src = useMemo(
    () =>
      stampUrl({
        rule,
        ...(bounds ? { bounds } : {}),
        size,
        weight,
        ...(line ? { line } : {}),
        ...(encode ? { encode } : {}),
        ...(ramp ? { ramp } : {}),
      }),
    [rule, bounds, size, weight, line, encode, ramp],
  );
  const held = bounds && !UNBOUNDED.includes(rule) ? ` [${bounds.join(', ')}]` : '';
  return (
    <img
      className={css.stamp}
      src={src}
      width={size}
      height={size}
      alt={`${rule}${held} at weight ${weight}`}
    />
  );
}
