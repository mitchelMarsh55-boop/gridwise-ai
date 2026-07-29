import { useEffect, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { listDevices, postIotAction, getActions } from '../api.js';
import { Cpu, Lightbulb, Thermometer, Power, Bot, Send, RotateCcw, Building2 } from 'lucide-react';

const QUICK_COMMANDS = [
  "Set all non-critical thermostats at {building} to eco-mode between 8 PM and 6 AM starting tonight.",
  "Turn off all lighting at {building} between 10 PM and 6 AM.",
  "Raise cooling setpoints by 4 °F at {building} during peak tariff hours this week.",
  "Restore all devices at {building} to default settings.",
];

function DeviceRow({ d, onChange }) {
  const isTherm = d.kind === 'thermostat';
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border border-ink-200 hover:border-gold-300 hover:bg-gold-50/30 transition">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center
        ${isTherm ? 'bg-gold-100 text-gold-700' : 'bg-ink-100 text-ink-700'}`}>
        {isTherm ? <Thermometer className="w-4 h-4" /> : <Lightbulb className="w-4 h-4" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-mono text-[11px] text-ink-500">{d.id}</div>
        <div className="text-sm font-medium text-ink-900 truncate">{d.zone}</div>
      </div>

      {isTherm ? (
        <div className="flex items-center gap-2">
          <select
            value={d.state.mode}
            onChange={(e) => onChange(d.id, { mode: e.target.value, setpointF: d.state.setpointF })}
            className="text-xs rounded-lg border border-ink-200 px-2 py-1.5 bg-white"
          >
            {['cool', 'heat', 'auto', 'eco', 'off'].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <div className="flex items-center gap-1 bg-white border border-ink-200 rounded-lg px-2 py-1">
            <button
              onClick={() => onChange(d.id, { mode: d.state.mode, setpointF: Math.max(60, d.state.setpointF - 1) })}
              className="text-ink-500 hover:text-ink-900 px-1"
            >−</button>
            <span className="font-mono text-sm w-10 text-center">{d.state.setpointF}°F</span>
            <button
              onClick={() => onChange(d.id, { mode: d.state.mode, setpointF: Math.min(85, d.state.setpointF + 1) })}
              className="text-ink-500 hover:text-ink-900 px-1"
            >+</button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            onClick={() => onChange(d.id, { on: !d.state.on, level: d.state.on ? 0 : d.state.level || 100 })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition
              ${d.state.on ? 'bg-gold-500' : 'bg-ink-200'}`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition
              ${d.state.on ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
          <input
            type="range" min={0} max={100} value={d.state.level}
            onChange={(e) => onChange(d.id, { on: d.state.on, level: Number(e.target.value) })}
            className="w-20 accent-gold-500"
          />
          <span className="text-xs font-mono w-8 text-right text-ink-700">{d.state.level}%</span>
        </div>
      )}
    </div>
  );
}

