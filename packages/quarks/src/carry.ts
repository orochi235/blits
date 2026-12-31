// Error-free transforms: each returns a result and the rounding error it dropped, exactly.
const SPLIT = 134217729; // 2^27 + 1
const MAX_OWED = Number.MAX_SAFE_INTEGER * 1000;
const splitBits = new DataView(new ArrayBuffer(8));

function high(a: number): number {
  const t = SPLIT * a;
  if (Number.isFinite(t)) return t - (t - a);
  splitBits.setFloat64(0, a);
  splitBits.setUint32(4, splitBits.getUint32(4) & 0xf8000000);
  return splitBits.getFloat64(0);
}

function tooMany(): RangeError {
  return new RangeError('blits-quarks: rate owes more than a safe integer particle count');
}

let err = 0;

function twoSum(a: number, b: number): number {
  const s = a + b;
  const v = s - a;
  err = a - (s - v) + (b - v);
  return s;
}

function twoProduct(a: number, b: number): number {
  const p = a * b;
  const ah = high(a);
  const al = a - ah;
  const bh = high(b);
  const bl = b - bh;
  err = ah * bh - p + ah * bl + al * bh + al * bl;
  return p;
}

/**
 * Particle-milliseconds owed and not yet emitted, held as `hi + lo` in twice a double's precision,
 * so `rate × (played - previous)` summed over any run of frames floors where exact arithmetic would.
 */
export class Carry {
  private hi = 0;
  private lo = 0;

  add(rate: number, previous: number, played: number): void {
    // Keep the error in the subtraction too, so consecutive clock intervals telescope.
    const dt = twoSum(played, -previous);
    const tail = rate * err;
    const p = twoProduct(rate, dt);
    const pe = err;
    const s = twoSum(this.hi, p);
    const se = err;
    const t = twoSum(this.lo, pe);
    const low = se + t + err + tail;
    const owed = s + low;
    if (owed > MAX_OWED || (owed === MAX_OWED && low > owed - s)) throw tooMany();
    this.set(s, low);
  }

  /** Takes the whole particles owed out of the carry and returns how many. */
  take(): number {
    let n = Math.max(0, Math.floor(this.hi / 1000));
    while (n > 0 && !this.reaches(n)) n--;
    while (n < Number.MAX_SAFE_INTEGER && this.reaches(n + 1)) n++;
    if (n > 0) {
      const cost = twoProduct(n, 1000);
      const rounding = err;
      const s = twoSum(this.hi, -cost);
      this.set(s, err + this.lo - rounding);
    }
    return n;
  }

  private reaches(n: number): boolean {
    const k = twoProduct(n, 1000);
    return this.hi > k || (this.hi === k && this.lo >= err);
  }

  private set(hi: number, lo: number): void {
    this.hi = hi + lo;
    this.lo = lo - (this.hi - hi);
  }
}

/**
 * Particles owed, summed in plain doubles as a host's frame loop sums `rate * dt`, so it emits on
 * the frames that loop does, rounding included.
 */
export class Sum {
  private owed = 0;

  /** Adds one sync's step, in ms. A difference of two totals can round to a hair less than it. */
  add(rate: number, step: number): void {
    const owed = this.owed + rate * (step / 1000);
    if (owed > Number.MAX_SAFE_INTEGER) throw tooMany();
    this.owed = owed;
  }

  take(): number {
    const n = Math.floor(this.owed);
    this.owed -= n;
    return n;
  }
}
