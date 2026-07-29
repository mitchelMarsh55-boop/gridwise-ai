// ------------------------------------------------------------------
//  Mock building portfolio data for the GridWise AI prototype.
//  In a real deployment this would come from IoT / BMS integrations.
// ------------------------------------------------------------------

export const buildings = [
  {
    id: 'bld-chi-dc',
    name: 'Chicago Distribution Center',
    short: 'Chicago DC',
    city: 'Chicago, IL',
    sqft: 248000,
    type: 'Distribution',
    hvac: 'Rooftop Units x 14',
    timezone: 'America/Chicago',
    baseline_kwh: 18450,
  },
  {
    id: 'bld-nyc-hq',
    name: 'New York HQ Tower',
    short: 'NYC HQ',
    city: 'New York, NY',
    sqft: 412000,
    type: 'Office',
    hvac: 'Central Chilled Water Plant',
    timezone: 'America/New_York',
    baseline_kwh: 32100,
  },
  {
    id: 'bld-lax-wh',
    name: 'Los Angeles Logistics Hub',
    short: 'LA Hub',
    city: 'Los Angeles, CA',
    sqft: 195000,
    type: 'Warehouse',
    hvac: 'VRF + Evaporative Coolers',
    timezone: 'America/Los_Angeles',
    baseline_kwh: 14800,
  },
  {
    id: 'bld-aus-rd',
    name: 'Austin R&D Campus',
    short: 'Austin R&D',
    city: 'Austin, TX',
    sqft: 156000,
    type: 'Lab / R&D',
    hvac: 'Dedicated Outdoor Air System',
    timezone: 'America/Chicago',
    baseline_kwh: 21200,
  },
  {
    id: 'bld-blr-tc',
    name: 'Bengaluru Tech Campus',
    short: 'Bengaluru TC',
    city: 'Bengaluru, KA',
    sqft: 287000,
    type: 'Office / Data Hall',
    hvac: 'VRF + Chilled Water Plant, DG Backup 2 x 1500kVA',
    timezone: 'Asia/Kolkata',
    baseline_kwh: 26400,
  },
];

// Utility tariff (USD / kWh) — peak / off-peak / weekend.
// `peak` / `offPeak` / `weekend` stay in USD-equivalent so the existing
// simulator math and $-denominated UI keep working unmodified. Buildings
// outside the US carry an extra `grid` block with the real local-currency
// and regulatory figures so the chatbot can talk about them accurately.
export const tariffs = {
  'bld-chi-dc': { peak: 0.182, offPeak: 0.078, weekend: 0.062, peakHours: '12pm-8pm' },
  'bld-nyc-hq': { peak: 0.214, offPeak: 0.094, weekend: 0.071, peakHours: '11am-7pm' },
  'bld-lax-wh': { peak: 0.198, offPeak: 0.082, weekend: 0.066, peakHours: '1pm-9pm' },
  'bld-aus-rd': { peak: 0.158, offPeak: 0.069, weekend: 0.054, peakHours: '2pm-8pm' },
  // Bengaluru Tech Campus — figures below are illustrative/representative
  // of India's DISCOM Time-of-Day (ToD) tariff structure, not a live feed.
  'bld-blr-tc': {
    // USD-equivalent (~₹83/$1) so LoadSimulator's $-math still works.
    peak: 0.145,     // ToD peak slab
    offPeak: 0.072,  // ToD off-peak / night slab
    weekend: 0.065,
    peakHours: '6pm-10pm',
    grid: {
      country: 'India',
      state: 'Karnataka',
      discom: 'BESCOM (Bangalore Electricity Supply Company Ltd.)',
      loadDespatchCentre: 'Karnataka SLDC → SRLDC → Grid-India (POSOCO/NLDC)',
      currency: 'INR',
      todWindow: '6pm-10pm',
      todSlabsInrPerKwh: {
        peak: 11.9,      // 6pm-10pm, per KERC ToD order — surcharge slab
        normal: 8.1,      // 6am-6pm & 10pm-10pm-ish "normal" hours
        offPeak: 5.6,     // 10pm-6am — rebate slab
      },
      contractDemandKVA: 3500,
      powerFactorPenaltyBelow: 0.90,   // DISCOM penalty threshold
      powerFactorIncentiveAbove: 0.95, // DISCOM rebate threshold
      gridFrequencyHz: { nominal: 50, bandLowHz: 49.90, bandHighHz: 50.05, label: '49.90–50.05 Hz (IEGC)' },
      rpoTargetPct: 43.33,             // FY renewable purchase obligation trajectory (illustrative)
      co2FactorKgPerKwh: 0.716,        // CEA CO2 Baseline Database, all-India grid average (illustrative)
      backupPower: 'DG backup 2 x 1500kVA for grid-outage ride-through',
      note: 'Figures are representative of Indian DISCOM/grid regulatory concepts for demo purposes, not a live regulatory feed.',
    },
  },
};