export default function IoTController() {
  const { selected, buildings, selectedId, setSelectedId } = usePortfolio();
  const { send, setOpen } = useChat();
  const [devices, setDevices] = useState([]);
  const [actions, setActions] = useState([]);

  const refresh = async () => {
    if (!selected) return;
    const [d, a] = await Promise.all([listDevices(selected.id), getActions()]);
    setDevices(d);
    setActions(a);
  };

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [selectedId]);

  const updateDevice = async (deviceId, payload) => {
    const dev = devices.find((d) => d.id === deviceId);
    if (!dev) return;
    await postIotAction({ deviceId, kind: dev.kind, payload });
    refresh();
  };

  const askAssistant = (template) => {
    setOpen(true);
    send(template.replace('{building}', selected?.name || ''));
  };

  if (!selected) return null;

  const therms = devices.filter((d) => d.kind === 'thermostat');
  const lights = devices.filter((d) => d.kind === 'lighting');

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-gold-700 font-bold">Direct action</div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-ink-900">IoT controller</h1>
          <p className="text-sm text-ink-500 mt-1">Toggle thermostats, dim lights, or use natural-language commands. Every change is logged.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Building2 className="w-4 h-4 text-ink-500" />
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-lg border border-ink-200 px-3 py-2 text-sm bg-white"
          >
            {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button onClick={refresh} className="btn-secondary"><RotateCcw className="w-4 h-4" /> Refresh</button>
        </div>
      </div>

      {/* Quick natural-language commands */}
      <div className="card p-5 bg-gold-soft border-gold-200">
        <div className="flex items-center gap-2 mb-3">
          <Bot className="w-5 h-5 text-gold-700" />
          <div>
            <div className="text-xs uppercase tracking-wider text-gold-700 font-bold">Conversational triggers</div>
            <div className="font-display text-lg font-bold text-ink-900">Send a command in plain English</div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {QUICK_COMMANDS.map((c, i) => (
            <button
              key={i}
              onClick={() => askAssistant(c)}
              className="text-left text-sm bg-white border border-ink-200 hover:border-gold-300 rounded-xl p-3 transition"
            >
              <div className="text-ink-900">"{c}"</div>
              <div className="text-[11px] text-gold-700 mt-1 inline-flex items-center gap-1 font-semibold"><Send className="w-3 h-3" /> Send to assistant</div>
            </button>
          ))}
        </div>
      </div>

      {/* Device fleets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Thermometer className="w-5 h-5 text-gold-600" />
              <div>
                <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Thermostats</div>
                <div className="font-display text-lg font-bold text-ink-900">{therms.length} zones</div>
              </div>
            </div>
            <span className="chip-gold">{therms.length}</span>
          </div>
          <div className="space-y-2 max-h-[480px] overflow-auto nice-scroll pr-1">
            {therms.map((d) => <DeviceRow key={d.id} d={d} onChange={updateDevice} />)}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-ink-700" />
              <div>
                <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Lighting</div>
                <div className="font-display text-lg font-bold text-ink-900">{lights.length} circuits</div>
              </div>
            </div>
            <span className="chip-mute">{lights.length}</span>
          </div>
          <div className="space-y-2 max-h-[480px] overflow-auto nice-scroll pr-1">
            {lights.map((d) => <DeviceRow key={d.id} d={d} onChange={updateDevice} />)}
          </div>
        </div>
      </div>

      {/* Action log */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Cpu className="w-5 h-5 text-gold-600" />
          <div>
            <div className="text-xs uppercase tracking-wider text-ink-500 font-semibold">Action log</div>
            <div className="font-display text-lg font-bold text-ink-900">All commands applied</div>
          </div>
        </div>
        <div className="overflow-auto nice-scroll max-h-[400px]">
          {actions.length === 0 ? (
            <div className="text-sm text-ink-500">No actions yet — try a quick command above.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-ink-500 text-left">
                <tr><th className="py-2">Time</th><th>Building</th><th>Device</th><th>Command</th><th></th></tr>
              </thead>
              <tbody>
                {actions.map((a) => (
                  <tr key={a.id} className="border-t border-ink-100">
                    <td className="py-2 font-mono text-xs text-ink-700">{new Date(a.timestamp).toLocaleString()}</td>
                    <td className="text-ink-700">{buildings.find((b) => b.id === a.buildingId)?.short || a.buildingId}</td>
                    <td className="font-mono text-xs">{a.deviceId}</td>
                    <td className="text-ink-700">
                      {a.kind === 'thermostat'
                        ? <><span className="chip-gold">{a.mode}</span> <span className="font-mono text-xs">{a.setpointF}°F</span></>
                        : <><span className={`chip ${a.on ? 'chip-gold' : 'chip-mute'}`}>{a.on ? 'ON' : 'OFF'}</span> <span className="font-mono text-xs">{a.level}%</span></>}
                    </td>
                    <td><span className="chip-green"><Power className="w-3 h-3" /> applied</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
