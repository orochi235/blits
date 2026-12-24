import { syncBlend, withVoice } from '@pg/blits/blend';
import { compile } from '@pg/blits/compile';
import { type Composition, type Group, MAX_VOICES, type Voice } from '@pg/blits/composition';
import { withLevelMoves } from '@pg/blits/edit';
import { FRAME } from '@pg/blits/frame';
import { addGroup, deleteGroup, setGroup } from '@pg/blits/groupEdits';
import { placedAnnouncements } from '@pg/blits/placed';
import { Player, type SeekBy } from '@pg/blits/player';
import { DEFAULT, PRESETS } from '@pg/blits/presets';
import { applyEdit } from '@pg/blits/score';
import { subjectsOf } from '@pg/blits/stage';
import { Stage } from '@pg/blits/stages/Stage';
import { type ClipEdit, ScoreLanes } from '@pg/widgets/ScoreLanes';
import { Lab, type LabContribution, localStorageAdapter } from '@weasel-js/labkit';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import s from './App.module.css';
import { StageControls } from './CompositionControls';
import { DiagramTabs } from './DiagramTabs';
import { Drafting } from './drafting';
import { EventsPanel } from './EventsPanel';
import { freshVoice } from './freshVoice';
import { Header } from './Header';
import { Inspector } from './Inspector';
import { Layout } from './Layout';
import { type PanelTab, PanelTabs } from './PanelTabs';
import { ReadBack } from './ReadBack';
import { Transport } from './Transport';
import { useComposition } from './useComposition';
import { useCourses } from './useCourses';
import { usePlayback } from './usePlayback';
import { useScore } from './useScore';
import { useTakes } from './useTakes';
import { useTracksOpen } from './useTracksOpen';
import { selectLink, VoiceColumn } from './VoiceColumn';

/** How long "link copied" stays up. */
const NOTICE_MS = 3000;

