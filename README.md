# AgriSense AI v2 · Field Weather

A tomato-growing dashboard for India. Search by town, select GPS with permission, or enter coordinates. The default area is Bengaluru.

## Run locally

```sh
git clone --branch v2 --single-branch https://github.com/MCTR07/agrisense-ai-dashboard.git
cd agrisense-ai-dashboard
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). No build step or API key is required. Use HTTPS or localhost for GPS.

## What to try

- Search for Kolar, Karnataka and check the coordinates and IST timestamp.
- Review the seven-day forecast, wind, air humidity, rain, soil moisture by depth and surface temperature.
- Select 7, 14 or 30 completed days of rainfall. Choose a bar for the daily summary. CSV includes the selected history and seven forecast days.
- Save a plot name, tomato stage, rain reading, probe index and notes. Reload to check persistence. Each location has one editable record per IST day.
- Open **3D demo** for the original simulated dashboard.

## Data and privacy

[Open-Meteo](https://open-meteo.com/) supplies weather model estimates and forecasts under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Search uses Open-Meteo geocoding with GeoNames. The dashboard queries the service on load, on location change and every 30 minutes while open. If refresh fails, check the saved timestamp. The bundled Bengaluru snapshot is dated 20 December 2026. IMD links open official reports for manual comparison.

Search terms and selected coordinates go to the data provider. Browser storage holds the latest response, area and field entries. Clearing browser data removes saved entries. CSV exports include coordinates and manual measurements. Notes and plot names stay in the browser.

The field checks use illustrative rules. No trained model, ESP32 feed, automated irrigation or cloud account is connected. Modelled soil water content and the manual probe index are different quantities.
