# FORSAKEN
Browser-based industrial FPS in development, currently environment-art prototype V0.2.16.
- [Play](https://alloff21.github.io/forsaken/)
- [Agent instructions](AGENTS.md)
- [Development handoff / latest user feedback](docs/HANDOFF.md)
- [Asset sources](docs/ASSETS.md)
- [Security review log](docs/SECURITY.md)

Local setup: `npm install --ignore-scripts`, `npm run assets`, `npm run dev`. Production check: `npm run build` and `npm audit --audit-level=high`. Assets are fetched at build time and hosted locally. Current prototype has movement and environment only; bots/weapons/multiplayer not implemented.
