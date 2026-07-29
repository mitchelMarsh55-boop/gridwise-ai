import { Zap, Leaf, Gauge, ShieldCheck, AlertTriangle, Landmark } from 'lucide-react';

// Small horizontal band gauge showing where the current frequency reading
// sits relative to the IEGC-mandated operating band around 50 Hz.
function FrequencyGauge({ nominal, bandLowHz, bandHighHz, current, outOfBand }) {
  const min = nominal - 0.5;
  const max = nominal + 0.5;
  const pct = (v) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100));
  const bandStart = pct(bandLowHz);
  const bandEnd = pct(bandHighHz);
  const nominalPct = pct(nominal);
  const currentPct = pct(current);

  return (
    <div className="w-full">
      <div className="relative h-3 rounded-full bg-ink-100 overflow-hidden">
        <div
          className="absolute inset-y-0 bg-emerald-200"
          style={{ left: `${bandStart}%`, width: `${Math.max(2, bandEnd - bandStart)}%` }}
        />
        <div className="absolute inset-y-0 w-0.5 bg-ink-500/70" style={{ left: `${nominalPct}%` }} />
        <div
          className={`absolute -top-1 w-2 h-5 rounded-full shadow-sm transition-all ${outOfBand ? 'bg-crimson-600' : 'bg-emerald-600'}`}
          style={{ left: `calc(${currentPct}% - 4px)` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-ink-500 mt-1 font-mono">
        <span>{min.toFixed(2)}</span>
        <span>{nominal.toFixed(2)} Hz nominal</span>
        <span>{max.toFixed(2)}</span>
      </div>
    </div>
  );
}

/**
 * Displays India-specific DISCOM / grid-regulatory context for a building
 * (only rendered when that building's tariff carries a `grid` block).
 */
export default function IndiaGridPanel({ grid, gridEventActive }) {
  if (!grid) return null;

  const freq = grid.gridFrequencyHz;
  const current = gridEventActive ? Math.max(freq.bandLowHz - 0.07, freq.nominal - 0.5) : freq.nominal + 0.02;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Landmark className="w-5 h-5 text-gold-600" />
          <div>
            <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">India grid &amp; regulatory</div>
            <div className="font-display text-lg font-bold text-ink-900">{grid.discom}</div>
          </div>
        </div>
        <span className="chip-mute">{grid.country} · {grid.state}</span>
      </div>

      {/* frequency gauge */}
      <div className="mb-4 p-3 rounded-xl bg-ink-50 border border-ink-200">
        <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
          <span className="text-xs uppercase tracking-wider text-ink-500 font-semibold flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" /> Grid frequency
          </span>
          <span className={`chip ${gridEventActive ? 'chip-red' : 'chip-green'}`}>
            {gridEventActive ? <AlertTriangle className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
            {current.toFixed(2)} Hz · {gridEventActive ? 'outside IEGC band' : 'in band'}
          </span>
        </div>
        <FrequencyGauge
          nominal={freq.nominal}
          bandLowHz={freq.bandLowHz}
          bandHighHz={freq.bandHighHz}
          current={current}
          outOfBand={gridEventActive}
        />
      </div>

      {/* ToD tariff slabs */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="p-3 rounded-xl border border-ink-200">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">Peak · {grid.todWindow || '6-10pm'}</div>
          <div className="font-mono text-lg font-bold text-crimson-600">₹{grid.todSlabsInrPerKwh.peak}</div>
        </div>
        <div className="p-3 rounded-xl border border-ink-200">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">Normal</div>
          <div className="font-mono text-lg font-bold text-ink-900">₹{grid.todSlabsInrPerKwh.normal}</div>
        </div>
        <div className="p-3 rounded-xl border border-ink-200">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">Off-peak</div>
          <div className="font-mono text-lg font-bold text-emerald-600">₹{grid.todSlabsInrPerKwh.offPeak}</div>
        </div>
      </div>

      {/* other regulatory stats */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div>
          <div className="text-xs text-ink-500">Load despatch hierarchy</div>
          <div className="text-ink-900 font-medium leading-snug">{grid.loadDespatchCentre}</div>
        </div>
        <div>
          <div className="text-xs text-ink-500">Contract demand</div>
          <div className="text-ink-900 font-medium">{grid.contractDemandKVA.toLocaleString()} kVA</div>
        </div>
        <div>
          <div className="text-xs text-ink-500">Power factor</div>
          <div className="text-ink-900 font-medium">Penalty &lt; {grid.powerFactorPenaltyBelow} · Incentive &gt; {grid.powerFactorIncentiveAbove}</div>
        </div>
        <div>
          <div className="text-xs text-ink-500">Backup power</div>
          <div className="text-ink-900 font-medium">{grid.backupPower}</div>
        </div>
        <div>
          <div className="text-xs text-ink-500 flex items-center gap-1"><Leaf className="w-3 h-3" /> RPO target</div>
          <div className="text-ink-900 font-medium">{grid.rpoTargetPct}%</div>
        </div>
        <div>
          <div className="text-xs text-ink-500 flex items-center gap-1"><Gauge className="w-3 h-3" /> Grid CO₂ factor</div>
          <div className="text-ink-900 font-medium">{grid.co2FactorKgPerKwh} kg/kWh</div>
        </div>
      </div>

      <div className="mt-4 text-[11px] text-ink-500 italic border-t border-ink-100 pt-2">{grid.note}</div>
    </div>
  );
}
