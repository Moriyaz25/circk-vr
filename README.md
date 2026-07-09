# Crease - Gyroscope Cricket

Swing your phone like a cricket bat. Crease is a local-first PWA batting game built with Next.js 14, React Three Fiber, Rapier physics, Zustand, and a standalone Socket.IO match server.

## What is implemented

- Mobile gyro batting pipeline: `DeviceOrientationEvent` / `DeviceMotionEvent` -> `SwingTracker` -> `classifyShot`.
- Peak-based timing: perfect, early, late, edge, miss, wicket, four, and six outcomes are resolved from the actual swing peak near ball arrival.
- Procedural game audio: delivery, bounce, rush, swing, bat hit, edge, crowd, miss, and wicket cues work without MP3 files.
- 3D stadium scene with pitch, bowler, ball, bat, stumps, camera modes, and HUD.
- Adaptive bowling AI with line, length, pace, swing/spin/slower-ball variation, and difficulty tiers.
- Desktop fallback controls for testing: Space/Enter swing, A/D aim, W loft, S defend, Shift power.
- Multiplayer lobby with room code, team selection, player slots, ready state, overs, stadium, and ball settings.
- PWA manifest and service worker for installable local play.

## Getting started

```bash
npm install
npm run dev
```

`npm run dev` starts both:

- Frontend: `http://localhost:3000`
- Socket backend: `http://localhost:4001`

Separate scripts are also available:

```bash
npm run dev:web
npm run dev:server
```

## Playing on a phone locally

1. Start the app on your computer:

   ```bash
   npm run dev
   ```

2. Find your computer LAN IP, for example `192.168.1.20`.

3. Open this on your phone:

   ```text
   http://192.168.1.20:3000
   ```

4. Keep `NEXT_PUBLIC_MULTIPLAYER_URL` unset for local phone testing. The app auto-connects to:

   ```text
   http://<same-lan-ip>:4001
   ```

Android Chrome usually allows motion sensors on local HTTP. iOS Safari often requires HTTPS for motion permission, so use a tunnel such as:

```bash
ngrok http 3000
```

For multiplayer through a tunnel/deployed app, deploy the socket server separately and set `NEXT_PUBLIC_MULTIPLAYER_URL` to that server URL.

## Gameplay flow

- Bowler runs in.
- Release sound plays when the ball leaves the hand.
- Bounce and rush cues help the batter judge timing.
- Swing the phone as the ball reaches the crease.
- The bat follows the phone motion.
- Perfect timing sends stronger shots; early/late swings can mistime, edge, miss, or get caught.

## Project structure

```text
app/                  Next.js App Router pages
components/game/      Bat, Ball, Bowler, Stumps, Stadium, CameraRig, GameLoop, HUD
components/home/      Home scene and menu
game/physics/         Ball trajectory helpers
hooks/                useDeviceMotion, useMultiplayer
lib/                  swingAnalysis, shotClassifier, bowlingAI, soundManager, haptics, db
server/               Socket.IO multiplayer server
store/                Zustand stores
public/               PWA manifest, service worker, icons
```

## Production build

```bash
npm run build
npm start
```

The Socket.IO backend still needs to run as a long-lived Node process on Render, Railway, Fly.io, a VPS, or similar.
