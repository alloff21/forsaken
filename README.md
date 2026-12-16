# FORSAKEN
Browser-based industrial FPS in development, currently single-player training prototype V0.4.1.
- [Play](https://alloff21.github.io/forsaken/)
- [Agent instructions](AGENTS.md)
- [Development handoff / latest user feedback](docs/HANDOFF.md)
- [Asset sources](docs/ASSETS.md)
- [Security review log](docs/SECURITY.md)

Local setup: `npm install --ignore-scripts`, `npm run assets`, `npm run dev`. Production check: `npm run build` and `npm audit --audit-level=high`. Assets are fetched at build time and hosted locally. V0.4.1 includes free exploration, 5v5 and free-for-all training. Training rounds start after a three-second countdown, last up to five minutes and report scores, time and distance. Hold the left mouse button to send pulses. Each participant starts with 100 HP. Zone damage ranges from 15 to 100. Fallen figures stay until restart. A victory holds the scene for ten seconds before results. The last team or solo participant wins. At timeout the highest surviving score wins, with a draw for equal leaders. The nine animated bots follow fixed road patrols. Difficulty changes their speed and pulse interval. Full navigation and multiplayer are pending.

- [Development plan](docs/ROADMAP.md)
- Session checks on Node 22.6+ or 24, run `node --experimental-strip-types --test tests/session.test.mjs`.
