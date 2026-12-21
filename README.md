# FORSAKEN
Browser-based industrial FPS in development, currently single-player training prototype V0.5.15.
- [V0.7.0 beta · завод](https://alloff21.github.io/forsaken/beta.html) · [Изменения и проверка](docs/BETA.md)
- [Полигон V0.6.9a](https://alloff21.github.io/forsaken/range.html) · [Экипировка, движения и управление](docs/RANGE.md)
- [Полигон V0.6.2](https://alloff21.github.io/forsaken/study.html) · [Управление и модели](docs/STUDY.md)
- [V0.5.15 · управление, скриншоты и проверки](docs/V0.5.15.md)
- [Play](https://alloff21.github.io/forsaken/)
- [Agent instructions](AGENTS.md)
- [Development handoff / latest user feedback](docs/HANDOFF.md)
- [Asset sources](docs/ASSETS.md)
- [Security review log](docs/SECURITY.md)

Local setup: `npm install --ignore-scripts`, `npm run assets`, `npm run dev`. Production check: `npm run build` and `npm audit --audit-level=high`. Assets are fetched at build time and hosted locally. V0.5.15 includes free exploration, team sizes from 1v1 to 5v5 and free-for-all training. Training rounds start after a three-second countdown, last one, three, five (default) or ten minutes and report scores, time and distance. Hold the left mouse button to send pulses. Each participant starts with 100 HP. Zone damage ranges from 15 to 100. Fallen figures stay until restart. A victory holds the scene for ten seconds before results. The last team or solo participant wins. At timeout the highest surviving score wins, with a draw for equal leaders. Bots navigate the yard, four buildings and two designated vertical routes. Difficulty changes movement, response, pulse cadence and accuracy. Five squad orders and 18 original pulse loadouts are available. Multiplayer is pending.

- [Development plan](docs/ROADMAP.md)
- Session checks on Node 22.6+ or 24, run `npm test`.
