// A score as it sits in a mark node's id: ':' and '%' escaped, and the empty score, which blits
// keeps apart from none, as a lone '%' no escaped score can be.
const scoreCode = (score: string | undefined) =>
  score === undefined
    ? ''
    : score === ''
      ? '%'
      : score.replace(/[%:]/g, (c) => (c === '%' ? '%25' : '%3A'));
const scoreOfCode = (code: string): string | undefined =>
  code === ''
    ? undefined
    : code === '%'
      ? ''
      : code.replace(/%(25|3A)/g, (_, c) => (c === '25' ? '%' : ':'));

/**
 * The node of the `k`th announcement of `name` on `score`, counting from 0 in the order the host
 * makes them.
 */
export const markId = (score: string | undefined, name: string, k = 0) =>
  `mark${k > 0 ? `@${k}` : ''}:${scoreCode(score)}:${name}`;

/** The score and name of the mark node `id` (`markId`), or undefined for another node. */
export function markOf(id: string): { score?: string; name: string } | undefined {
  const head = /^mark(@\d+)?:/.exec(id);
  if (head === null) return undefined;
  const rest = id.slice(head[0].length);
  const at = rest.indexOf(':');
  if (at < 0) return undefined;
  const score = scoreOfCode(rest.slice(0, at));
  const name = rest.slice(at + 1);
  return score === undefined ? { name } : { score, name };
}
