import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Activity, Sparkles, Cpu, Building2, Zap } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext.jsx';

const items = [
  { to: '/',          label: 'Dashboard',           icon: LayoutDashboard },
  { to: '/telemetry', label: 'Telemetry & Anomalies', icon: Activity },
  { to: '/simulate',  label: 'Peak-Shaving Simulator', icon: Sparkles },
  { to: '/iot',       label: 'IoT Controller',      icon: Cpu },
];

export default function Sidebar() {
  const { buildings, selectedId, setSelectedId, serverStatus } = usePortfolio();

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-ink-200 flex flex-col h-screen sticky top-0">
      <div className="px-5 py-5 border-b border-ink-200 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gold-shine flex items-center justify-center shadow-soft">
          <Zap className="w-5 h-5 text-white" strokeWidth={2.5} />
        </div>
        <div>
          <div className="font-display font-extrabold text-lg leading-none">GridWise</div>
          <div className="text-[11px] text-ink-500 mt-1 tracking-wide">ENERGY COPILOT</div>
        </div>
      </div>

      <nav className="p-3 space-y-1">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition
               ${isActive
                ? 'bg-gold-50 text-gold-700 ring-1 ring-gold-200'
                : 'text-ink-700 hover:bg-ink-50'}`
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 mt-2">
        <div className="text-[11px] uppercase tracking-wider text-ink-500 px-3 py-2 font-semibold">Portfolio</div>
        <div className="space-y-1 max-h-[42vh] overflow-y-auto nice-scroll pr-1">
          {buildings.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedId(b.id)}
              className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition
                ${selectedId === b.id
                  ? 'bg-crimson-50 text-crimson-700 ring-1 ring-crimson-200'
                  : 'text-ink-700 hover:bg-ink-50'}`}
            >
              <Building2 className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="truncate font-medium">{b.short}</div>
                <div className="text-[11px] text-ink-500 truncate">{b.type} · {b.sqft.toLocaleString()} sqft</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-auto p-4 border-t border-ink-200">
        <div className="flex items-center gap-2 text-xs">
          <span className={`w-2 h-2 rounded-full ${serverStatus.ok ? 'bg-emerald-500' : 'bg-crimson-500'} animate-pulse`} />
          <span className="text-ink-700 font-medium">
            {serverStatus.ok ? 'Backend online' : 'Backend offline'}
          </span>
        </div>
        {serverStatus.model && (
          <div className="mt-1 text-[11px] text-ink-500">Model: {serverStatus.model}</div>
        )}
      </div>
    </aside>
  );
}
