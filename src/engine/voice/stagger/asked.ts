import { Ambient } from '../../../nest.js';
/** A voice's `stagger` and `target` answers kept elsewhere, which `held` takes before asking. */
export interface Asked<I> {
  /** The subject's delay; undefined where it has none kept. */
  delay(subject: I): number | undefined;
  /** Whether the voice reaches the subject; undefined where it has none kept. */
  reaches(subject: I): boolean | undefined;
}

const preview = new Ambient<ReadonlyMap<object, Asked<unknown>> | null>(null);

/** Answers supplied to copies for a diagnostic projection, without installing live hooks. */
export function previewAnswers(voice: object): Asked<unknown> | undefined {
  return preview.now?.get(voice);
}

export function withPreviewAnswers<T>(
  answers: ReadonlyMap<object, Asked<unknown>>,
  read: () => T,
): T {
  return preview.within(answers, read);
}
