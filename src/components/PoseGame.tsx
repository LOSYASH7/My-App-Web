import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DrawingUtils,
  FilesetResolver,
  PoseLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { COMMANDS, checkPose, pickNext, type PoseCommand } from '../game/poses';
import { Pictogram } from '../game/pictograms';
import { ApertureDial, ShutterDial } from './Dials';
import type { Strings } from '../game/i18n';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
// Copied from node_modules by scripts/copy-mediapipe-wasm.mjs
const WASM_PATH = `${import.meta.env.BASE_URL}mediapipe`;

const ROUNDS = 10;
const ROUND_MS = 10_000;
const HOLD_MS = 500;
const FEEDBACK_MS = 1_300;
const COUNTDOWN_MS = 3_000;

type Phase = 'idle' | 'countdown' | 'playing' | 'success' | 'timeout' | 'finished';
type ModelState = 'loading' | 'ready' | 'error';
type CameraState = 'off' | 'starting' | 'on' | 'denied' | 'missing' | 'insecure' | 'error';
type Visibility = 'ok' | 'none' | 'partial';

interface Game {
  phase: Phase;
  round: number;
  score: number;
  command: PoseCommand | null;
  phaseEnds: number;
  holdSince: number | null;
  results: boolean[];
}

interface Snapshot {
  phase: Phase;
  round: number;
  score: number;
  commandId: PoseCommand['id'] | null;
  timeLeft: number;
  hold: number;
  visibility: Visibility;
  results: boolean[];
}

const IDLE_GAME: Game = {
  phase: 'idle',
  round: 0,
  score: 0,
  command: null,
  phaseEnds: 0,
  holdSince: null,
  results: [],
};

const readBest = () => Number(localStorage.getItem('bestScore')) || 0;

async function createLandmarker(): Promise<PoseLandmarker> {
  const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
  const make = (delegate: 'GPU' | 'CPU') =>
    PoseLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
    });
  try {
    return await make('GPU');
  } catch {
    return await make('CPU');
  }
}

