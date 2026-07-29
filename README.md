# GridWise AI — Building Energy Copilot

A prototype commercial real-estate energy copilot that lets facility managers and
sustainability directors ask natural-language questions, run peak-shaving
simulations, and trigger IoT actions across a portfolio of buildings.

> **Stack:** React 18 + TailwindCSS (light theme — golden · white · red) on the
> frontend, Node 18 + Express on the backend, and **GitHub Models**
> (`openai/gpt-4o-mini`) as the LLM provider with full **function-calling**.

---

## Quick start — **2 commands**

```bash
# 1. Install everything (root + server + client)
npm install

# 2. Run the app (server on :5050, client on :5173)
npm start
```

Then open **http://localhost:5173** in your browser.

---

## One-time setup

1. Get a GitHub Personal Access Token at
   <https://github.com/settings/tokens> (classic token, no special scopes
   required — `models:read` is implicit for your own account).
2. Open `.env` at the project root and **paste your token** into the
   `GITHUB_TOKEN` value.
3. (Optional) Change the model name to any other GitHub Models model
   (`openai/gpt-4o`, `meta-llama/llama-3.1-405b-instruct`, etc).

```dotenv
GITHUB_TOKEN="github_pat_…paste your token…"
GITHUB_MODELS_ENDPOINT=https://models.github.ai/inference/chat/completions
GITHUB_MODEL=openai/gpt-4o-mini
PORT=5050
```

> The `.env` file at the repo root is loaded by both the server and any other
> tooling — you only ever need to manage one file.

---

## What's inside

```
gridwise-ai/
├── package.json          # root — postinstall wires both sub-projects
├── .env                  # your GitHub token lives here
├── server/               # Node 18 + Express + GitHub Models agent
│   ├── data.js           # 4 mock buildings, 16 IoT devices, telemetry generator
│   ├── githubModels.js   # agentic loop with 9 function-calling tools
│   └── index.js          # REST API + /api/chat endpoint
└── client/               # React 18 + Vite + Tailwind
    └── src/
        ├── components/
        │   ├── Dashboard.jsx       # KPIs, charts, anomalies, weather
        │   ├── Telemetry.jsx       # 24h-7d charts, HVAC log, anomaly list
        │   ├── LoadSimulator.jsx   # interactive peak-shaving sliders
        │   ├── IoTController.jsx   # direct thermostat & lighting control
        │   ├── Chatbot.jsx         # floating AI panel with tool-call badges
        │   ├── Sidebar.jsx         # navigation + portfolio switcher
        │   └── TopBar.jsx          # context bar + quick actions
        └── context/
            ├── PortfolioContext.jsx
            └── ChatContext.jsx
```

---

## Features (mapped to the problem statement)

| Requirement | Where it lives |
|---|---|
| **Telemetry & Anomaly Exploration** — "Why did energy usage spike by 25% at the Chicago DC this weekend?" | `Chatbot.jsx` calls `get_building_telemetry` + `get_anomalies` + `get_hvac_logs` tools. The Telemetry page also shows the 7-day chart with anomaly windows highlighted in red. |
| **Predictive Energy Load & Peak-Shaving Simulator** | `LoadSimulator.jsx` lets you slide HVAC setpoint relaxation (°F), lighting cut (%), and occupancy shift (h). It calls `/api/simulate` and overlays the 7-day weather forecast. |
| **Direct IoT Action Triggers** — "Set all non-critical floor temperatures to eco-mode between 8 PM and 6 AM" | `IoTController.jsx` for direct controls, plus the chatbot calls `set_thermostat` / `set_lighting` for natural-language commands. Every action is logged. |

---

## How the chatbot works

The backend exposes a single `POST /api/chat` endpoint that takes the
conversation history and runs an **agentic loop** against GitHub Models:

1. Send the system prompt + history to `gpt-4o-mini` with 9 tool definitions.
2. If the model returns `tool_calls`, execute them against the mock data
   layer (telemetry, anomalies, weather, IoT device state).
3. Append the tool results and loop until the model emits a final assistant
   message (max 6 iterations to keep latency bounded).

The frontend then renders the reply along with **tool-call badges** so the
user can see exactly which tools the AI invoked.

### Available tools

| Tool | Purpose |
|---|---|
| `get_building_telemetry` | Hourly kWh / °F / occupancy / HVAC runtime |
| `get_anomalies` | Detected spikes with reasons |
| `get_weather_forecast` | 7-day forecast with cooling-load factor |
| `get_utility_tariff` | Peak / off-peak / weekend rates |
| `get_hvac_logs` | Last 24h HVAC runtime + setpoints |
| `list_iot_devices` | All devices or by building |
| `set_thermostat` | Set mode + setpoint (eco = 78°F cool) |
| `set_lighting` | On/off + dim level |
| `simulate_load` | Run a 7-day peak-shaving scenario |

---

## Design system

- **Theme:** light — `gold` (primary), `ink` (neutral), `crimson` (alerts)
- **Type:** Inter (body) + Plus Jakarta Sans (display headings)
- **Components:** cards with soft shadow, rounded-2xl, golden ring focus
- **Color tokens:** defined in `client/tailwind.config.js`

---

## Troubleshooting

- **"GITHUB_TOKEN is not set"** — you haven't pasted your token into `.env`
  at the project root.
- **401 from GitHub Models** — your token is invalid or expired. Generate a new
  one at <https://github.com/settings/tokens>.
- **Port 5050 in use** — change `PORT=5050` in `.env` to something else and
  update the Vite proxy in `client/vite.config.js` to match.
- **Client can't reach server** — make sure the backend is running on
  `http://localhost:5050` (Vite proxies `/api/*` to it).

---

## License

MIT — built as a prototype for the GridWise AI problem statement.
