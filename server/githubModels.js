// ------------------------------------------------------------------
//  GitHub Models client — calls the OpenAI-compatible chat completions
//  endpoint at https://models.github.ai/inference/chat/completions
//
//  Docs: https://docs.github.com/en/github-models
// ------------------------------------------------------------------

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env from project root (parent of /server) so users only have to
// drop ONE .env file at the repo root.
function loadEnv() {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  const text = fs.readFileSync(envPath, 'utf8');
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/i);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(m[1] in process.env)) process.env[m[1]] = v;
  }
}
loadEnv();

const ENDPOINT = process.env.GITHUB_MODELS_ENDPOINT || 'https://models.github.ai/inference/chat/completions';
const MODEL    = process.env.GITHUB_MODEL || 'openai/gpt-4o-mini';

function buildSystemPrompt() {
  return `You are GridWise AI, the on-call energy copilot for a commercial real-estate portfolio operator.
You help facility managers and sustainability directors understand and act on energy data across their buildings.

You can call the provided tools to fetch live telemetry, anomaly explanations, weather forecasts,
utility tariffs, HVAC logs and to trigger IoT actions (set thermostats, dim lights, switch to eco-mode).

The portfolio includes bld-blr-tc (Bengaluru Tech Campus), an India enterprise site. get_utility_tariff
for that building returns an extra "grid" object with India-specific grid/regulatory concepts — use them
when relevant instead of defaulting to US framing:
- DISCOM (distribution company, e.g. BESCOM) and the SLDC → SRLDC → Grid-India (POSOCO/NLDC) load-despatch hierarchy.
- ToD (Time-of-Day) tariff slabs in ₹/kWh (peak / normal / off-peak), distinct from the flat peak/off-peak framing used for US buildings.
- Contract demand (kVA) and power-factor penalty/incentive thresholds.
- Grid frequency band (nominal 50 Hz, IEGC band ~49.90–50.05 Hz) and DG-backup behavior during outages/voltage dips.
- Renewable Purchase Obligation (RPO) target %, and the CEA CO2 baseline grid emission factor (kgCO2/kWh) for carbon accounting.
Always state amounts for this building in ₹ (INR) when discussing its tariff/grid block, not $. Note that these
regulatory figures are illustrative/representative for this demo, not a live feed, if asked how current they are.

When you answer:
- Be specific: name the building, the zone, the kWh / temperature / cost numbers.
- Quantify the impact: % delta, $/month saved, kWh avoided, peak-shaving kW.
- For commands like "set all non-critical floors to eco-mode 8pm-6am", call the IoT tool once
  per matching device and report a summary.
- After any IoT action, confirm with a short success message that includes a row of what changed.
- Keep replies under 180 words unless the user explicitly asks for detail.
- Use light markdown (bullets, **bold**, short tables) for readability.`;
}

