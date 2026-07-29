import { useEffect, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { simulate as apiSim, getWeather } from '../api.js';
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend, Cell } from 'recharts';
import { Sparkles, TrendingDown, Zap, Sun, Wind, Bot, ArrowRight, Lightbulb, Thermometer, Users } from 'lucide-react';

function Slider({ icon: Icon, label, value, setValue, min, max, step = 1, suffix = '', tone = 'gold' }) {
  const toneMap = {
    gold:  'text-gold-700',
    red:   'text-crimson-600',
    ink:   'text-ink-700',
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className={`flex items-center gap-2 text-sm font-medium ${toneMap[tone]}`}>
          <Icon className="w-4 h-4" /> {label}
        </div>
        <div className="font-display text-lg font-extrabold text-ink-900">{value}{suffix}</div>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className={`w-full h-2 rounded-full appearance-none cursor-pointer
          ${tone === 'red' ? 'accent-crimson-500' : tone === 'ink' ? 'accent-ink-500' : 'accent-gold-500'}`}
      />
      <div className="flex justify-between text-[11px] text-ink-500 mt-1">
        <span>{min}{suffix}</span>
        <span>{max}{suffix}</span>
      </div>
    </div>
  );
}

export default function LoadSimulator() {
  const { selected, tariff } = usePortfolio();
  const { send, setOpen } = useChat();
  const [hvacAdjustF, setHvacAdjustF]       = useState(3);
  const [lightingCutPct, setLightingCutPct] = useState(20);
  const [shiftOccupancyHr, setShiftOcc]     = useState(2);
  const [result, setResult]   = useState(null);
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    if (!selected) return;
    getWeather(selected.id).then(setWeather);
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    const t = setTimeout(() => {
      apiSim({ buildingId: selected.id, hvacAdjustF, lightingCutPct, shiftOccupancyHr })
        .then(setResult);
    }, 200);
    return () => clearTimeout(t);
  }, [selected, hvacAdjustF, lightingCutPct, shiftOccupancyHr]);

  if (!selected) return null;

  const chartData = result ? [
    { name: 'Baseline',    kwh: result.baselineKwh, fill: '#E2E8F0' },
    { name: 'Projected',   kwh: result.projectedKwh, fill: '#F59E0B' },
  ] : [];

  const askAssistant = () => {
    setOpen(true);
    send(`Simulate a ${hvacAdjustF}°F cooling setpoint relaxation, ${lightingCutPct}% lighting cut, and ${shiftOccupancyHr}h occupancy shift at ${selected.name} — and recommend a schedule.`);
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      <div>
        <div className="text-xs uppercase tracking-widest text-gold-700 font-bold">Predictive</div>
        <h1 className="font-display text-2xl md:text-3xl font-extrabold text-ink-900">Peak-shaving simulator</h1>
        <p className="text-sm text-ink-500 mt-1">Adjust HVAC setpoints, lighting, and occupancy timing to see projected 7-day savings.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="card p-5 lg:col-span-1 space-y-6">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-gold-600" />
            <div>
              <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Assumptions</div>
              <div className="font-display text-lg font-bold text-ink-900">Tune the levers</div>
            </div>
          </div>

          <Slider
            icon={Thermometer}
            label="HVAC setpoint relaxation"
            value={hvacAdjustF} setValue={setHvacAdjustF}
            min={0} max={8} suffix=" °F"
          />
          <Slider
            icon={Lightbulb}
            label="Lighting cut during peak"
            value={lightingCutPct} setValue={setLightingCutPct}
            min={0} max={80} suffix=" %"
            tone="ink"
          />
          <Slider
            icon={Users}
            label="Shift occupancy off-peak"
            value={shiftOccupancyHr} setValue={setShiftOcc}
            min={0} max={6} suffix=" h"
            tone="red"
          />

          <div className="rounded-xl border border-ink-200 bg-ink-50 p-3 text-xs text-ink-700 space-y-1">
            <div className="font-semibold text-ink-900">Tariff at {selected.short}</div>
            <div className="flex justify-between"><span>Peak</span><span className="font-mono">${tariff?.peak}/kWh · {tariff?.peakHours}</span></div>
            <div className="flex justify-between"><span>Off-peak</span><span className="font-mono">${tariff?.offPeak}/kWh</span></div>
            <div className="flex justify-between"><span>Weekend</span><span className="font-mono">${tariff?.weekend}/kWh</span></div>
          </div>

          <button onClick={askAssistant} className="btn-primary w-full justify-center">
            <Bot className="w-4 h-4" /> Send to GridWise assistant
          </button>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card p-4">
              <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Baseline (7d)</div>
              <div className="font-display text-2xl font-extrabold text-ink-900">{result?.baselineKwh.toLocaleString() || '—'}</div>
              <div className="text-xs text-ink-500">kWh consumed</div>
            </div>
            <div className="card p-4">
              <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Projected (7d)</div>
              <div className="font-display text-2xl font-extrabold text-gold-700">{result?.projectedKwh.toLocaleString() || '—'}</div>
              <div className="text-xs text-ink-500">after interventions</div>
            </div>
            <div className="card p-4 border-emerald-200 bg-emerald-50/40">
              <div className="text-xs uppercase tracking-wider text-emerald-700 font-semibold">Energy saved</div>
              <div className="font-display text-2xl font-extrabold text-emerald-700">
                {result ? `−${result.savingPct}%` : '—'}
              </div>
              <div className="text-xs text-ink-500">{result?.savingKwh.toLocaleString() || 0} kWh</div>
            </div>
            <div className="card p-4 border-crimson-200 bg-crimson-50/40">
              <div className="text-xs uppercase tracking-wider text-crimson-700 font-semibold">$ saved</div>
              <div className="font-display text-2xl font-extrabold text-crimson-700">
                {result ? `$${result.costSavingUsd.toLocaleString()}` : '—'}
              </div>
              <div className="text-xs text-ink-500">over 7 days</div>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <TrendingDown className="w-5 h-5 text-emerald-600" />
              <div>
                <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Visualization</div>
                <div className="font-display text-lg font-bold text-ink-900">Baseline vs projected kWh</div>
              </div>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0' }} />
                  <Bar dataKey="kwh" radius={[10, 10, 0, 0]}>
                    {chartData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 flex items-center gap-3 text-xs text-ink-500">
              <Zap className="w-3.5 h-3.5 text-gold-600" />
              Peak demand shaved: <span className="font-mono text-ink-900 font-semibold">{result?.peakShavingKw} kW</span>
            </div>
          </div>

          {weather && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sun className="w-5 h-5 text-gold-600" />
                <div>
                  <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Weather overlay</div>
                  <div className="font-display text-lg font-bold text-ink-900">7-day cooling load factor</div>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {weather.forecast.map((d) => (
                  <div key={d.date} className="rounded-xl border border-ink-200 p-2.5 text-center">
                    <div className="text-[10px] text-ink-500 uppercase tracking-wider">
                      {new Date(d.date).toLocaleDateString([], { weekday: 'short' })}
                    </div>
                    <div className="font-display text-lg font-extrabold text-ink-900">{d.highF}°</div>
                    <div className="text-[10px] text-ink-500">{d.lowF}°</div>
                    <div className={`mt-1 h-1.5 rounded-full ${d.coolingLoadFactor > 0.4 ? 'bg-crimson-400' : d.coolingLoadFactor > 0.2 ? 'bg-gold-400' : 'bg-emerald-400'}`} />
                  </div>
                ))}
              </div>
              <div className="mt-3 text-xs text-ink-500 flex items-center gap-2">
                <Wind className="w-3.5 h-3.5" /> High cooling-load days call for larger HVAC setpoint adjustments.
              </div>
            </div>
          )}

          <div className="card p-5 bg-gold-soft border-gold-200">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="text-xs uppercase tracking-wider text-gold-700 font-bold">Recommended schedule</div>
                <div className="font-display text-lg font-bold text-ink-900">Generated by GridWise</div>
                <p className="text-sm text-ink-700 mt-1">Click below to ask the assistant to apply this scenario as concrete IoT commands.</p>
              </div>
              <button onClick={askAssistant} className="btn-primary">
                Apply via assistant <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
