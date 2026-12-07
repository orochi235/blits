export type { LastOptions, NumberOptions, NumberTuple, Vec } from './engine/fold/channels.js';
export { kit, last, max, mul, sum, vec } from './engine/fold/channels.js';
export type { RoleFold } from './engine/fold/rolefold.js';
export { role } from './engine/fold/rolefold.js';
export { fold } from './engine/fold/stack.js';
export type { VecOf } from './engine/fold/vec.js';
export { HistoryMiss } from './engine/history/paging.js';
export type { LagOptions, SlewOptions } from './engine/mix/follow.js';
export { gate, lag, slew, slewStep } from './engine/mix/follow.js';
export { mix, mixer } from './engine/mix/mixer.js';
export type { Input, Level, ScaleOptions } from './engine/mix/signals.js';
export { input, level, peak, scale, share } from './engine/mix/signals.js';
export { watched } from './engine/mix/watch.js';
export { passAt, passesOf, phaseAt } from './engine/time/clock.js';
export type {
  Claim,
  Fit,
  FitPlan,
  Layout,
  Order,
  OverrunOptions,
  SpanClaim,
  Strength,
} from './engine/time/fit.js';
export {
  conclude,
  condense,
  lax,
  layout,
  overrun,
  pipe,
  plain,
  shed,
} from './engine/time/fit.js';
export type { Ticked, Ticker, TickerOptions } from './engine/time/ticker.js';
export { ticker } from './engine/time/ticker.js';
export { transport } from './engine/time/transport.js';
export type { Binding } from './engine/voice/bind.js';
export { bind } from './engine/voice/bind.js';
export type {
  Anchor,
  AnnounceOptions,
  ArcHandle,
  ArcPart,
  ArcSpec,
  ArcVoice,
  Ball,
  Band,
  Bend,
  BlendMember,
  BookedHit,
  Booker,
  BookOptions,
  Channel,
  Circle,
  Columns,
  Described,
  Doubt,
  Easing,
  Engine,
  FadeOptions,
  FadeSpec,
  Finder,
  FitResult,
  GlideSpec,
  Handle,
  HistoryOptions,
  HistoryStore,
  Hit,
  Hold,
  Keyframe,
  Kit,
  LinearPoint,
  Mark,
  Marked,
  MarkName,
  Mix,
  MixOptions,
  MotionSpec,
  NumberChannel,
  OffLane,
  Outline,
  OutlineChannel,
  OutlineLane,
  OutlineVoice,
  OwnerSpec,
  Paged,
  PagedStream,
  Patch,
  Placement,
  PlotOptions,
  Probed,
  Projection,
  Pulled,
  Query,
  Registry,
  RegistryChange,
  Remap,
  RiseOptions,
  Run,
  SeekOptions,
  Sent,
  Setting,
  Signal,
  Sought,
  SpanHandle,
  SpanHints,
  SpanSpec,
  SpringSpec,
  SubjectFade,
  Taken,
  Tape,
  TapeBranch,
  TapeMaker,
  TapeOp,
  TapeOptions,
  Trace,
  TraceOptions,
  Transport,
  TransportOptions,
  TransportProjection,
  TweenSpec,
  Velocities,
  VelocityQuery,
  VoiceFade,
  VoiceSpec,
  Watched,
  WatchedFrame,
  WatchedHistory,
  WatchedVoice,
} from './types.js';
export type { BlendMode } from './values/color/blend-modes.js';
export { add, blendMode, darken, lighten, multiply, screen } from './values/color/blend-modes.js';
export type { ColorOptions } from './values/color/color.js';
export { color, css, ink, mixHex, oklab, toHex } from './values/color/color.js';
export type { NormOptions } from './values/color/extremes.js';
export { min, norm } from './values/color/extremes.js';
export {
  colorBurn,
  colorDodge,
  colorMode,
  darkerColor,
  difference,
  divide,
  exclusion,
  hardLight,
  hardMix,
  hue,
  lighterColor,
  linearBurn,
  linearLight,
  luminosity,
  overlay,
  pinLight,
  saturation,
  softLight,
  subtract,
  vividLight,
} from './values/color/stack-rules.js';
export type { OrderedMode, StackOptions } from './values/color/stacked-modes.js';
export { layersOf } from './values/color/stacked-modes.js';
export type { MatrixParts } from './values/geometry/affine.js';
export { affine, matrix, partsOf } from './values/geometry/affine.js';
export type { AngleOptions } from './values/geometry/rotation.js';
export { angle, quat } from './values/geometry/rotation.js';
export type { Curve } from './values/motion/easing.js';
export { curve } from './values/motion/easing.js';
export type {
  Glide,
  GlideEdge,
  GlideOptions,
  Motion,
  MotionOptions,
  Moving,
  PerSubject,
  Spring,
  SpringOptions,
  Tween,
  TweenOptions,
  Value,
} from './values/motion/motion.js';
export { glide, spring, tween } from './values/motion/motion.js';
export type { KeysOptions, PatchOptions } from './values/motion/patch.js';
export { keys, patch } from './values/motion/patch.js';
export type { PennerName } from './values/motion/penner.js';
export { penner } from './values/motion/penner.js';
export { remapLength, sourceAt } from './values/motion/remap.js';
export type { SolveSpringOptions, SpringRun } from './values/motion/solve.js';
export { solveSpring } from './values/motion/solve.js';
export type { WaveOptions, WaveShape } from './values/motion/wave.js';
export { wave, waveAt } from './values/motion/wave.js';