export default function PoseGame({ t }: { t: Strings }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const gameRef = useRef<Game>({ ...IDLE_GAME });

  const [model, setModel] = useState<ModelState>('loading');
  const [camera, setCamera] = useState<CameraState>('off');
  const [best, setBest] = useState(readBest);
  const [newBest, setNewBest] = useState(false);
  const [snap, setSnap] = useState<Snapshot>({
    phase: 'idle',
    round: 0,
    score: 0,
    commandId: null,
    timeLeft: ROUND_MS / 1000,
    hold: 0,
    visibility: 'ok',
    results: [],
  });

  // Load the pose model once.
  useEffect(() => {
    let cancelled = false;
    createLandmarker()
      .then((landmarker) => {
        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;
        setModel('ready');
      })
      .catch((error) => {
        console.error('Pose model failed to load', error);
        if (!cancelled) setModel('error');
      });
    return () => {
      cancelled = true;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, []);

  // Stop the camera when the component goes away.
  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera('insecure');
      return;
    }
    setCamera('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setCamera('on');
    } catch (error) {
      const name = error instanceof DOMException ? error.name : '';
      console.error('Camera error', error);
      if (name === 'NotAllowedError' || name === 'SecurityError') setCamera('denied');
      else if (name === 'NotFoundError' || name === 'OverconstrainedError') setCamera('missing');
      else setCamera('error');
    }
  }, []);

  const startGame = useCallback(() => {
    setNewBest(false);
    gameRef.current = {
      ...IDLE_GAME,
      results: [],
      phase: 'countdown',
      phaseEnds: performance.now() + COUNTDOWN_MS,
    };
  }, []);

  const stopGame = useCallback(() => {
    gameRef.current = { ...IDLE_GAME, results: [] };
  }, []);

  // Main loop: detect the pose, draw the skeleton and move the game forward.
  useEffect(() => {
    if (model !== 'ready' || camera !== 'on') return;

    const video = videoRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const drawer = new DrawingUtils(ctx);
    let frame = 0;
    let lastVideoTime = -1;
    let landmarks: NormalizedLandmark[] | undefined;
    let lastSnap = '';

    const nextRound = (g: Game, now: number) => {
      g.round += 1;
      g.command = pickNext(g.command?.id ?? null);
      g.phase = 'playing';
      g.phaseEnds = now + ROUND_MS;
      g.holdSince = null;
    };

    const loop = () => {
      frame = requestAnimationFrame(loop);
      const now = performance.now();
      const landmarker = landmarkerRef.current;
      if (!landmarker || video.readyState < 2) return;

      if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        landmarks = landmarker.detectForVideo(video, now).landmarks[0];

        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (landmarks) {
          const good = gameRef.current.phase === 'success';
          drawer.drawConnectors(landmarks, PoseLandmarker.POSE_CONNECTIONS, {
            color: good ? '#9fdc8f' : 'rgba(240, 232, 214, 0.9)',
            lineWidth: 3,
          });
          drawer.drawLandmarks(landmarks, {
            color: good ? '#4f8f45' : '#8a6a32',
            fillColor: good ? '#9fdc8f' : '#d9b46a',
            lineWidth: 1.5,
            radius: 3.5,
          });
        }
      }

      const g = gameRef.current;
      const aspect = video.videoWidth / video.videoHeight || 4 / 3;
      let visibility: Visibility = landmarks ? 'ok' : 'none';

      if (g.phase === 'countdown' && now >= g.phaseEnds) {
        nextRound(g, now);
      } else if (g.phase === 'playing' && g.command) {
        const result = checkPose(g.command, landmarks, aspect);
        if (result === 'not-visible' && landmarks) visibility = 'partial';
        if (result === 'match') {
          g.holdSince ??= now;
          if (now - g.holdSince >= HOLD_MS) {
            g.score += 1;
            g.results.push(true);
            g.phase = 'success';
            g.phaseEnds = now + FEEDBACK_MS;
          }
        } else {
          g.holdSince = null;
        }
        if (g.phase === 'playing' && now >= g.phaseEnds) {
          g.phase = 'timeout';
          g.results.push(false);
          g.phaseEnds = now + FEEDBACK_MS;
        }
      } else if ((g.phase === 'success' || g.phase === 'timeout') && now >= g.phaseEnds) {
        if (g.round >= ROUNDS) {
          g.phase = 'finished';
          if (g.score > readBest()) {
            localStorage.setItem('bestScore', String(g.score));
            setBest(g.score);
            setNewBest(true);
          }
        } else {
          nextRound(g, now);
        }
      }

      const next: Snapshot = {
        phase: g.phase,
        round: g.round,
        score: g.score,
        commandId: g.command?.id ?? null,
        timeLeft:
          g.phase === 'playing'
            ? Math.max(0, Math.ceil((g.phaseEnds - now) / 100) / 10)
            : g.phase === 'countdown'
              ? Math.ceil((g.phaseEnds - now) / 1000)
              : 0,
        hold:
          g.phase === 'playing' && g.holdSince !== null
            ? Math.min(1, Math.round(((now - g.holdSince) / HOLD_MS) * 10) / 10)
            : g.phase === 'success'
              ? 1
              : 0,
        visibility,
        results: [...g.results],
      };
      const key = JSON.stringify(next);
      if (key !== lastSnap) {
        lastSnap = key;
        setSnap(next);
      }
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [model, camera]);

  const command = COMMANDS.find((c) => c.id === snap.commandId) ?? null;
  const inGame = snap.phase !== 'idle' && snap.phase !== 'finished';
  const ready = model === 'ready' && camera === 'on';
  const needsBody =
    command && (command.id === 'squat' || command.id === 'kneeUp' || command.id === 'handsOnHips');
  const pad = (n: number) => String(n).padStart(2, '0');

  const focus =
    snap.phase === 'success'
      ? 'good'
      : snap.phase === 'timeout'
        ? 'miss'
        : snap.phase === 'playing' && snap.hold > 0
          ? 'hold'
          : 'idle';

  const cameraMessage: Partial<Record<CameraState, string>> = {
    denied: t.cameraDenied,
    missing: t.cameraMissing,
    insecure: t.cameraInsecure,
    error: t.cameraError,
  };

  const shutterDisplay =
    snap.phase === 'playing'
      ? String(Math.ceil(snap.timeLeft))
      : snap.phase === 'success'
        ? '✓'
        : snap.phase === 'countdown'
          ? String(snap.timeLeft)
          : '—';

  const poseText = command
    ? t.poses[command.id]
    : snap.phase === 'countdown'
      ? t.getReady
      : snap.phase === 'finished'
        ? t.finished
        : ready
          ? t.pressStart
          : t.cameraOff;

  return (
    <div className="camera">
      <div className="camera__main">
        <section className={`viewfinder viewfinder--${snap.phase}`}>
          <div className="viewfinder__mirror">
            <video ref={videoRef} className="viewfinder__video" playsInline muted />
            <canvas ref={canvasRef} className="viewfinder__canvas" />
          </div>

          {camera === 'on' && (
            <>
              <div className="viewfinder__grid" aria-hidden />
              <div className={`focus focus--${focus}`} aria-hidden />

              <div className="hud hud--top">
                <span className={`hud__rec ${inGame ? 'is-on' : ''}`}>
                  {t.round} {pad(snap.round)}/{ROUNDS}
                </span>
                <span>
                  {t.best} {pad(best)}
                </span>
              </div>

              <div className="meter" aria-hidden>
                {Array.from({ length: 9 }, (_, i) => (
                  <span
                    key={i}
                    className={i % 4 === 0 ? 'meter__tick meter__tick--major' : 'meter__tick'}
                  />
                ))}
                <span className="meter__mark" style={{ bottom: `${snap.hold * 100}%` }} />
              </div>

              <ol className="hud hud--bottom rounds" aria-label={t.rounds}>
                {Array.from({ length: ROUNDS }, (_, i) => {
                  const result = snap.results[i];
                  const state =
                    result === true
                      ? 'hit'
                      : result === false
                        ? 'miss'
                        : inGame && i === snap.round - 1
                          ? 'now'
                          : 'todo';
                  return (
                    <li key={i} className={`rounds__cell rounds__cell--${state}`}>
                      {i + 1}
                    </li>
                  );
                })}
              </ol>
            </>
          )}

          {camera !== 'on' && (
            <div className="overlay overlay--cap">
              <div className="overlay__card">
                <div className="lens" aria-hidden />
                <h2>{t.cameraOff}</h2>
                {cameraMessage[camera] && <p className="overlay__error">{cameraMessage[camera]}</p>}
                <button
                  className="btn btn--brass"
                  onClick={startCamera}
                  disabled={camera === 'starting'}
                >
                  {t.enableCamera}
                </button>
                <p className="overlay__hint">{t.cameraHint}</p>
              </div>
            </div>
          )}

          {camera === 'on' && model !== 'ready' && (
            <div className="overlay">
              <div className="overlay__card">
                {model === 'loading' ? (
                  <>
                    <div className="spinner" aria-hidden />
                    <p>{t.loadingModel}</p>
                  </>
                ) : (
                  <p className="overlay__error">{t.modelError}</p>
                )}
              </div>
            </div>
          )}

          {snap.phase === 'countdown' && (
            <div className="overlay overlay--clear">
              <div className="countdown">
                <span className="countdown__label">{t.getReady}</span>
                <span key={snap.timeLeft} className="countdown__number">
                  {snap.timeLeft}
                </span>
              </div>
            </div>
          )}

          {(snap.phase === 'success' || snap.phase === 'timeout') && (
            <div className="overlay overlay--clear">
              <div className={`flash flash--${snap.phase}`}>
                {snap.phase === 'success' ? t.success : t.timeout}
              </div>
            </div>
          )}

          {snap.phase === 'finished' && (
            <div className="overlay">
              <div className="overlay__card">
                <h2>{t.finished}</h2>
                <p className="result">{t.result(snap.score, ROUNDS)}</p>
                {newBest && <p className="badge">{t.newBest}</p>}
                <button className="btn btn--brass" onClick={startGame}>
                  {t.restart}
                </button>
              </div>
            </div>
          )}

          {snap.phase === 'playing' && snap.visibility !== 'ok' && (
            <div className="hint">
              {snap.visibility === 'none'
                ? t.noPerson
                : `${t.notVisible} ${needsBody ? t.notVisibleBody : t.notVisibleUpper}`}
            </div>
          )}
        </section>

        <div className={`plate plate--${focus}`} aria-live="polite">
          <Pictogram pose={command?.id ?? null} className="plate__figure" />
          <div className="plate__text">
            <span className="plate__label">{t.command}</span>
            <strong className="plate__pose">{poseText}</strong>
            <span className="plate__hold">
              {snap.phase === 'playing' && snap.hold > 0 ? t.hold : '\u00a0'}
            </span>
          </div>
        </div>
      </div>

      <aside className="deck">
        <ShutterDial
          seconds={snap.phase === 'playing' ? snap.timeLeft : ROUND_MS / 1000}
          total={ROUND_MS / 1000}
          running={snap.phase === 'playing'}
          label={t.time}
          unit={t.seconds}
          display={shutterDisplay}
        />
        <ApertureDial value={snap.score} max={ROUNDS} label={t.score} />

        <div className="release">
          {inGame ? (
            <button className="shutter shutter--stop" onClick={stopGame} aria-label={t.stop}>
              {t.stopShort}
            </button>
          ) : (
            <button
              className="shutter"
              onClick={startGame}
              disabled={!ready}
              aria-label={snap.phase === 'finished' ? t.restart : t.start}
            >
              {snap.phase === 'finished' ? t.restartShort : t.startShort}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