export function App() {
  const { comp, set, open, requestOpen, opened, drafts, history, share, refusedLink } =
    useComposition(DEFAULT);
  const compRef = useRef(comp);
  compRef.current = comp;
  const subjects = useMemo(() => subjectsOf(comp.stage), [comp.stage]);
  const last = useRef<Player | null>(null);
  const compiled = useRef<Composition | null>(null);
  // A new stage needs new columns, so a new player; it takes over the old one's playhead and sliders.
  // It is made unlisted, since a render can be thrown away, and listed once mounted.
  const player = useMemo(() => {
    const build = (listed: boolean) =>
      compile(compRef.current, subjects, { solos: true, name: 'playground', listed });
    const p = new Player(build, subjects, {
      levels: compRef.current.levels,
      from: last.current,
      length: compRef.current.length,
      listed: false,
    });
    compiled.current = compRef.current;
    return p;
  }, [subjects]);
  useEffect(() => {
    last.current = player;
    player.list(true);
    return () => player.list(false);
  }, [player]);
  const [frame, setFrame] = useState(0);
  const tick = useCallback(() => setFrame((f) => f + 1), []);
  useEffect(() => player.subscribe(tick), [player, tick]);
  const [loop, setLoop] = useState(true);
  const [scrubbing, setScrubbing] = useState(false);
  const { playing, play } = usePlayback(player, compRef, { loop, tick, scrubbing });
  const [recording, setRecording] = useState(false);
  const recordLevel = useTakes(player, recording && playing);
  const [live, setLive] = useState(false);
  const [seekBy, setSeekBy] = useState<SeekBy>('seek');
  // In live mode, how long a rate change ramps and a mute fades, ms; undefined at once.
  const [over, setOver] = useState<number | undefined>(undefined);
  useEffect(() => {
    player.seekBy = seekBy;
  }, [player, seekBy]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<PanelTab>('plots');
  const faultKey = JSON.stringify(player.built.errors.flatMap((e) => (e.voice ? [e.voice] : [])));
  const faulted = useMemo(() => new Set<string>(JSON.parse(faultKey)), [faultKey]);
  const pickVoice = (id: string | null) => {
    setSelected(id);
    if (id !== null) setTab('voice');
  };
  const [picked, setPicked] = useState<number | null>(0);
  const shown = picked !== null && picked < subjects.length ? picked : null;
  useEffect(() => player.pick(shown), [player, shown]);
  // A link the clipboard took, or one it refused, left on screen to copy by hand.
  const [shared, setShared] = useState<{ copied: boolean; url: string } | null>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const shareRequest = useRef(0);
  useEffect(() => {
    if (linkRef.current) selectLink(linkRef.current);
    if (!shared?.copied) return;
    const id = setTimeout(() => setShared(null), NOTICE_MS);
    return () => clearTimeout(id);
  }, [shared]);

  // Every edit recompiles and replays to the playhead.
  useEffect(() => {
    if (compiled.current !== comp) player.rebuild(comp.levels, comp.length);
    compiled.current = comp;
    tick();
  }, [comp, player, tick]);

  const { clips, links, headers, built, fold } = useScore(comp, subjects, opened);
  const marks = [...placedAnnouncements(player.built)].map(([mark, { at }]) => ({
    at,
    label: mark.name,
  }));
  const [tracksOpen, toggleTracks] = useTracksOpen();
  const [accent, setAccent] = useState<string>();
  const tracks = useCourses(comp, subjects, shown ?? 0, tracksOpen, accent);
  const scrub = (t: number) => {
    player.seek(Math.min(Math.max(t, 0), comp.length));
    tick();
  };
  const edit = (e: ClipEdit) => set(applyEdit(compRef.current, e, built));
  const voice = comp.voices.find((v) => v.id === selected);
  const group = comp.groups?.find((g) => g.id === selected);
  const setVoice = (next: Voice) => set(withVoice(compRef.current, next));
  const addVoice = () => {
    if (compRef.current.voices.length >= MAX_VOICES) return;
    const v = freshVoice(compRef.current);
    set({ ...compRef.current, voices: [...compRef.current.voices, v] });
    pickVoice(v.id);
  };
  const deleteVoice = (id: string) => {
    const voices = compRef.current.voices.filter((v) => v.id !== id);
    set(syncBlend({ ...compRef.current, voices }, id));
    setSelected(null);
  };
  const addGroupOf = (kind: Group['kind']) => {
    const was = compRef.current;
    const next = addGroup(was, kind);
    if (next === was) return;
    set(next);
    pickVoice(next.groups?.at(-1)?.id ?? null);
  };
  const removeGroup = (id: string) => {
    const was = compRef.current;
    const next = deleteGroup(was, id);
    if (next === was) return;
    set(next);
    setSelected(null);
  };
  const copyLink = () => {
    const url = share();
    const request = ++shareRequest.current;
    const done = (copied: boolean) => {
      if (request === shareRequest.current) setShared({ copied, url });
    };
    if (!navigator.clipboard?.writeText) return done(false);
    navigator.clipboard.writeText(url).then(
      () => done(true),
      () => done(false),
    );
  };

  const loadPreset = useCallback(
    (name: string) => {
      const preset = PRESETS.find((x) => x.name === name);
      if (!preset) return;
      open(preset.comp);
      setSelected(null);
    },
    [open],
  );
  const header = useMemo<LabContribution[]>(
    () => [
      {
        id: 'playground.header',
        region: 'header',
        render: () => <Header comp={comp} onComp={set} onPreset={loadPreset} />,
      },
    ],
    [comp, set, loadPreset],
  );
  const panels = (
    <PanelTabs
      tab={tab}
      onTab={setTab}
      notice={
        refusedLink && (
          <p className={s.row} role="status">
            The shared link holds no composition the playground can load.
          </p>
        )
      }
      plots={
        <>
          <Inspector player={player} comp={comp} />
          <ReadBack player={player} />
        </>
      }
      voice={
        <VoiceColumn
          comp={comp}
          onComp={set}
          onOpen={open}
          onRequestOpen={requestOpen}
          voice={voice}
          group={group}
          player={player}
          subject={shown !== null ? subjects[shown] : undefined}
          live={live}
          shared={shared}
          linkRef={linkRef}
          onAddVoice={addVoice}
          onAddGroup={addGroupOf}
          onDeleteVoice={deleteVoice}
          onVoice={setVoice}
          onGroup={(g) => set(setGroup(compRef.current, g))}
          onDeleteGroup={removeGroup}
          onShare={copyLink}
          onCloseShare={() => {
            shareRequest.current++;
            setShared(null);
          }}
          onActed={tick}
        />
      }
      events={<EventsPanel player={player} comp={comp} onComp={set} live={live} onActed={tick} />}
    />
  );

  return (
    <Drafting.Provider value={drafts}>
      <Lab
        title="blits playground"
        mode="dark"
        labChrome={header}
        storageKey="blits-playground"
        storage={localStorageAdapter}
      >
        <Layout
          history={history}
          panels={panels}
          stage={
            <section className={s.stage} aria-label="stage">
              <StageControls
                comp={comp}
                onChange={set}
                placeError={
                  player.built.errors.find((e) => e.field === 'place')?.error ??
                  player.built.place?.faults.first ??
                  null
                }
              />
              <Stage
                stage={comp.stage}
                subjects={subjects}
                columns={player.columns}
                colorAxes={player.built.colorAxes}
                frame={frame}
                picked={shown}
                onPick={setPicked}
                onAccent={setAccent}
                onPoint={(x, y) => {
                  player.point(x, y);
                  tick();
                }}
                places={player.places}
              />
            </section>
          }
          diagrams={
            <DiagramTabs
              comp={comp}
              accent={accent}
              faulted={faulted}
              player={player}
              selected={selected}
              onVoice={pickVoice}
              onComp={set}
            />
          }
          score={
            <section className={s.score}>
              <Transport
                playing={playing}
                onPlaying={play}
                rate={player.rate}
                onRate={(r) => {
                  player.setRate(r, live ? over : undefined);
                  tick();
                }}
                loop={loop}
                onLoop={setLoop}
                t={player.t}
                length={comp.length}
                live={live}
                onLive={setLive}
                livened={player.livened}
                seekBy={seekBy}
                onSeekBy={setSeekBy}
                onStep={(n) => scrub(player.t + n * FRAME)}
                clock={player.clock}
                over={over}
                onOver={setOver}
                onMute={(over) => {
                  player.liveMix((m) => m.mute(over === undefined ? undefined : { over }));
                  tick();
                }}
                levels={comp.levels}
                levelOf={(name) => player.levelOf(name)}
                onLevel={(name, v, done) => {
                  player.setLevel(name, v);
                  const take = recordLevel(name, v, done);
                  if (take) {
                    player.release(name);
                    set(withLevelMoves(compRef.current, name, take));
                  }
                  tick();
                }}
                recording={recording}
                onRecording={setRecording}
                onClearMoves={(name) => set(withLevelMoves(compRef.current, name, null))}
                tracksOpen={tracksOpen}
                onTracks={toggleTracks}
              />
              <ScoreLanes
                clips={clips}
                links={links}
                headers={headers}
                marks={marks}
                onFold={fold}
                tracks={tracks}
                open={tracksOpen}
                duration={comp.length}
                playhead={player.t}
                selected={selected}
                onSelect={pickVoice}
                onScrub={scrub}
                onScrubbing={setScrubbing}
                onEdit={edit}
              />
            </section>
          }
        />
      </Lab>
    </Drafting.Provider>
  );
}
