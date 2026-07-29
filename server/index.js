// ------------------------------------------------------------------
//  GridWise AI — Express backend
//  - POST /api/chat         -> agentic Q&A with GitHub Models (gpt-4o-mini)
//  - GET  /api/buildings    -> portfolio list
//  - GET  /api/telemetry    -> raw hourly telemetry (charts)
//  - GET  /api/anomalies    -> detected anomalies
//  - GET  /api/weather      -> 7-day forecast
//  - GET  /api/tariffs      -> utility tariffs
//  - GET  /api/devices      -> IoT device fleet
//  - POST /api/iot/action   -> direct device action
//  - GET  /api/actions      -> action log
//  - GET  /api/simulate     -> peak-shaving simulator
//  - GET  /api/health       -> health probe (includes model + token status)
// ------------------------------------------------------------------

import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import {
  buildings, tariffs, devices, actionLog,
  generateTelemetry, getAnomalies, getWeather, getHvacLogs, logAction,
} from './data.js';
import { runAgent } from './githubModels.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

const ctx = { buildings, tariffs, devices, generateTelemetry, getAnomalies, getWeather, getHvacLogs, logAction };

// ---- health ----
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    model: process.env.GITHUB_MODEL || 'openai/gpt-4o-mini',
    endpoint: process.env.GITHUB_MODELS_ENDPOINT,
    hasToken: Boolean(process.env.GITHUB_TOKEN),
    time: new Date().toISOString(),
  });
});

// ---- portfolio ----
app.get('/api/buildings', (req, res) => res.json({ buildings }));

// ---- telemetry (charts) ----
app.get('/api/telemetry', (req, res) => {
  const { buildingId, hours = 168 } = req.query;
  if (!buildingId) return res.status(400).json({ error: 'buildingId required' });
  res.json({ buildingId, rows: generateTelemetry(String(buildingId), Number(hours)) });
});

app.get('/api/anomalies', (req, res) => {
  const { buildingId } = req.query;
  if (!buildingId) return res.status(400).json({ error: 'buildingId required' });
  res.json({ buildingId, anomalies: getAnomalies(String(buildingId)) });
});

app.get('/api/weather', (req, res) => {
  const { buildingId } = req.query;
  if (!buildingId) return res.status(400).json({ error: 'buildingId required' });
  res.json(getWeather(String(buildingId)));
});

app.get('/api/tariffs', (req, res) => {
  const { buildingId } = req.query;
  if (buildingId) return res.json({ buildingId, tariff: tariffs[buildingId] });
  res.json({ tariffs });
});

app.get('/api/hvac', (req, res) => {
  const { buildingId } = req.query;
  if (!buildingId) return res.status(400).json({ error: 'buildingId required' });
  res.json({ buildingId, rows: getHvacLogs(String(buildingId)) });
});

// ---- IoT ----
app.get('/api/devices', (req, res) => {
  const { buildingId } = req.query;
  if (buildingId) return res.json({ devices: devices.filter((d) => d.buildingId === buildingId) });
  res.json({ devices });
});

app.post('/api/iot/action', (req, res) => {
  const { deviceId, kind, payload } = req.body || {};
  const dev = devices.find((d) => d.id === deviceId);
  if (!dev) return res.status(404).json({ error: 'device not found' });
  if (kind === 'thermostat') {
    dev.state = { ...dev.state, mode: payload.mode, setpointF: payload.setpointF };
  } else if (kind === 'lighting') {
    dev.state = { ...dev.state, on: payload.on, level: payload.level };
  } else {
    return res.status(400).json({ error: 'unsupported kind' });
  }
  const rec = logAction({ kind, deviceId, buildingId: dev.buildingId, zone: dev.zone, ...payload });
  res.json({ ok: true, action: rec, device: dev });
});

app.get('/api/actions', (req, res) => res.json({ actions: actionLog.slice(0, 50) }));

// ---- simulator ----
app.get('/api/simulate', (req, res) => {
  const buildingId = String(req.query.buildingId || '');
  const bld = buildings.find((b) => b.id === buildingId);
  if (!bld) return res.status(400).json({ error: 'buildingId required' });
  const hvacAdjustF    = Number(req.query.hvacAdjustF    || 0);
  const lightingCutPct = Number(req.query.lightingCutPct || 0);
  const shiftOccupancyHr = Number(req.query.shiftOccupancyHr || 0);
  const tariff = tariffs[buildingId];
  const days = 7;
  const baselineKwh = bld.baseline_kwh * 24 * days;
  const hvacSaving    = 0.012 * hvacAdjustF * baselineKwh;
  const lightingSaving = (lightingCutPct / 100) * baselineKwh * 0.18;
  const occSaving     = shiftOccupancyHr * bld.baseline_kwh * 0.6;
  const totalSavingKwh = Math.max(0, hvacSaving + lightingSaving + occSaving);
  const costSaving = totalSavingKwh * tariff.peak;
  res.json({
    buildingId,
    horizonDays: days,
    baselineKwh: Math.round(baselineKwh),
    projectedKwh: Math.round(baselineKwh - totalSavingKwh),
    savingKwh: Math.round(totalSavingKwh),
    savingPct: Math.round((totalSavingKwh / baselineKwh) * 1000) / 10,
    costSavingUsd: Math.round(costSaving * 100) / 100,
    peakShavingKw: (totalSavingKwh / (days * 8)).toFixed(1),
    assumptions: { hvacAdjustF, lightingCutPct, shiftOccupancyHr },
  });
});

// ---- chat (GitHub Models) ----
app.post('/api/chat', async (req, res) => {
  try {
    const { messages = [] } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages[] required' });
    }
    const t0 = Date.now();
    const result = await runAgent({ messages, ctx });
    res.json({ ...result, latencyMs: Date.now() - t0 });
  } catch (e) {
    console.error('chat error:', e);
    res.status(500).json({ error: e.message });
  }
});

// ---- 404 ----
app.use((req, res) => res.status(404).json({ error: 'not found', path: req.path }));

const PORT = Number(process.env.PORT || 5050);
app.listen(PORT, () => {
  console.log(`\n  GridWise AI server listening on http://localhost:${PORT}`);
  console.log(`  Model:        ${process.env.GITHUB_MODEL || 'openai/gpt-4o-mini'}`);
  console.log(`  Token loaded: ${Boolean(process.env.GITHUB_TOKEN) ? 'yes' : 'NO — edit .env'}\n`);
});
