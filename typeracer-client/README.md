# TypeRacer Client

![preview](public/preview.png)

A minimal typing speed trainer with solo and multiplayer race modes.

## Modes
- **Time** — type as much as you can before the timer runs out (15 / 30 / 60 / 120s)
- **Words** — type a set number of words (10 / 25 / 50 / 100)
- **Quote** — type a random quote to completion
- **Custom** — paste in any text you want to practice

Toggle **punctuation** and **numbers** for extra difficulty.

## Multiplayer
Create or join a room with a code, race against others in real time, spectate, and chat.

## Other
- 6 themes: dark, light, nord, cyber, rose-pine, solarized
- Live WPM + accuracy while typing
- WPM graph on the results screen
- Last 20 runs saved locally

## Running locally
```bash
pnpm install
pnpm dev
```

Requires the [typeracer-server](../typeracer-server) to be running for multiplayer.
