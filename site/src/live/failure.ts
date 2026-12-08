/** Replaces partial startup content with an announced error that the live controls can detect. */
export function failDemo(root: HTMLElement, error: unknown): () => void {
  root.dataset.failed = '';
  const note = document.createElement('p');
  note.className = 'live-failed';
  note.setAttribute('role', 'status');
  note.textContent = `This demo could not start: ${error instanceof Error ? error.message : String(error)}`;
  root.replaceChildren(note);
  return () => {
    delete root.dataset.failed;
    note.remove();
  };
}
