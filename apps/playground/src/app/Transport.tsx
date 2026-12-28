import type { Level } from '@pg/blits/composition';
import type { SeekBy } from '@pg/blits/player';
import { Glyph } from '@pg/widgets/Glyph';
import { Button, PropertyField, Transport as WeaselTransport } from '@weasel-js/ui';
import s from './App.module.css';
import { docOf } from './docs';
import { LiveMix } from './LiveMix';
import { msWide } from './ms';

const SEEK_BY: { value: SeekBy; label: string }[] = [
  { value: 'replay', label: 'replay from 0' },
  { value: 'seek', label: 'transport.seek' },
];

export interface TransportProps {
  playing: boolean;
  onPlaying(p: boolean): void;
  rate: number;
  onRate(r: number): void;
  loop: boolean;
  onLoop(l: boolean): void;
  t: number;
  length: number;
  live: boolean;
  onLive(l: boolean): void;
  /** How a scrub back moves the mixes. */
  seekBy: SeekBy;
  onSeekBy(s: SeekBy): void;
  /** Moves the playhead by whole frames. */
  onStep(frames: -1 | 1): void;
  /** The transport's clock and frame number, shown while a scrub back goes by `transport.seek`. */
  clock: { now: number; seq: number };
  /** In live mode, how long a rate change ramps and a mute fades, ms; undefined at once. */
  over: number | undefined;
  onOver(over: number | undefined): void;
  /** Fades every voice out, over `over` ms or each voice's own `fade.out`. */
  onMute(over: number | undefined): void;
  /** Whether a live change is in force; the next edit drops it, and a replay back does too. */
  livened: boolean;
  liveAhead?: boolean;
  levels: readonly Level[];
  opened?: number;
  onCancelLevel?(name: string): void;
  /** What a level plays at now, where that is not the composition's value. */
  levelOf(name: string): number | undefined;
  /** A slider moved to `v`; `done` at the end of the edit, a drag's release. */
  onLevel(name: string, v: number, done: boolean): void;
  /** Whether slider moves made while playing are recorded into their levels. */
  recording: boolean;
  onRecording(r: boolean): void;
  /** Drops level `name`'s recorded moves. */
  onClearMoves(name: string): void;
  /** Whether the score's lanes are open, or closed to thin strips. */
  tracksOpen: boolean;
  onTracks(): void;
}

export function Transport(p: TransportProps) {
  return (
    <div className={s.transport}>
      <WeaselTransport
        playing={p.playing}
        loop={p.loop}
        rate={p.rate}
        playhead={p.t}
        duration={p.length}
        onPlayingChange={p.onPlaying}
        onLoopChange={(l) => p.onLoop(l !== false && l !== 0)}
        onRateChange={p.onRate}
      />
      <PropertyField
        hug
        layout="inline"
        label="scrub by"
        description={docOf('Transport.seek')}
        kind="enum"
        value={p.seekBy}
        options={SEEK_BY}
        onChange={p.onSeekBy}
      />
      <span className={s.level}>
        <Button iconOnly variant="ghost" aria-label="back one frame" onClick={() => p.onStep(-1)}>
          <Glyph name="ui:stepBack" />
        </Button>
        <Button iconOnly variant="ghost" aria-label="forward one frame" onClick={() => p.onStep(1)}>
          <Glyph name="ui:stepForward" />
        </Button>
      </span>
      <Button onClick={p.onTracks}>{p.tracksOpen ? 'Hide tracks' : 'Show tracks'}</Button>
      {p.seekBy === 'seek' && (
        <span className={s.clock} title={docOf('Transport.seq')}>
          mix {msWide(p.clock.now)} · frame {String(p.clock.seq).padStart(5)}
        </span>
      )}
      <PropertyField
        hug
        layout="inline"
        label="live"
        kind="boolean"
        control="switch"
        value={p.live}
        onChange={p.onLive}
      />
      {p.live && <LiveMix over={p.over} onOver={p.onOver} onMute={() => p.onMute(p.over)} />}
      {p.levels.length > 0 && (
        <PropertyField
          hug
          layout="inline"
          label="record"
          name="record level moves"
          kind="boolean"
          control="switch"
          value={p.recording}
          onChange={p.onRecording}
        />
      )}
      {p.levels.map((l) => (
        <span key={`${p.opened} ${l.name}`} className={s.level}>
          <PropertyField
            hug
            layout="inline"
            label={l.name}
            kind="number"
            control="slider"
            min={l.min}
            max={l.max}
            step={(l.max - l.min) / 200}
            value={p.levelOf(l.name) ?? l.value}
            onInput={(v) => p.onLevel(l.name, v, false)}
            onChange={(v) => p.onLevel(l.name, v, true)}
            onCancel={() => p.onCancelLevel?.(l.name)}
          />
          {l.moves?.length ? (
            <Button size="sm" variant="ghost" onClick={() => p.onClearMoves(l.name)}>
              clear {l.moves.length} moves
            </Button>
          ) : null}
        </span>
      ))}
      {(p.live || p.livened || p.liveAhead) && (
        <span className={s.badge} role="status">
          {p.livened
            ? p.seekBy === 'seek'
              ? 'live changes in force: the next edit drops them; transport.seek replays them within retained history'
              : 'live changes in force: the next edit or scrub back drops them'
            : p.liveAhead
              ? 'live changes ahead: playing or seeking forward replays them'
              : 'live: changes are temporary'}
        </span>
      )}
    </div>
  );
}
