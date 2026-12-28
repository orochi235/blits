import { UNBOUNDED } from '@pg/blits/kit';
import { useMemo } from 'react';
import css from './FoldStamp.module.css';
import { type StampOptions, stampUrl } from './stamp';

export type { StampEncoding, StampLine, StampRamp } from './stamp';
export type FoldStampProps = StampOptions;

export function FoldStamp(props: FoldStampProps) {
  const { rule, bounds, size = 128, weight = 1 } = props;
  const src = useMemo(
    () => stampUrl(props),
    [props],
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
