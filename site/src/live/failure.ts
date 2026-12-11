/** Replaces partial startup content with an announced error that the live controls can detect. */
export function failDemo(
  root: HTMLElement,
  error: unknown,
  phase: 'startup' | 'running' = 'startup',
): () => void {
  root.dataset.failed = '';
  const note = document.createElement('p');
  note.className = 'live-failed';
  note.setAttribute('role', 'alert');
  note.textContent = `This demo ${phase === 'startup' ? 'could not start' : 'stopped unexpectedly'}: ${error instanceof Error ? error.message : String(error)}`;
  root.append(note);
  return () => {
    delete root.dataset.failed;
    note.remove();
  };
}
