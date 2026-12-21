import { NUMBER_RULES, UNBOUNDED } from '@pg/blits/kit';
import type { Meta, StoryObj } from '@weasel-js/forge';
import { FoldStamp, type FoldStampProps } from './FoldStamp';
import css from './FoldStamp.stories.module.css';

const meta: Meta<typeof FoldStamp> = { title: 'playground/FoldStamp', component: FoldStamp };
export default meta;

function Rows({ rows }: { rows: [string, Omit<FoldStampProps, 'rule'>][] }) {
  return (
    <div className={css.sheet}>
      {rows.map(([name, props]) => (
        <section key={name}>
          <h2>{name}</h2>
          <div className={css.row}>
            {NUMBER_RULES.map((rule) => (
              <figure key={rule}>
                <FoldStamp rule={rule} {...props} />
                <figcaption>{rule}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export const Controls: StoryObj<FoldStampProps> = {
  args: { rule: 'sum', size: 128, weight: 1, line: 'glowing', encode: 'hue', ramp: 'cool' },
  argTypes: {
    rule: { control: 'select', options: NUMBER_RULES },
    size: { control: { type: 'range', min: 32, max: 256, step: 8 } },
    weight: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    line: { control: 'inline-radio', options: ['fine', 'bold', 'glowing'] },
    encode: { control: 'inline-radio', options: ['none', 'hue', 'opacity', 'both'] },
    ramp: { control: 'inline-radio', options: ['cool', 'warm'] },
  },
  render: (args) => <FoldStamp {...args} />,
};

export const Looks: StoryObj<typeof FoldStamp> = {
  render: () => (
    <Rows
      rows={[
        ['default: glowing, hue', {}],
        ['bold', { line: 'bold', encode: 'none' }],
        ['bold, hue', { line: 'bold', encode: 'hue' }],
        ['bold, opacity', { line: 'bold', encode: 'opacity' }],
        ['glowing, both', { line: 'glowing', encode: 'both' }],
        ['glowing, warm hue', { line: 'glowing', encode: 'hue', ramp: 'warm' }],
        ['fine', { line: 'fine' }],
      ]}
    />
  ),
};

export const Weights: StoryObj<typeof FoldStamp> = {
  render: () => (
    <Rows
      rows={[1, 0.6, 0.3, 0].map((weight) => [
        `bold, hue, weight ${weight}`,
        { line: 'bold', encode: 'hue', weight },
      ])}
    />
  ),
};

export const Bounded: StoryObj<typeof FoldStamp> = {
  render: () => (
    <div className={css.row}>
      {NUMBER_RULES.filter((rule) => !UNBOUNDED.includes(rule)).map((rule) => (
        <figure key={rule}>
          <FoldStamp rule={rule} bounds={[0, 1]} />
          <figcaption>{rule} [0, 1]</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const Small: StoryObj<typeof FoldStamp> = {
  render: () => <Rows rows={[['48 px, bold, hue', { line: 'bold', encode: 'hue', size: 48 }]]} />,
};
