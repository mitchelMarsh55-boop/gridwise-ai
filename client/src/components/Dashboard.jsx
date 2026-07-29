import { useEffect, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { getTelemetry, getAnomalies, getWeather, getActions } from '../api.js';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, AreaChart, Area, BarChart, Bar, CartesianGrid } from 'recharts';
import { Activity, AlertTriangle, DollarSign, Zap, TrendingUp, Sun, ArrowRight, Clock } from 'lucide-react';

function Stat({ icon: Icon, label, value, sub, tone = 'gold' }) {
  const toneMap = {
    gold:    'bg-gold-50 text-gold-700 ring-gold-200',
    red:     'bg-crimson-50 text-crimson-700 ring-crimson-200',
    green:   'bg-emerald-50 text-emerald-700 ring-emerald-200',
    ink:     'bg-ink-50 text-ink-700 ring-ink-200',
  };
  return (
    <div className="card card-hover p-5">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl ring-1 flex items-center justify-center ${toneMap[tone]}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">{label}</div>
          <div className="font-display text-2xl font-extrabold text-ink-900 leading-tight">{value}</div>
        </div>
      </div>
      {sub && <div className="mt-2 text-xs text-ink-500">{sub}</div>}
    </div>
  );
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Dashboard() {
  const { selected, tariff } = usePortfolio();
  const { setOpen, send } = useChat();
  const [series, setSeries] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [weather, setWeather] = useState(null);
  const [actions, setActions] = useState([]);

  useEffect(() => {
    if (!selected) return;
    (async () => {
      const [t, a, w, ac] = await Promise.all([
        getTelemetry(selected.id, 48),
        getAnomalies(selected.id),
        getWeather(selected.id),
        getActions(),
      ]);
      setSeries(t.rows.map((r) => ({ time: formatTime(r.t), kwh: r.kwh, occ: r.occupancy })));
      setAnomalies(a.anomalies);
      setWeather(w);
      setActions(ac);
    })();
  }, [selected]);

  if (!selected) return <div className="p-8 text-ink-500">Loading portfolio…</div>;

  const totalKwh48 = series.reduce((s, r) => s + r.kwh, 0);
  const cost48     = totalKwh48 * (tariff?.peak || 0.15);
  const savings    = anomalies.length * 240; // heuristic
  const last       = series[series.length - 1] || { kwh: 0, occ: 0 };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      {/* Hero */}
      <div className="card p-6 bg-gold-soft border-gold-200">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <div className="text-xs uppercase tracking-widest text-gold-700 font-bold">Live energy copilot</div>
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-ink-900 mt-1">
              Hello — let's cut kWh and peak demand at {selected.short}.
            </h1>
            <p className="text-ink-700 mt-2 max-w-2xl text-sm">
              Ask questions in natural language, simulate peak-shaving scenarios, and trigger IoT actions
              across the building — all backed by GitHub Models (<span className="font-mono text-xs bg-white/70 px-1.5 py-0.5 rounded">openai/gpt-4o-mini</span>).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setOpen(true)} className="btn-primary"><Zap className="w-4 h-4" /> Open assistant</button>
            <button
              onClick={() => send(`Why did energy usage spike at ${selected.name} this weekend?`)}
              className="btn-secondary"
            >
              <Activity className="w-4 h-4" /> Investigate anomalies
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={Zap}          label="Last 48h kWh"      value={totalKwh48.toLocaleString()} sub="All meters, this facility" tone="gold" />
        <Stat icon={DollarSign}   label="48h est. cost"     value={`$${cost48.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} sub={`Peak rate $${tariff?.peak}/kWh`} tone="ink" />
        <Stat icon={AlertTriangle}label="Anomalies (7d)"    value={anomalies.length} sub="Auto-detected spikes & overrides" tone="red" />
        <Stat icon={TrendingUp}   label="Quick-win savings" value={`$${savings.toLocaleString()}`} sub="If recommendations applied" tone="green" />
      </div>

      {/* Chart + Anomalies */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Last 48 hours</div>
              <div className="font-display text-lg font-bold text-ink-900">kWh vs occupancy</div>
            </div>
            <div className="flex items-center gap-2 text-xs text-ink-500">
              <Clock className="w-3.5 h-3.5" />
              <span>Now: {last.kwh.toLocaleString()} kWh · {last.occ} occupants</span>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"  stopColor="#F59E0B" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"  stopColor="#DC2626" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#DC2626" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} interval={5} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', boxShadow: '0 8px 24px rgba(15,23,42,0.08)' }} />
                <Area type="monotone" dataKey="kwh" stroke="#D97706" fill="url(#g1)" strokeWidth={2} name="kWh" />
                <Line type="monotone" dataKey="occ" stroke="#DC2626" strokeWidth={2} dot={false} name="Occupancy" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Active anomalies</div>
              <div className="font-display text-lg font-bold text-ink-900">Needs attention</div>
            </div>
            <span className="chip-red">{anomalies.length}</span>
          </div>
          <div className="space-y-3 max-h-72 overflow-auto nice-scroll pr-1">
            {anomalies.length === 0 && <div className="text-sm text-ink-500">No anomalies detected in the last 7 days. Nice work.</div>}
            {anomalies.map((a, i) => (
              <button
                key={i}
                onClick={() => send(`Explain the anomaly at ${selected.name} on ${new Date(a.timestamp).toLocaleString()} and what to do about it.`)}
                className="w-full text-left p-3 rounded-xl border border-crimson-100 bg-crimson-50/40 hover:bg-crimson-50 transition"
              >
                <div className="flex items-center justify-between text-xs text-crimson-700 font-semibold">
                  <span>{new Date(a.timestamp).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="chip-red">+{a.deltaPct}%</span>
                </div>
                <div className="text-sm text-ink-900 mt-1">{a.reason}</div>
                <div className="text-xs text-ink-500 mt-1">{a.kwh.toLocaleString()} kWh consumed</div>
                <div className="text-[11px] text-gold-700 mt-1 inline-flex items-center gap-1 font-semibold">Ask GridWise <ArrowRight className="w-3 h-3" /></div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Weather + Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sun className="w-5 h-5 text-gold-600" />
            <div>
              <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">7-day forecast</div>
              <div className="font-display text-lg font-bold text-ink-900">Weather-driven load</div>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weather?.forecast || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0' }} />
                <Bar dataKey="highF" fill="#F59E0B" radius={[6, 6, 0, 0]} name="High °F" />
                <Bar dataKey="lowF"  fill="#FCD34D" radius={[6, 6, 0, 0]} name="Low °F" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Recent IoT actions</div>
              <div className="font-display text-lg font-bold text-ink-900">Command log</div>
            </div>
            <span className="chip-gold">{actions.length}</span>
          </div>
          <div className="space-y-2 max-h-56 overflow-auto nice-scroll pr-1">
            {actions.length === 0 && <div className="text-sm text-ink-500">No actions yet — try asking the assistant to “set eco-mode overnight”.</div>}
            {actions.slice(0, 6).map((a) => (
              <div key={a.id} className="flex items-center justify-between p-3 rounded-xl border border-ink-200 hover:bg-ink-50 transition">
                <div>
                  <div className="text-xs text-ink-500">{new Date(a.timestamp).toLocaleString()}</div>
                  <div className="text-sm font-medium text-ink-900">
                    {a.kind === 'thermostat'
                      ? <>Set <span className="font-mono text-xs bg-ink-100 px-1 rounded">{a.deviceId}</span> to {a.mode} / {a.setpointF}°F</>
                      : <>Set <span className="font-mono text-xs bg-ink-100 px-1 rounded">{a.deviceId}</span> {a.on ? `ON @ ${a.level}%` : 'OFF'}</>}
                  </div>
                </div>
                <span className="chip-green">applied</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
