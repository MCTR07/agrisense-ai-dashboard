<div align="center">
  <h1>AgriSense AI</h1>
  <p><strong>Field intelligence, made simple.</strong></p>
  <p>A crop monitoring and advisory dashboard for tomato growers.</p>
  <img src="assets/tomato-field.webp" alt="Illustration of a tomato field on a raised soil bed" width="600">
  <br><br>
  <img src="https://img.shields.io/badge/HTML5-structure-253820?style=flat-square&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-interface-253820?style=flat-square&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-vanilla-253820?style=flat-square&logo=javascript&logoColor=white" alt="JavaScript">
  <img src="https://img.shields.io/badge/Status-prototype-B8D987?style=flat-square" alt="Prototype status">
  <p><a href="#overview">Overview</a> · <a href="#features">Features</a> · <a href="#getting-started">Getting started</a> · <a href="#roadmap">Roadmap</a></p>
</div>

---

## Latest release

[AgriSense v4.2](./v4.2/) includes live weather, guided chat, optional on-device generation, leaf screening and forecast evaluation. The overview below describes the original demo at the repository root.

## Overview

AgriSense AI brings soil moisture, environmental conditions and crop growth into a single, lightweight dashboard. Built as an agricultural IoT and AI/ML community project, it explores how field observations can support more informed crop management.

> **Prototype:** All sensor readings are simulated. Advisory insights currently use example rules, not a trained AI model. Live hardware integration is planned.

## Features

| Module | What it offers |
| :--- | :--- |
| Field monitoring | Soil moisture, temperature, humidity and rainfall |
| Analytics | Interactive 7-, 14- and 30-day trend charts |
| 3D field view | Rotatable tomato plot with an alternative field artwork view |
| Crop management | Six growth stages, from nursery to harvest |
| Crop advisory | Rule-based guidance using example thresholds |
| Alerts | Example low-moisture event with acknowledgement |
| Historical data | 30 daily samples with date-range filtering |
| Workspace | Responsive navigation and locally saved preferences |

## System architecture

**Planned IoT pipeline**

```mermaid
flowchart LR
    A["Field sensors"] --> B["ESP32"]
    B --> C["Wi-Fi / backend"]
    C --> D["AgriSense dashboard"]
    D --> E["Crop insights"]
```

The current browser-based prototype implements the dashboard and simulated data layer. Sensor calibration, ESP32 communication and the backend are future integration work.

## Getting started

Clone the repository:

```bash
git clone https://github.com/MCTR07/agrisense-ai-dashboard.git
cd agrisense-ai-dashboard
```

Open `index.html` in a modern browser, or serve the folder locally:

```bash
python -m http.server 8000
```

Visit [localhost:8000](http://localhost:8000). No package installation, API key or build step is required. Python is only needed for the optional local server.

## Project structure

```text
agrisense-ai-dashboard/
├── assets/
│   └── tomato-field.webp
├── index.html
├── styles.css
├── app.js
└── README.md
```

## Technology

**Frontend** — HTML5, CSS3 and vanilla JavaScript  
**Visualization** — SVG charts and CSS 3D transforms  
**Storage** — Browser local storage for demo preferences  
**Planned hardware** — ESP32, capacitive soil moisture probe, DHT11 and tipping-bucket rain gauge

## Roadmap

- [x] Responsive field dashboard
- [x] Simulated sensor records and trend visualization
- [x] Interactive crop timeline and field model
- [x] Rule-based advisory and example alerts
- [ ] Calibrate physical sensors and integrate ESP32
- [ ] Connect a live data backend
- [ ] Evaluate predictive models using validated field data

## Academic project

New Horizon College of Engineering · Department of Artificial Intelligence and Machine Learning  
Community Project Using Innovation and Design Thinking

Built to explore practical crop monitoring for small-scale tomato growers.

---

<div align="center">
  <strong>Know your field. Grow smarter.</strong>
  <br>
  <sub>AgriSense AI · Agricultural intelligence prototype</sub>
</div>
