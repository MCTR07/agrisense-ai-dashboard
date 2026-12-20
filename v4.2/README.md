# AgriSense AI v4.2 • Tomato field lab

Run `node build.mjs` with Node 22+, tar and internet access, then `python3 -m http.server 8000 -d dist`. Open http://localhost:8000. The public demo stores your profile and entries in the current browser. It has no account sync. The build verifies external runtimes and leaf model against the v4.2 release hashes.

## Features and limits

- Guided chat supports six topics in four languages. Generative mode runs Qwen2.5-0.5B-Instruct with Transformers.js in a worker after an optional download (roughly 520 MB plus runtime). Use Wi-Fi and a device with sufficient memory. Review every response. The small model can hallucinate and language quality varies. Speech features depend on the browser and may use its speech provider. Remembering conversations is opt-in.
- Photos stay in the browser. Leaf screening uses the 10-class EfficientNetV2B0 model listed in dist/engine/README.txt. It presumes the input is a tomato leaf. The 0.70 display threshold is a UI heuristic only. No independent field evaluation has been conducted.
- Open-Meteo provides modeled weather data (CC BY 4.0, https://open-meteo.com/). Geocoding and weather calls send search terms and coordinates. The field briefing and inspection flags are illustrative. The probe isolation forest uses 20–64 previous logged readings, alongside a separate range check and robust deviation rule. Daily harvested mass is recorded without predicting seasonal yield.
- Local storage holds one plot per set of coordinates. A new save on the same IST day replaces that day's entry. Download CSV records before erasing data. Field records from older versions are separate.
- Crop information sources include TNAU and University of Minnesota Extension, linked in guided answers. No chemicals, automatic watering, or diagnoses should be based on the app.

## Checks

Run `node tests-chat.cjs`, `node qa.cjs` and `node validation/score.cjs` with Node 22+. The two Open-Meteo fixtures for Bengaluru and Kolar reproduce noon IST on 20 December 2026. Each model uses 63 training pairs, 28 held-out outcomes and a final refit on 91 pairs. Lower MAE or Brier score is better. The scripts recalculate losses from CSV row values, check removal of future data and missing-input behavior, and exercise the anomaly check on synthetic probe data. Forest interpretation replaces one feature with its historical mean while keeping the other five unchanged. These are model-to-model comparisons, not sensor accuracy.