export function buildTools() {
  return [
    {
      type: 'function',
      function: {
        name: 'get_building_telemetry',
        description: 'Return hourly kWh / temperature / occupancy / HVAC runtime for a building over the last N hours.',
        parameters: {
          type: 'object',
          properties: {
            buildingId: { type: 'string', description: 'Building ID, e.g. bld-chi-dc' },
            hours:      { type: 'number', description: 'Lookback window in hours (default 168 = 7 days)' },
          },
          required: ['buildingId'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'get_anomalies',
        description: 'Return detected anomalies (spikes, unusual HVAC runtime, off-hours load) for a building.',
        parameters: {
          type: 'object',
          properties: { buildingId: { type: 'string' } },
          required: ['buildingId'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'get_weather_forecast',
        description: 'Return a 7-day weather forecast for a building, including cooling-load factor.',
        parameters: {
          type: 'object',
          properties: { buildingId: { type: 'string' } },
          required: ['buildingId'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'get_utility_tariff',
        description: 'Return utility tariff (peak / off-peak / weekend) and peak-hour window for a building.',
        parameters: {
          type: 'object',
          properties: { buildingId: { type: 'string' } },
          required: ['buildingId'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'get_hvac_logs',
        description: 'Return last-24-hour HVAC runtime / setpoint / mode logs for a building.',
        parameters: {
          type: 'object',
          properties: { buildingId: { type: 'string' } },
          required: ['buildingId'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'list_iot_devices',
        description: 'List IoT devices (thermostats, lighting) for a building or the whole portfolio.',
        parameters: {
          type: 'object',
          properties: {
            buildingId: { type: 'string', description: 'Optional — omit for all buildings' },
          },
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'set_thermostat',
        description: 'Set a thermostat to a new mode / setpoint (eco-mode = setpointF 78 cool / 65 heat).',
        parameters: {
          type: 'object',
          properties: {
            deviceId:  { type: 'string' },
            setpointF: { type: 'number' },
            mode:      { type: 'string', enum: ['cool', 'heat', 'auto', 'eco', 'off'] },
          },
          required: ['deviceId', 'setpointF', 'mode'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'set_lighting',
        description: 'Set a lighting device on/off and dim level (0-100).',
        parameters: {
          type: 'object',
          properties: {
            deviceId: { type: 'string' },
            on:       { type: 'boolean' },
            level:    { type: 'number', minimum: 0, maximum: 100 },
          },
          required: ['deviceId', 'on', 'level'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'simulate_load',
        description: 'Run a predictive energy-load + peak-shaving simulation with given assumptions.',
        parameters: {
          type: 'object',
          properties: {
            buildingId:     { type: 'string' },
            hvacAdjustF:    { type: 'number', description: 'Delta °F applied to setpoints (e.g. +4 = less cooling)' },
            lightingCutPct: { type: 'number', description: '0-100 percent lighting reduction during peak hours' },
            shiftOccupancyHr: { type: 'number', description: 'Hours to shift occupancy load off-peak (e.g. 2)' },
          },
          required: ['buildingId'],
        },
      },
    },
  ];
}

// Execute a single tool call against our mock data layer.
export async function executeTool(name, args, ctx) {
  const { buildings, tariffs, devices, generateTelemetry, getAnomalies, getWeather, getHvacLogs, logAction } = ctx;
  switch (name) {
    case 'get_building_telemetry':
      return { buildingId: args.buildingId, rows: generateTelemetry(args.buildingId, args.hours || 168) };
    case 'get_anomalies':
      return { buildingId: args.buildingId, anomalies: getAnomalies(args.buildingId) };
    case 'get_weather_forecast':
      return getWeather(args.buildingId);
    case 'get_utility_tariff':
      return { buildingId: args.buildingId, tariff: tariffs[args.buildingId] };
    case 'get_hvac_logs':
      return { buildingId: args.buildingId, rows: getHvacLogs(args.buildingId) };
    case 'list_iot_devices':
      return {
        devices: args.buildingId ? devices.filter((d) => d.buildingId === args.buildingId) : devices,
      };
    case 'set_thermostat': {
      const dev = devices.find((d) => d.id === args.deviceId);
      if (!dev) return { error: `Device ${args.deviceId} not found` };
      dev.state = { ...dev.state, mode: args.mode, setpointF: args.setpointF };
      const rec = logAction({ kind: 'thermostat', deviceId: dev.id, buildingId: dev.buildingId, zone: dev.zone, ...args });
      return { ok: true, action: rec };
    }
    case 'set_lighting': {
      const dev = devices.find((d) => d.id === args.deviceId);
      if (!dev) return { error: `Device ${args.deviceId} not found` };
      dev.state = { ...dev.state, on: args.on, level: args.level };
      const rec = logAction({ kind: 'lighting', deviceId: dev.id, buildingId: dev.buildingId, zone: dev.zone, ...args });
      return { ok: true, action: rec };
    }
    case 'simulate_load': {
      const bld = buildings.find((b) => b.id === args.buildingId);
      if (!bld) return { error: 'building not found' };
      const tariff = tariffs[args.buildingId];
      const days = 7;
      const baselineKwh = bld.baseline_kwh * 24 * days;
      const hvacSaving = 0.012 * (args.hvacAdjustF || 0) * baselineKwh;       // ~1.2% per °F
      const lightingSaving = ((args.lightingCutPct || 0) / 100) * baselineKwh * 0.18;
      const occSaving = (args.shiftOccupancyHr || 0) * bld.baseline_kwh * 0.6;
      const totalSavingKwh = Math.max(0, hvacSaving + lightingSaving + occSaving);
      const costSaving = totalSavingKwh * tariff.peak;
      const peakShavingKw = (totalSavingKwh / (days * 8)).toFixed(1);
      return {
        buildingId: args.buildingId,
        horizonDays: days,
        baselineKwh: Math.round(baselineKwh),
        projectedKwh: Math.round(baselineKwh - totalSavingKwh),
        savingKwh: Math.round(totalSavingKwh),
        savingPct: Math.round((totalSavingKwh / baselineKwh) * 1000) / 10,
        costSavingUsd: Math.round(costSaving * 100) / 100,
        peakShavingKw,
        assumptions: args,
      };
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// Run an agentic loop: send the conversation to GitHub Models, execute any
// tool_calls, append tool results, and repeat until we get a final assistant
// message (or hit max iterations).
export async function runAgent({ messages, ctx, maxIter = 6 }) {
  if (!process.env.GITHUB_TOKEN) {
    throw new Error('GITHUB_TOKEN is not set. Edit the .env file at the project root.');
  }
  const system = { role: 'system', content: buildSystemPrompt() };
  const conversation = [system, ...messages];
  const tools = buildTools();
  const actionsTaken = [];

  for (let i = 0; i < maxIter; i++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        'X-GitHub-Api-Version': '2024-12-01',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: conversation,
        tools,
        temperature: 0.4,
        max_tokens: 900,
      }),
    });

    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`GitHub Models API ${res.status}: ${errTxt.slice(0, 400)}`);
    }
    const data = await res.json();
    const msg = data.choices?.[0]?.message;
    if (!msg) throw new Error('Empty response from GitHub Models');

    // If the model wants to call tools, do so.
    if (msg.tool_calls && msg.tool_calls.length) {
      conversation.push(msg);
      for (const call of msg.tool_calls) {
        let args = {};
        try { args = JSON.parse(call.function.arguments || '{}'); } catch {}
        let result;
        try {
          result = await executeTool(call.function.name, args, ctx);
        } catch (e) {
          result = { error: e.message };
        }
        actionsTaken.push({ tool: call.function.name, args, result });
        conversation.push({
          role: 'tool',
          tool_call_id: call.id,
          name: call.function.name,
          content: JSON.stringify(result).slice(0, 6000),
        });
      }
      continue; // let the model re-respond with the tool results
    }

    // Final assistant message — done.
    return {
      reply: msg.content || '',
      model: data.model || MODEL,
      actions: actionsTaken,
    };
  }
  return { reply: 'I reached my tool-call budget without a final answer. Please rephrase.', actions: actionsTaken };
}
