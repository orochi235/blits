import { type Handle, keys, kit, max, mix, spring, sum } from '@msb235/blits';
import { type Rng, rng } from '@stress/rng';
import type { Finding, Make, Scenario } from '@stress/scenario';
import { createHistory as tape } from '@weasel-js/history';
import { poisson } from './poisson';
import { draw } from './view';

interface Pose {
  y: number;
  alpha: number;
  /** 1 wherever an entrance reaches; a stranger rests at 0, so a leaked entrance shows here. */
  shown: number;
}
interface Item {
  id: number;
  score: number;
  /** Index in `list`, or -1 while filtered out. */
  row: number;
  /** Index in `entered`, or -1 until its entrance has finished. */
  at: number;
  gone: boolean;
  /** Whether this departing item was visible when it left the feed. */
  visibleExit?: boolean;
  entrance?: Handle<Item>;
  /** The `done` hooked when the item departed, and whether that promise has resolved. */
  done?: Promise<void>;
  settled?: boolean;
  /** Whether any `done` its departure showed has resolved. */
  resolved?: boolean;
  /** The frame it was dropped at. */
  droppedAt?: number;
}

const ITEM = kit<Pose>({ y: sum(), alpha: sum(), shown: max() });
const FRAME_MS = 1000 / 60;
const PER_SIZE = 100;
/** Up to 100,000 simulated arrivals or departures per second. */
export const MAX_FEED_SIZE = 1000;
const TARGET = 400;
const ROW_PX = 20;
const EVENT_FRAMES = 180;
const ENTER_MS = 300;
const FADE_MS = 200;
const GRACE_FRAMES = 60;
const HISTORY_MS = 10_000;
/** Steady state is an entrance per item plus the spring that moves them all (measured). */
const STEADY_EXTRA = 1;
const SLACK = 2;

/** Room for a count that varies about `mean` as arrivals at random do. */
const room = (mean: number) => Math.ceil(mean + 3 * Math.sqrt(mean) + 4);

const entrance = keys<Item, Pose>(
  ENTER_MS,
  [
    { at: 0, delta: { y: -ROW_PX, alpha: 0, shown: 1 } },
    { at: 1, delta: { y: 0, alpha: 1, shown: 1 } },
  ],
  {},
);

