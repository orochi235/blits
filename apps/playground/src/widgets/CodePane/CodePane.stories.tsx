import type { Meta, StoryObj } from '@weasel-js/forge';
import { useState } from 'react';
import { asShown } from '../textarea';
import { CodePane, type CodePaneProps } from './index';

const meta: Meta<typeof CodePane> = { title: 'playground/CodePane', component: CodePane };
export default meta;

const AT = '(phase, s, set) => ({\n  turn: Math.sin(phase * Math.PI * 2) * 30,\n  glow: phase,\n})';
/** Holds what was committed, starting over whenever `value` changes. The error was found in `value`,
 *  so its line goes while the committed text reads as anything else. */
function Held({ value, errorLine, ...rest }: Omit<CodePaneProps, 'onCommit'>) {
  const [v, setV] = useState(value);
  const line = asShown(v) === asShown(value) ? errorLine : null;
  return <CodePane {...rest} value={v} errorLine={line} onCommit={setV} />;
}
function Harness({ error, line }: { error?: string; line?: number }) {
  return (
    <div style={{ width: 420 }}>
      <Held label="at" value={AT} error={error ?? null} errorLine={line ?? null} />
    </div>
  );
}

interface ControlsArgs {
  value: string;
  label: string;
  error: string;
  errorLine: number;
  rows: number;
  width: number;
}

export const Controls: StoryObj<ControlsArgs> = {
  args: { value: AT, label: 'at', error: '', errorLine: 0, rows: 6, width: 420 },
  argTypes: {
    value: { control: 'textarea' },
    label: { control: 'text' },
    error: { control: 'text', description: 'Empty: no error' },
    errorLine: {
      control: { type: 'range', min: 0, max: 10, step: 1 },
      description: '0: the message shows without a gutter mark; past the last line: marks the last',
    },
    rows: { control: { type: 'range', min: 1, max: 20, step: 1 } },
    width: { control: { type: 'range', min: 200, max: 800, step: 10 } },
  },
  render: ({ value, error, errorLine, width, ...rest }) => (
    <div style={{ width }}>
      <Held
        key={value}
        value={value}
        error={error || null}
        errorLine={errorLine || null}
        {...rest}
      />
    </div>
  ),
};

export const Clean: StoryObj<typeof CodePane> = { render: () => <Harness /> };
export const ErrorOnLine2: StoryObj<typeof CodePane> = {
  render: () => <Harness error="s.nope is undefined" line={2} />,
};
export const ErrorNoLine: StoryObj<typeof CodePane> = {
  render: () => <Harness error="Unexpected token '}'" />,
};
