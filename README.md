# Follow the Leader

A webcam fitness game that runs in the browser. The game shows a pose, you copy it in front of the camera, and pose detection checks whether you got it right. No server, no sign-up: the video never leaves your device.

![Follow the Leader: the player holds the "arms out to the sides" pose and the game counts it](docs/screenshot.jpg)

## How it works

1. Turn on the camera and press **Start game**.
2. You get 10 rounds. Each round shows one pose and gives you 10 seconds.
3. Copy the pose and hold it for half a second. A matched pose scores a point.
4. Your best score is saved in the browser.

There are 10 poses: raise your right hand, raise your left hand, both hands up, arms out to the sides, lean left, lean right, hands on your head, hands on your hips, squat, and raise a knee.

Pose detection uses [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker). It finds 33 body points in each video frame. Every pose is a small rule over those points, written in units of shoulder width so it works whether you stand close to the camera or far away. If the camera can't see the body parts a pose needs, the game tells you to step back.

## Features

- Real-time skeleton overlay on a mirrored camera view
- 10 poses, 10 timed rounds, countdown, hold-to-confirm and a best score
- Russian and English interface, picked from the browser language
- Works on desktop and mobile, runs on the GPU when available and falls back to the CPU
- Fully static: deploys to any static host

## Tech stack

React 19, TypeScript, Vite, `@mediapipe/tasks-vision`, plain CSS. Fonts: Prata and Oswald, self-hosted with Fontsource.

## Run locally

You need Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173 and allow camera access. Browsers only give camera access on `https://` pages and on `localhost`.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds the site into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs ESLint |
| `npm run format` | Formats the code with Prettier |

## Deploy

The build is a static site in `dist/`. `netlify.toml` is included, so on Netlify you only need to import the repository. Build command `npm run build`, publish directory `dist`.

The MediaPipe WebAssembly runtime is copied from `node_modules` into the build, so the app doesn't depend on a third-party CDN for it. The pose model itself (about 5 MB) is loaded from Google's MediaPipe model storage.

## Project structure

```
src/
  components/PoseGame.tsx   camera, detection loop, game logic and UI
  game/poses.ts             the poses and the rules that check them
  game/i18n.ts              Russian and English texts
  App.tsx                   page layout and language switch
scripts/
  copy-mediapipe-wasm.mjs   copies the MediaPipe runtime into public/
```

## Privacy

Everything happens in your browser. The camera picture is not recorded, stored or sent anywhere.