export const feed: Make = ({ seed, size, lanes, debug }) => {
  if (!Number.isFinite(size) || size <= 0 || size > MAX_FEED_SIZE)
    throw new RangeError(`feed size must be positive and at most ${MAX_FEED_SIZE}`);
  const rand: Rng = rng(seed);
  const perFrame = (size * PER_SIZE * FRAME_MS) / 1000;
  const target = Math.max(1, Math.round(TARGET * Math.min(1, size)));
  /**
   * The most items on the feed at once, which is also the height it is laid out at. An item leaves
   * only once it has entered, so at high churn the feed holds an entrance's worth of arrivals, and
   * the frame's own, however far past the target that is.
   */
  const maxLive = room(Math.max(target, perFrame * (ENTER_MS / FRAME_MS + 1)));
  /** The most still fading out. They reuse rows of the list, so they need room only in the columns. */
  const maxLeaving = room((perFrame * FADE_MS) / FRAME_MS);
  const rows = maxLive + maxLeaving;
  const m = mix<Item, Pose>(ITEM, {
    name: 'feed',
    lanes,
    ...(debug ? { history: { ms: HISTORY_MS, tape } } : {}),
  });
  m.sync(0);
  const move = spring<Item, Pose>('y', {
    from: (it) => it.row * ROW_PX,
    to: (it) => it.row * ROW_PX,
  });
  m.cue({ patch: move, target: (it) => !it.gone || it.visibleExit === true });

  /** The items on the feed that have finished entering, which departures are drawn from. */
  const entered: Item[] = [];
  /** Those still entering, a ring in the order they arrived, which is the order they finish in. */
  const entering: Item[] = new Array(maxLive);
  let first = 0;
  let enteringCount = 0;
  const live = () => entered.length + enteringCount;
  let list: Item[] = [];
  const leaving: Item[] = [];
  const pulled: Item[] = [];
  const dropped: Item[] = [];
  const y = new Float64Array(rows);
  const alpha = new Float64Array(rows);
  const share = new Float64Array(rows);
  let nextId = 0;
  /** Arrivals not on the feed yet, because it was full when they came. */
  let waiting = 0;
  let events = 0;
  let frame = -1;
  let lastDrop = -1;
  let filled = false;
  let maxVoices = 0;
  let overBudget: Finding | undefined;
  let resolved = 0;
  let departures = 0;
  let doubled = 0;
  let maxOver = Number.NEGATIVE_INFINITY;
  let twice: Finding | undefined;
  /** Each `done` still unresolved when its item was dropped: the one first hooked, and any that replaced it. */
  const awaiting = new Map<Promise<void>, Item>();
  let late: Finding | undefined;
  let early: Finding | undefined;
  let leaked: Finding | undefined;
  let lateCount = 0;
  let retargets = 0;

  const retarget = (it: Item, row: number) => {
    it.row = row;
    move.to(it, row * ROW_PX);
    retargets++;
  };

  function arrive(): void {
    const it: Item = {
      id: nextId++,
      score: rand.next(),
      row: list.length,
      at: -1,
      gone: false,
    };
    entering[(first + enteringCount++) % maxLive] = it;
    list.push(it);
    it.entrance = m.cue({
      patch: entrance,
      subjects: [it],
      freeze: 'after',
      fade: { out: FADE_MS },
    });
  }

  /** Moves the items whose entrance the last sync finished over to `entered`. */
  function promote(): void {
    while (enteringCount > 0) {
      const it = entering[first] as Item;
      if (it.entrance?.state !== 'frozen') return;
      first = (first + 1) % maxLive;
      enteringCount--;
      it.at = entered.length;
      entered.push(it);
    }
  }

  function depart(): void {
    const i = rand.int(entered.length);
    const it = entered[i] as Item;
    const last = entered.pop() as Item;
    if (last !== it) {
      entered[i] = last;
      last.at = i;
    }
    if (it.row >= 0) {
      it.visibleExit = true;
      const tail = list.pop() as Item;
      if (tail !== it) {
        list[it.row] = tail;
        retarget(tail, it.row);
      }
    }
    const h = it.entrance as Handle<Item>;
    departures++;
    it.done = h.done;
    hook(it, it.done);
    h.fade({ over: FADE_MS });
    it.gone = true;
    leaving.push(it);
  }

  /** Judges one `done` of a departure when it resolves: the first one completes it, and any other is a duplicate. */
  function hook(it: Item, p: Promise<void>): void {
    void p.then(() => {
      if (it.entrance?.state !== 'done')
        early ??= {
          kind: 'fail',
          at: frame,
          what: `item ${it.id} resolved its done before leaving`,
        };
      awaiting.delete(p);
      if (p === it.done) it.settled = true;
      if (!it.resolved) {
        it.resolved = true;
        resolved++;
        return;
      }
      doubled++;
      twice ??= { kind: 'fail', at: frame, what: `item ${it.id} resolved its done twice` };
    });
  }

  function reshuffle(): void {
    events++;
    const filter = events % 2 === 0;
    const all = entered.slice();
    for (let k = 0; k < enteringCount; k++) all.push(entering[(first + k) % maxLive] as Item);
    for (const it of all) {
      it.score += rand.next() - 0.5;
      it.row = -1;
    }
    list = filter ? all.filter(() => rand.next() >= 1 / 3) : all;
    list.sort((a, b) => b.score - a.score || a.id - b.id);
    for (let row = 0; row < list.length; row++) retarget(list[row] as Item, row);
  }

  function release(): void {
    for (let i = leaving.length - 1; i >= 0; i--) {
      const it = leaving[i] as Item;
      const h = it.entrance as Handle<Item>;
      if (h.state !== 'done') continue;
      const { done } = h;
      it.droppedAt = frame;
      if (!it.settled) awaiting.set(it.done as Promise<void>, it);
      if (done !== it.done) {
        awaiting.set(done, it);
        hook(it, done);
      }
      it.visibleExit = false;
      m.drop(it);
      lastDrop = frame;
      leaving[i] = leaving[leaving.length - 1] as Item;
      leaving.pop();
      dropped.push(it);
    }
  }

  function advance(f: number, churn: boolean): void {
    frame = f;
    if (churn) {
      const population = live();
      waiting += poisson(rand, perFrame);
      for (; waiting > 0 && live() < maxLive; waiting--) arrive();
      if (live() >= target) filled = true;
      if (filled) {
        const due = Math.max(0, perFrame + (population - target) * 0.05);
        // Only an item that has appeared can leave. One with no room to fade leaves on a later frame, as the population over target raises `due`.
        const out = Math.min(poisson(rand, due), entered.length, maxLeaving - leaving.length);
        for (let k = 0; k < out; k++) depart();
      }
      if (f > 0 && f % EVENT_FRAMES === 0) reshuffle();
    }
    m.sync(f * FRAME_MS);
    promote();
    release();
    const voices = m.voices().length;
    if (voices > maxVoices) maxVoices = voices;
    const items = live() + leaving.length;
    if (voices - items > maxOver) maxOver = voices - items;
    const budget = items + STEADY_EXTRA + SLACK;
    if (voices > budget && !overBudget) {
      overBudget = {
        kind: 'fail',
        at: f,
        what: `${voices} voices for ${items} items, over the budget of ${budget}`,
      };
    }
    for (const [done, it] of awaiting) {
      const at = it.droppedAt as number;
      if (f - at <= GRACE_FRAMES) continue;
      lateCount++;
      awaiting.delete(done);
      late ??= {
        kind: 'fail',
        at: f,
        what: `item ${it.id} was dropped at frame ${at}, done, and its done has not resolved ${f - at} frames on`,
      };
    }
  }

  function verify(): void {
    if (leaked || dropped.length === 0) {
      dropped.length = 0;
      return;
    }
    const rest = { y: 0, alpha: 0, shown: 0 };
    const ghost: Item = { id: -1, score: 0, row: 0, at: 0, gone: true };
    m.probe(ghost, rest);
    m.drop(ghost);
    const pose = { y: 0, alpha: 0, shown: 0 };
    const text = (p: Pose) => `y ${p.y}, alpha ${p.alpha}, shown ${p.shown}`;
    for (const it of dropped) {
      m.probe(it, pose);
      m.drop(it);
      if (
        !Object.is(pose.y, rest.y) ||
        !Object.is(pose.alpha, rest.alpha) ||
        !Object.is(pose.shown, rest.shown)
      ) {
        leaked = {
          kind: 'fail',
          at: frame,
          what: `dropped item ${it.id} probes ${text(pose)}; a stranger probes ${text(rest)}`,
        };
        break;
      }
    }
    dropped.length = 0;
  }

  async function check(): Promise<Finding[]> {
    const began = frame;
    while (frame - Math.max(began, lastDrop) <= GRACE_FRAMES) {
      advance(frame + 1, false);
      verify();
      await null;
    }
    const found: Finding[] = overBudget ? [overBudget] : [];
    const counted = (first: Finding, n: number, how: string): Finding =>
      n > 1 ? { ...first, what: `${first.what}; ${n - 1} more ${how}` } : first;
    if (late) found.push(counted(late, lateCount, 'as late'));
    if (leaving.length > 0) {
      found.push({
        kind: 'fail',
        at: frame,
        what: `${leaving.length} departed items still not done ${GRACE_FRAMES} frames after the last departure`,
      });
    }
    if (twice) found.push(counted(twice, doubled, 'as well'));
    verify();
    if (early) found.push(early);
    if (leaked) found.push(leaked);
    return found;
  }

  function pullVisible(): void {
    pulled.length = 0;
    for (const it of list) pulled.push(it);
    for (const it of leaving) if (it.visibleExit) pulled.push(it);
    m.pull(pulled, { y, alpha });
  }

  const scenario: Scenario = {
    name: 'feed',
    frameMs: FRAME_MS,
    width: rows * 2,
    step: (f) => advance(f, true),
    read: (out) => {
      pullVisible();
      y.fill(Number.NaN, pulled.length);
      alpha.fill(Number.NaN, pulled.length);
      out.set(y, 0);
      out.set(alpha, rows);
    },
    stats: () => ({
      voices: m.voices().length,
      items: list.length,
      waiting,
      pending: leaving.length,
      resolved,
      departures,
      maxVoices,
      maxOver,
      retargets,
    }),
    verify,
    check,
    draw: (ctx, w, h) => {
      pullVisible();
      for (let i = 0; i < pulled.length; i++) share[i] = (((pulled[i] as Item).id * 37) % 97) / 97;
      draw(ctx, w, h, pulled.length, { y, alpha, share }, ROW_PX, list.length, maxLive);
    },
    close: () => m.close(),
  };
  return scenario;
};
