import { useEffect, useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { getTelemetry, getAnomalies, getHvac, getTariff } from '../api.js';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ReferenceArea } from 'recharts';
import { Activity, AlertTriangle, Search, Thermometer, Users, Cpu, DollarSign, Bot } from 'lucide-react';
import IndiaGridPanel from './IndiaGridPanel.jsx';

const HOURS_OPTS = [
  { label: '24h',  value: 24 },
  { label: '3d',   value: 72 },
  { label: '7d',   value: 168 },
];

export default function Telemetry() {
  const { selected, tariff } = usePortfolio();
  const { send, setOpen } = useChat();
  const [hours, setHours] = useState(168);
  const [rows, setRows] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [hvac, setHvac] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!selected) return;
    (async () => {
      const [t, a, h] = await Promise.all([
        getTelemetry(selected.id, hours),
        getAnomalies(selected.id),
        getHvac(selected.id),
      ]);
      setRows(t.rows);
      setAnomalies(a.anomalies);
      setHvac(h.rows);
    })();
  }, [selected, hours]);

  const chartData = useMemo(() => rows.map((r) => ({
    t: new Date(r.t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit' }),
    kwh: r.kwh,
    temp: r.temperatureF,
    occ: r.occupancy,
    hvac: Math.round(r.hvacRuntime * 100),
    isAnomaly: r.anomalyFlag,
  })), [rows]);

  const totals = useMemo(() => {
    const totalKwh = rows.reduce((s, r) => s + r.kwh, 0);
    const peak = Math.max(...rows.map((r) => r.kwh));
    const avg = rows.length ? Math.round(totalKwh / rows.length) : 0;
    return { totalKwh, peak, avg };
  }, [rows]);

  const ask = () => {
    if (!query.trim()) return;
    setOpen(true);
    send(query);
    setQuery('');
  };

  if (!selected) return null;

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-gold-700 font-bold">Telemetry</div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-ink-900">Anomaly exploration</h1>
          <p className="text-sm text-ink-500 mt-1">Inspect hourly kWh, temperature, occupancy and HVAC runtime. Ask anything in plain English.</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {HOURS_OPTS.map((h) => (
            <button
              key={h.value}
              onClick={() => setHours(h.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition
                ${hours === h.value
                  ? 'bg-gold-500 text-white border-gold-500 shadow-sm'
                  : 'bg-white text-ink-700 border-ink-200 hover:bg-ink-50'}`}
            >
              {h.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Total kWh</div>
          <div className="font-display text-2xl font-extrabold text-ink-900">{totals.totalKwh.toLocaleString()}</div>
          <div className="text-xs text-ink-500">last {hours}h</div>
        </div>
        <div className="card p-4">
          <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Peak hour</div>
          <div className="font-display text-2xl font-extrabold text-ink-900">{totals.peak.toLocaleString()}</div>
          <div className="text-xs text-ink-500">kWh in a single hour</div>
        </div>
        <div className="card p-4">
          <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Avg / hour</div>
          <div className="font-display text-2xl font-extrabold text-ink-900">{totals.avg.toLocaleString()}</div>
          <div className="text-xs text-ink-500">kWh baseline</div>
        </div>
        <div className="card p-4">
          <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Anomalies</div>
          <div className="font-display text-2xl font-extrabold text-crimson-600">{anomalies.length}</div>
          <div className="text-xs text-ink-500">flagged in window</div>
        </div>
      </div>

      {/* Search bar */}
      <div className="card p-3 flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-ink-50 border border-ink-200">
          <Search className="w-4 h-4 text-ink-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && ask()}
            placeholder={`Ask about ${selected.name} — e.g. "What drove the spike last Saturday night?"`}
            className="flex-1 bg-transparent outline-none text-sm placeholder:text-ink-500"
          />
        </div>
        <button onClick={ask} className="btn-primary">
          <Bot className="w-4 h-4" /> Ask GridWise
        </button>
      </div>

      {/* Main chart */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Energy & environment</div>
            <div className="font-display text-lg font-bold text-ink-900">kWh vs temperature</div>
          </div>
          <div className="flex items-center gap-3 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gold-500" /> kWh</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-crimson-500" /> °F</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> HVAC %</span>
          </div>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="t" tick={{ fontSize: 10, fill: '#64748B' }} interval={Math.max(1, Math.floor(chartData.length / 12))} />
              <YAxis yAxisId="kwh"  tick={{ fontSize: 10, fill: '#64748B' }} />
              <YAxis yAxisId="temp" orientation="right" tick={{ fontSize: 10, fill: '#64748B' }} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0' }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line yAxisId="kwh"  type="monotone" dataKey="kwh"  stroke="#D97706" strokeWidth={2} dot={false} name="kWh" />
              <Line yAxisId="temp" type="monotone" dataKey="temp" stroke="#DC2626" strokeWidth={2} dot={false} name="°F" />
              <Line yAxisId="kwh"  type="monotone" dataKey="hvac"  stroke="#10B981" strokeWidth={1.5} dot={false} name="HVAC %" />
              {/* highlight anomaly windows */}
              {chartData.map((d, i) => d.isAnomaly ? (
                <ReferenceArea key={i} yAxisId="kwh" x1={d.t} x2={d.t} fill="#DC2626" fillOpacity={0.18} />
              ) : null)}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Anomalies + HVAC */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-crimson-600" />
              <div>
                <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Detected anomalies</div>
                <div className="font-display text-lg font-bold text-ink-900">What & why</div>
              </div>
            </div>
            <span className="chip-red">{anomalies.length}</span>
          </div>
          <div className="space-y-3 max-h-[420px] overflow-auto nice-scroll pr-1">
            {anomalies.length === 0 && <div className="text-sm text-ink-500">Clean window — no anomalies.</div>}
            {anomalies.map((a, i) => (
              <div key={i} className="p-3 rounded-xl border border-crimson-100 bg-crimson-50/40">
                <div className="flex items-center justify-between text-xs text-crimson-700 font-semibold">
                  <span>{new Date(a.timestamp).toLocaleString()}</span>
                  <span className="chip-red">+{a.deltaPct}%</span>
                </div>
                <div className="text-sm text-ink-900 mt-1">{a.reason}</div>
                <div className="text-xs text-ink-500 mt-1 flex items-center gap-3">
                  <span className="inline-flex items-center gap-1"><Activity className="w-3 h-3" />{a.kwh.toLocaleString()} kWh</span>
                  <span className="inline-flex items-center gap-1"><DollarSign className="w-3 h-3" />${(a.kwh * (tariff?.peak || 0.15)).toFixed(0)}</span>
                </div>
                <button
                  onClick={() => send(`Walk me through the anomaly on ${new Date(a.timestamp).toLocaleString()} at ${selected.name} and propose a fix.`)}
                  className="mt-2 text-xs font-semibold text-gold-700 hover:text-gold-800 inline-flex items-center gap-1"
                >
                  <Bot className="w-3 h-3" /> Explain with GridWise
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Cpu className="w-5 h-5 text-gold-600" />
            <div>
              <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">HVAC runtime log</div>
              <div className="font-display text-lg font-bold text-ink-900">Last 24 hours</div>
            </div>
          </div>
          <div className="overflow-auto nice-scroll max-h-[420px]">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-ink-500 text-left sticky top-0 bg-white">
                <tr>
                  <th className="py-2">Time</th>
                  <th>Mode</th>
                  <th>Set °F</th>
                  <th>Supply °F</th>
                  <th>Runtime</th>
                </tr>
              </thead>
              <tbody>
                {hvac.map((r, i) => (
                  <tr key={i} className="border-t border-ink-100">
                    <td className="py-2 font-mono text-xs text-ink-700">{new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                    <td><span className={`chip ${r.mode === 'cool' ? 'chip-gold' : 'chip-mute'}`}><Thermometer className="w-3 h-3" />{r.mode}</span></td>
                    <td className="font-mono text-xs">{r.setpointF}°</td>
                    <td className="font-mono text-xs">{r.supplyF}°</td>
                    <td>
                      <div className="w-24 h-2 bg-ink-100 rounded-full overflow-hidden">
                        <div className="h-full bg-gold-500" style={{ width: `${Math.round(r.runtimeHr * 100)}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {tariff?.grid && (
        <IndiaGridPanel grid={tariff.grid} gridEventActive={Boolean(rows[rows.length - 1]?.anomalyFlag)} />
      )}
    </div>
  );
}