// IoT device fleet
export const devices = [
  { id: 'th-chi-01', buildingId: 'bld-chi-dc', kind: 'thermostat', zone: 'Loading Bay 1',  state: { mode: 'cool', setpointF: 68 } },
  { id: 'th-chi-02', buildingId: 'bld-chi-dc', kind: 'thermostat', zone: 'Loading Bay 2',  state: { mode: 'cool', setpointF: 70 } },
  { id: 'lt-chi-01', buildingId: 'bld-chi-dc', kind: 'lighting',   zone: 'Loading Bay 1',  state: { on: true,  level: 100 } },
  { id: 'lt-chi-02', buildingId: 'bld-chi-dc', kind: 'lighting',   zone: 'Loading Bay 2',  state: { on: false, level: 0   } },
  { id: 'th-nyc-01', buildingId: 'bld-nyc-hq', kind: 'thermostat', zone: 'Floor 12',       state: { mode: 'cool', setpointF: 72 } },
  { id: 'th-nyc-02', buildingId: 'bld-nyc-hq', kind: 'thermostat', zone: 'Floor 18',       state: { mode: 'cool', setpointF: 73 } },
  { id: 'lt-nyc-01', buildingId: 'bld-nyc-hq', kind: 'lighting',   zone: 'Floor 12',       state: { on: true,  level: 80  } },
  { id: 'lt-nyc-02', buildingId: 'bld-nyc-hq', kind: 'lighting',   zone: 'Floor 18',       state: { on: true,  level: 60  } },
  { id: 'th-lax-01', buildingId: 'bld-lax-wh', kind: 'thermostat', zone: 'Aisle A',        state: { mode: 'cool', setpointF: 75 } },
  { id: 'th-lax-02', buildingId: 'bld-lax-wh', kind: 'thermostat', zone: 'Aisle B',        state: { mode: 'cool', setpointF: 74 } },
  { id: 'lt-lax-01', buildingId: 'bld-lax-wh', kind: 'lighting',   zone: 'Aisle A',        state: { on: true,  level: 70  } },
  { id: 'lt-lax-02', buildingId: 'bld-lax-wh', kind: 'lighting',   zone: 'Aisle B',        state: { on: true,  level: 70  } },
  { id: 'th-aus-01', buildingId: 'bld-aus-rd', kind: 'thermostat', zone: 'Cleanroom',      state: { mode: 'cool', setpointF: 70 } },
  { id: 'th-aus-02', buildingId: 'bld-aus-rd', kind: 'thermostat', zone: 'Lab Bay 3',      state: { mode: 'cool', setpointF: 71 } },
  { id: 'lt-aus-01', buildingId: 'bld-aus-rd', kind: 'lighting',   zone: 'Cleanroom',      state: { on: true,  level: 90  } },
  { id: 'lt-aus-02', buildingId: 'bld-aus-rd', kind: 'lighting',   zone: 'Lab Bay 3',      state: { on: true,  level: 85  } },
  { id: 'th-blr-01', buildingId: 'bld-blr-tc', kind: 'thermostat', zone: 'Tower A Floor 4',state: { mode: 'cool', setpointF: 74 } },
  { id: 'th-blr-02', buildingId: 'bld-blr-tc', kind: 'thermostat', zone: 'Data Hall',      state: { mode: 'cool', setpointF: 68 } },
  { id: 'lt-blr-01', buildingId: 'bld-blr-tc', kind: 'lighting',   zone: 'Tower A Floor 4',state: { on: true,  level: 75  } },
  { id: 'lt-blr-02', buildingId: 'bld-blr-tc', kind: 'lighting',   zone: 'Data Hall',      state: { on: true,  level: 40  } },
];

