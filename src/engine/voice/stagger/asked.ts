/** A voice's `stagger` and `target` answers kept elsewhere, which `held` takes before asking. */
export interface Asked<I> {
  /** The subject's delay; undefined where it has none kept. */
  delay(subject: I): number | undefined;
  /** Whether the voice reaches the subject; undefined where it has none kept. */
  reaches(subject: I): boolean | undefined;
}

let preview: ReadonlyMap<object, Asked<unknown>> | null = null;

/** Answers supplied to copies for a diagnostic projection, without installing live hooks. */
export function previewAnswers(voice: object): Asked<unknown> | undefined {
  return preview?.get(voice);
}

export function withPreviewAnswers<T>(
  answers: ReadonlyMap<object, Asked<unknown>>,
  read: () => T,
): T {
  const outer = preview;
  preview = answers;
  try {
    return read();
  } finally {
    preview = outer;
  }
}
