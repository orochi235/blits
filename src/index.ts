export type {
  LastOptions,
  NumberOptions,
  NumberTuple,
  Replacement,
  Vec,
} from './engine/fold/channels.js';
export { kit, last, max, mul, sum, vec } from './engine/fold/channels.js';
export type { MeanOptions } from './engine/fold/mean.js';
export { mean } from './engine/fold/mean.js';
export type { LayerFold, LayerMode } from './engine/fold/roles/layerfold.js';
export { LAYER, layered } from './engine/fold/roles/layerfold.js';
export type { RoleFold } from './engine/fold/roles/rolefold.js';
export { role } from './engine/fold/roles/rolefold.js';
export { fold } from './engine/fold/stack.js';
export type { VecOf } from './engine/fold/vec/vec.js';
export { HistoryMiss } from './engine/history/paging.js';
export { watched } from './engine/mix/debug/watch.js';
export { mix, mixer } from './engine/mix/mixer.js';
export type { LagOptions, SlewOptions } from './engine/mix/signals/follow.js';
export { gate, lag, slew, slewStep } from './engine/mix/signals/follow.js';
export type { Input, Level, ScaleOptions } from './engine/mix/signals/signals.js';
export { input, level, peak, scale, share } from './engine/mix/signals/signals.js';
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
export { ticker } from './engine/time/transport/ticker.js';
export { transport } from './engine/time/transport/transport.js';
export type { Binding, BoundSpec } from './engine/voice/bind.js';
export { bind } from './engine/voice/bind.js';
export type {
  Anchor,
  AnnounceOptions,
  ArcFields,
  ArcHandle,
  ArcPart,
  ArcSpec,
  ArcVoice,
  Ball,
  Band,
  Bend,
  BlendMember,
  BlendSpec,
  BookedHit,
  Booker,
  BookOptions,
  CatchUp,
  Channel,
  Circle,
  Cloned,
  Columns,
  Described,
  Doubt,
  Each,
  Ease,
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
  KeyLerps,
  KeyValue,
  Kit,
  Limited,
  LinearPoint,
  Mark,
  Marked,
  MarkName,
  Merges,
  Mix,
  MixOptions,
  MotionSpec,
  MuteOptions,
  NarrowSpec,
  NarrowTo,
  NumberChannel,
  OffLane,
  Omissible,
  Outline,
  OutlineChannel,
  OutlineLane,
  OutlineVoice,
  OwnerHandle,
  OwnerSpec,
  Paged,
  PagedStream,
  Patch,
  PatchFor,
  PatchKit,
  PatchState,
  Placement,
  PlotOptions,
  Probed,
  ProbeOptions,
  Projection,
  Pulled,
  Query,
  Registry,
  RegistryChange,
  Remap,
  Resting,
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
  Stretch,
  SubjectFade,
  SubjectTiming,
  Taken,
  Tape,
  TapeBranch,
  TapeMaker,
  TapeOp,
  TapeOptions,
  Ticked,
  Ticker,
  TickerOptions,
  Timing,
  TimingOptions,
  Trace,
  TraceOptions,
  Transport,
  TransportOptions,
  TransportProjection,
  Turn,
  TweenSpec,
  Velocities,
  VelocityQuery,
  VoiceFade,
  VoiceSpec,
  Wait,
  Waits,
  Watched,
  WatchedFrame,
  WatchedHistory,
  WatchedMark,
  WatchedVoice,
} from './types.js';
export type { BlendMode } from './values/color/blend-modes.js';
export { add, blendMode, darken, lighten, multiply, screen } from './values/color/blend-modes.js';
export { color, css, ink, layHex, mixHex, oklab, toHex } from './values/color/color.js';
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
export type { OrderedMode, OrderedRule, StackOptions } from './values/color/stacked-modes.js';
export { layersOf } from './values/color/stacked-modes.js';
export type { MatrixParts } from './values/geometry/affine.js';
export { affine, matrix, partsOf } from './values/geometry/affine.js';
export type { AngleOptions } from './values/geometry/rotation.js';
export { angle, quat } from './values/geometry/rotation.js';
export type { Curve } from './values/motion/easing/easing.js';
export { curve } from './values/motion/easing/easing.js';
export type { PennerName } from './values/motion/easing/penner.js';
export { penner } from './values/motion/easing/penner.js';
export { remapLength, sourceAt } from './values/motion/easing/remap.js';
export type { RemapStretch } from './values/motion/easing/stretches.js';
export { remapStretches } from './values/motion/easing/stretches.js';
export type { WaveOptions, WaveShape } from './values/motion/easing/wave.js';
export { wave, waveAt } from './values/motion/easing/wave.js';
export type { KeyFace } from './values/motion/key-face.js';
export type { KeyHandles, KeyPace } from './values/motion/key-path.js';
export type { SolveSpringOptions, SpringRun } from './values/motion/laws/solve.js';
export { solveSpring } from './values/motion/laws/solve.js';
export type {
  ChannelFor,
  Glide,
  GlideEdge,
  GlideOptions,
  Motion,
  MotionInput,
  MotionOptions,
  Moving,
  PerSubject,
  Spring,
  SpringOptions,
  Tween,
  TweenOptions,
  Value,
  Widen,
} from './values/motion/motion.js';
export { glide, spring, tween } from './values/motion/motion.js';
export type { KeysOptions, PatchOptions } from './values/motion/patch.js';
export { keys, patch } from './values/motion/patch.js';
export type { Ramp, RampLerp, RampStop } from './values/ramp.js';
export { placeStops, sampler } from './values/ramp.js';
