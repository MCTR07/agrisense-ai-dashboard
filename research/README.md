# AgriSense V5 · Karnataka weather benchmark

A retrospective research branch of the v4.2 dashboard. This folder is self-contained. No change to the main application, production deployment or physical station is required.

**Open the dashboard** by downloading this branch as a ZIP, extracting it and opening research/index.html in a browser. It works offline. Use the experiment, target and breakdown selectors. The GitHub file view displays HTML source.

## What the results mean

12 Karnataka grid points, 2016–2025, 43,836 grid-days. Daily maximum air temperature in °C and daily precipitation ≥1 mm. Lower MAE and Brier score are better. Data are gridded reanalysis. This is a retrospective next-day benchmark. It does not evaluate an operational weather service, a rain plate or farm outcomes.

| Experiment | Grid-days per target | Temperature MAE | Rain Brier |
|---|---:|---:|---:|
| Local, expanding 2023–25 | 13,152 | Ridge 0.82937 | Logistic 0.11777 |
| Held-out grid, 2025 | 4,380 | Ridge 0.81503 | Boost 0.11662 |

The 2025 transfer experiment reuses the same dates as the local 2025 fold. Do not add those rows as independent evidence. Each target grid contributes its own lagged observations, never training rows for its transfer fold. A station with no history is a different task.

## Reproduce

Run from this folder using Python 3.12, curl, and optionally Node 22+.

```sh
python -m venv .venv
# Windows PowerShell activation: .venv\Scripts\Activate.ps1
# macOS or Linux activation: source .venv/bin/activate
python -m pip install -r requirements.txt
python fetch.py
python verify_snapshot.py
python benchmark.py
python paired.py
python ablation.py
python dashboard.py
python -m unittest -v
node check-dashboard.cjs
```

The separate research bundle includes data/ and results/ for offline replication. The fetch step reuses existing raw files. GitHub stores snapshot.json with request URLs, grid coordinates and SHA-256 hashes of the normalized daily fields. If the API revises its history, preserve the changed manifest and label the run separately. A failed download can be retried. The benchmark uses up to four workers. Regeneration overwrites local results and index.html.

## Protocol

Each target day uses only preceding daily weather. For maximum temperature, minimum temperature, precipitation (log1p) and maximum wind speed, use lags 1/2/7 and means over the previous 7/28 days plus annual sine and cosine. Local training starts after the first 28 days and expands through December of the preceding year. Transfer fits on the other 11 grids through 2024. All learners refit independently. The climate baseline pools training grids in transfer. The split and model choices are exploratory, not preregistered.

Compare yesterday, rolling 7/28-day median or event frequency, calendar-month historical median or frequency, ridge/logistic regression, random forest and histogram gradient boosting. Model settings are in benchmark.py. The scoring scripts include seasonal breakdowns, calibration bins, a diagnostic 0.5 threshold, ablations and paired uncertainty. Do not interpret 0.5 as an irrigation recommendation.

- results/inputs.csv contains the normalized weather and results/daily.csv the targets and predictions.
- published/ holds reference summary CSVs. In scores.csv, linear means ridge or logistic. In paired.csv, gain is reference loss minus candidate loss. Resample all sites together by target date with circular blocks of 7, 14 and 28 days and 2,000 draws. These are pointwise descriptive intervals conditional on fitted forecasts.
- ablation.csv gives fold losses by feature family. Weight by n when pooling. The full model reproduces the primary scores.
- Diagnostics include MAE alternatives, wet/dry losses and threshold errors. Sparse bins require caution.

## Collaborate

The owner can invite teammates at https://github.com/MCTR07/agrisense-ai-dashboard/settings/access . Invitations grant repository-level access. Accept the invitation before pushing. Each teammate should choose a unique branch and open a pull request with base **research/v5-karnataka-10y**.

```sh
git clone --branch research/v5-karnataka-10y https://github.com/MCTR07/agrisense-ai-dashboard.git
cd agrisense-ai-dashboard
git switch -c team/yourname-task
# Edit, run checks, then stage only the intended files.
git add research/README.md
git commit -m "Document independent replication"
git push -u origin HEAD
```

Suggested independent tasks: verify input provenance, audit dates and leakage, rerun scores and plots, or design field validation. Report the commit, environment, snapshot comparison, tests and changed assumptions. Never commit secrets or identifiable farmer data. Do not change the benchmark after looking at test outcomes without labelling a new exploratory experiment.

## Attribution

Weather data via [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). ERA5 from ECMWF / Copernicus Climate Change Service. Contains modified Copernicus Climate Change Service information (2016–2025). Daily series were subset, transformed into features and evaluated by the project. Neither the European Commission nor ECMWF is responsible for this use. ERA5 reference: https://doi.org/10.1002/qj.3803 .
