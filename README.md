# TypeRacer

A real-time multiplayer typing speed game. Race against others, track your WPM, and chat — all in the browser.

![preview](typeracer-client/public/preview.png)

## Features

- **Solo modes** — Time (15/30/60/120s), Words (10/25/50/100), Quote, or Custom text
- **Multiplayer** — create or join rooms by code, race in real time, spectate, and chat
- **Live stats** — WPM + accuracy while typing, WPM graph on results screen
- **Themes** — dark, light, nord, cyber, rose-pine, solarized
- **History** — last 20 runs saved locally

## Project structure

```
typeracer/
├── typeracer-client/   # React + Vite + TypeScript + Tailwind CSS
└── typeracer-server/   # Express + Socket.IO + TypeScript
```

## Running locally

**Server**
```bash
cd typeracer-server
pnpm install
pnpm dev
```
Runs on `http://localhost:8080`.

**Client**
```bash
cd typeracer-client
pnpm install
pnpm dev
```
Runs on `http://localhost:5173`. Multiplayer requires the server to be running.

## Tech stack

| Layer | Stack |
|-------|-------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Backend | Node.js, Express 5, Socket.IO |
| Realtime | WebSockets via Socket.IO |
