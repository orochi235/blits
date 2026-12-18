/** The closed forms a motion patch's law picks between, by its first number. */
export const UNDER = 0;
export const CRITICAL = 1;
export const OVER = 2;
export const COAST = 3;
export const EASED = 4;
export const BOUND = 5;
/** A spring with neither stiffness nor damping: it keeps the velocity it is given. */
export const DRIFT = 6;
/**
 * A glide whose bounds turn it back, keeping the law's `k3` of its speed at each edge. Its stretch
 * carries both edges of every axis, since a bounce may carry it to the far one.
 */
export const REFLECT = 7;

/** Any of the forms: a table over them has to answer for each. */
export type Form =
  | typeof UNDER
  | typeof CRITICAL
  | typeof OVER
  | typeof COAST
  | typeof EASED
  | typeof BOUND
  | typeof DRIFT
  | typeof REFLECT;

/** A bounded glide's law `k3` where an edge stops a coast that crosses it; 0 springs it back. */
export const STOP = 1;

/** A coast's law `k2` where it lands once slow, where it stands then (`settleOn: 'speed'`). */
export const SPEED = 1;