// Deterministic pseudo-random so charts look realistic but stable across reloads.
function seededRand(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// Generate 168 hours of telemetry (7 days, hourly) for a building.
export function generateTelemetry(buildingId, hours = 168) {
  const bld = buildings.find((b) => b.id === buildingId);
  if (!bld) return [];
  const rand = seededRand(buildingId.split('').reduce((a, c) => a + c.charCodeAt(0), 0));
  const out = [];
  const now = new Date();
  for (let i = hours - 1; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 3600 * 1000);
    const dow = t.getDay();
    const h = t.getHours();
    const isWeekend = dow === 0 || dow === 6;
    const isPeak = h >= 12 && h <= 20;

    // Base shape: high during business hours, low at night.
    const dayShape = Math.max(0, Math.sin(((h - 5) / 24) * Math.PI * 2)) * 0.7 + 0.3;
    const weekendMult = isWeekend ? 0.55 : 1.0;
    const noise = 0.85 + rand() * 0.3;
    const kwh = bld.baseline_kwh * dayShape * weekendMult * noise;

    // Anomaly: inject a few predictable spikes so the prototype always
    // has something interesting to show. Deterministic so the same
    // building always produces the same demo. The series is oldest-first,
    // so HIGHER `i` means MORE recent. We want recent anomalies.
    let anomalyFlag = false;
    let anomalyReason = null;
    let isAnomalyRow = false;
    if (buildingId === 'bld-chi-dc' && h >= 2 && h <= 4 && i >= hours - 18 && i < hours - 4) {
      isAnomalyRow = true;
      anomalyReason = 'Sustained overnight HVAC runtime at full load — likely door-seal failure on Loading Bay 2.';
    } else if (buildingId === 'bld-nyc-hq' && h >= 13 && h <= 16 && i >= hours - 36 && i < hours - 12) {
      isAnomalyRow = true;
      anomalyReason = 'Chilled-water plant short-cycling during heat-of-day — possible VFD misconfiguration.';
    } else if (buildingId === 'bld-lax-wh' && (h === 3 || h === 4) && i >= hours - 30 && i < hours - 6) {
      isAnomalyRow = true;
      anomalyReason = 'Refrigeration load + idle lighting at 3 AM — night-purge schedule likely disabled.';
    } else if (buildingId === 'bld-aus-rd' && h >= 14 && h <= 17 && i >= hours - 28 && i < hours - 8) {
      isAnomalyRow = true;
      anomalyReason = 'Cleanroom humidity reheat running against chilled beam — setpoint conflict.';
    } else if (buildingId === 'bld-blr-tc' && h >= 18 && h <= 20 && i >= hours - 24 && i < hours - 10) {
      isAnomalyRow = true;
      anomalyReason = 'BESCOM feeder voltage dip during evening ToD peak triggered automatic DG-backup transfer — grid frequency briefly outside the 49.90–50.05 Hz IEGC band.';
    }
    if (isAnomalyRow) {
      anomalyFlag = true;
      out.push({
        t: t.toISOString(),
        kwh: Math.round(kwh * 1.55),
        temperatureF: 78 + Math.round(rand() * 4),
        occupancy: Math.round(rand() * 6),
        hvacRuntime: 1.0,
        anomalyFlag: true,
        anomalyReason,
      });
      continue;
    }

    out.push({
      t: t.toISOString(),
      kwh: Math.round(kwh),
      temperatureF: 68 + Math.round(rand() * 8),
      occupancy: isPeak && !isWeekend ? Math.round(40 + rand() * 60) : Math.round(rand() * 8),
      hvacRuntime: Math.round((isPeak ? 0.9 : 0.35 + rand() * 0.4) * 100) / 100,
      anomalyFlag,
      anomalyReason,
    });
  }
  return out;
}

export function getAnomalies(buildingId) {
  const series = generateTelemetry(buildingId, 168);
  return series
    .filter((row) => row.anomalyFlag)
    .map((row) => ({
      timestamp: row.t,
      deltaPct: 55,
      kwh: row.kwh,
      reason: row.anomalyReason,
    }))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export function getWeather(buildingId) {
  const bld = buildings.find((b) => b.id === buildingId);
  if (!bld) return null;
  const profiles = {
    Chicago:     { hi: 84, lo: 62, cond: 'Partly Cloudy',  heat: 0.2 },
    'New York':  { hi: 81, lo: 65, cond: 'Humid',         heat: 0.15 },
    'Los Angeles':{ hi: 88, lo: 68, cond: 'Sunny',         heat: 0.35 },
    Austin:      { hi: 96, lo: 74, cond: 'Hot & Sunny',    heat: 0.55 },
    Bengaluru:   { hi: 84, lo: 66, cond: 'Warm & Humid',   heat: 0.28 },
  };
  const city = bld.city.split(',')[0];
  const p = profiles[city] || profiles.Chicago;
  return {
    city,
    forecast: Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const wobble = Math.sin(i) * 4;
      return {
        date: d.toISOString().slice(0, 10),
        highF: Math.round(p.hi + wobble),
        lowF: Math.round(p.lo + wobble / 2),
        conditions: p.cond,
        coolingLoadFactor: Math.round((p.heat + Math.sin(i) * 0.05) * 100) / 100,
      };
    }),
  };
}

export function getHvacLogs(buildingId) {
  const series = generateTelemetry(buildingId, 24);
  return series.map((row) => ({
    timestamp: row.t,
    zone: buildings.find((b) => b.id === buildingId).hvac,
    runtimeHr: row.hvacRuntime,
    setpointF: 70,
    supplyF: row.temperatureF,
    mode: row.kwh > buildings.find((b) => b.id === buildingId).baseline_kwh * 0.6 ? 'cool' : 'idle',
  }));
}

// In-memory action log
export const actionLog = [];

export function logAction(entry) {
  const record = { id: 'act-' + (actionLog.length + 1), timestamp: new Date().toISOString(), ...entry };
  actionLog.unshift(record);
  return record;
}
