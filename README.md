**STR Yield Predictor**

Lightweight Node.js service that scans counties/regions to identify markets where short-term rental (STR) yields may diverge positively from local housing fundamentals. The service combines tourism signals (visitor counts, flight arrivals) with housing metrics (median value, vacancy, permits) to compute a divergence score.

**Repository layout**
- `src/app.js` — Express server bootstrap
- `src/routes/predictRoutes.js` — public API routes
- `src/controllers/predictController.js` — request orchestration
- `src/services/` — external data integrations and scan runner (`housingService`, `tourismService`, `csvService`)
- `src/config/constants.js` — config values read from `.env`
- `src/utils/mathUtils.js` — divergence scoring logic
- `data/locations.csv` — optional location directory (id,name,zip)
- `data/historical_scans.csv` — output of `runAndLogGlobalScan`

Key goals:
- Provide a pluggable pipeline for public data (Census, HUD, NPS, Aviationstack)
- Keep safe defaults and fallbacks so local development works without API keys
- Allow bulk scans (cron-style) and per-location scoring

Getting started
1. Copy `.env.example` to `.env` and fill required keys:

```env
PORT=3000
CENSUS_API_KEY=your_census_key
HUD_API_KEY=your_hud_key
NPS_API_KEY=your_nps_key
FLIGHT_API_KEY=your_aviationstack_key
FLIGHT_API_BASE=http://api.aviationstack.com/v1
DEFAULT_AIRPORT_IATA=JFK
LOCATION_CSV_PATH=./data/locations.csv
```

2. Install dependencies:

```bash
npm install
```

3. Run the server (development):

```bash
npm start
```

4. Endpoints to test
- `GET /api/top-100` — runs a scan (uses `data/locations.csv` if present, otherwise a synthetic directory) and returns top results.
- `GET /api/score/:location` — per-location score; add `?debug=true` to include raw `housing` and `tourism` payloads.

Example:

```bash
curl http://localhost:3000/api/top-100
curl "http://localhost:3000/api/score/US-WY-039?debug=true"
```

Configuration and data sources
- `data/locations.csv`: optional CSV with header `id,name,zip`. If present the scanner will use it. See `data/locations.csv` for a sample.
- Census (ACS5): `src/services/housingService.js` implements a simple FIPS mapping for `locationId` formatted as `US-<ST>-<CCC>` and fetches ACS variables for median value and vacancy when `CENSUS_API_KEY` is set.
- HUD: permit/affordable housing integration is not yet wired — choose a HUD dataset (e.g., CPD, FMR, or other HUDUser tables) and the code can be extended to call relevant endpoints using `HUD_API_KEY`.
- Tourism: `src/services/tourismService.js` calls Aviationstack for flight records when `FLIGHT_API_KEY` is set. NPS visitor data remains simulated and can be implemented if you provide desired NPS endpoints/queries.

Operation & testing
- Run the standalone scan and append to CSV:

```bash
npm run cron-scan
```

- Inspect `data/historical_scans.csv` to see appended scan results.
- Use `?debug=true` to examine raw service outputs for a location and check logs for external API activity.

Development notes
- The project uses plain `axios` for HTTP calls; timeouts and basic error handling are implemented.
- The scoring logic is in `src/utils/mathUtils.js`; adjust weights in `src/config/constants.js`.
- For reliable production scans, add retries/exponential backoff and persistent rate-limit handling for public APIs.

Security
- Do not commit `.env` or secrets. Use `.env.example` to document required variables; `.env` is ignored in `.gitignore`.
- For CI or deployments, store secrets in GitHub Actions/Cloud provider secrets.

Contributing
- Open PRs against `main` with tests where appropriate. Add small, focused commits and describe why changes are made.

Next steps you may want me to implement
- Wire HUD permit and affordable housing datasets into `fetchHousingData` (requires chosen HUD dataset).
- Map `locationId` → nearest airport for more relevant flight queries.
- Add unit tests and a lightweight CI workflow.

License
- Add a `LICENSE` file to indicate the project's license (MIT recommended).

---
Updated and expanded README.
