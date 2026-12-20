# AgriSense AI v3
Serve with python3 -m http.server 8000 -d dist and visit http://localhost:8000.
Use Node.js 22+ to run node qa.cjs and node validation/score.cjs from this folder.
No API key is needed. Weather queries send coordinates to Open-Meteo. Field notes stay local.
The four-language chat matches six topics against expressions and responds using local data and templates. It does not use a generative language model.
Hourly fixtures for Bengaluru and Kolar are from Open-Meteo (https://open-meteo.com, CC BY 4.0). They are weather model outputs, not sensor observations.
The test uses noon IST on 20 December 2026, a 28-day chronological holdout and the preceding 63 training pairs per site.
It recomputes MAE and Brier scores from the exported row structure, verifies invariance when future records are removed, and rejects missing temperature history.
The field application trains using the most recent available hour. Results change as time advances. The two example datasets are for reproduction only.
See the Predictions panel for methods and baseline definitions. The rain target is accumulated precipitation of at least 1 mm in 24 hours. No hardware, field validation, cloud account or disease diagnostic model is included.
