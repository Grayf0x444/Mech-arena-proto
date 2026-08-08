# Mech-arena-proto
Mech doom clone

First-person arena mech shooter. No build step, no bundler — Three.js is vendored
locally in `/lib`. Serve the repo root with any static file server and open
`index.html`, e.g.:

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000/`.

**Status: Milestone 1 ("Feel").** Arena geometry, movement, boost, the beam gun,
and the diegetic HUD are implemented. No bots, no other weapons yet — see
`src/config.js` for every tuning constant and the design doc for the full
milestone roadmap.
