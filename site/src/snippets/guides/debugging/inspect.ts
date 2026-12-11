import type { Kit } from '@msb235/blits';

declare const PART: Kit<Pose>;
declare const part: Part;

// ---
import { mix, patch, watched } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';

interface Part {
  id: string;
  el: HTMLElement;
}
interface Pose {
  y: number;
}

// A name for the mix and a label for each subject, for debuggers and error messages, and the
// history a debugger seeks back through.
const m = mix<Part, Pose>(PART, {
  name: 'sign: letters',
  labelOf: (p: Part) => `letter ${p.id}`,
  history: { ms: 10_000, tape: createHistory },
});

m.sync(performance.now());
m.cue({ patch: patch<Part, Pose>(0, () => ({ y: 12 }), { writes: ['y'] }), subjects: [part] });
m.probe(part);

// Every voice still in the mix, and what each gives one subject.
for (const h of m.voices()) {
  console.log(h.id, h.state, h.weightOf(part));
}

// Every mix on the page, whichever copy of blits made it, with what it calls each of its subjects.
for (const entry of watched().entries()) {
  console.log(
    entry.id,
    entry.name,
    entry.channels,
    entry.subjects().map((s) => entry.label(s)),
  );
}
