import { useEffect, useRef, useState } from 'react';
import { useChat } from '../context/ChatContext.jsx';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { Send, X, Sparkles, RotateCcw, Bot, User, Cpu, Activity, Receipt, CloudSun, Wrench, BarChart3, Lightbulb } from 'lucide-react';

const TOOL_ICONS = {
  get_building_telemetry: Activity,
  get_anomalies:          Activity,
  get_weather_forecast:   CloudSun,
  get_utility_tariff:     Receipt,
  get_hvac_logs:          Wrench,
  list_iot_devices:       Cpu,
  set_thermostat:         Cpu,
  set_lighting:           Lightbulb,
  simulate_load:          BarChart3,
};

function ToolBadge({ action }) {
  const Icon = TOOL_ICONS[action.tool] || Sparkles;
  return (
    <div className="flex items-start gap-2 text-[11px] text-ink-500 bg-ink-50 rounded-lg px-2.5 py-2 border border-ink-200">
      <Icon className="w-3.5 h-3.5 mt-0.5 text-gold-600 shrink-0" />
      <div className="min-w-0">
        <div className="font-semibold text-ink-700 font-mono">{action.tool}</div>
        <div className="font-mono truncate text-ink-500">
          {Object.entries(action.args || {}).map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ')}
        </div>
      </div>
    </div>
  );
}

function Message({ m }) {
  const isUser = m.role === 'user';
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0
        ${isUser ? 'bg-crimson-500 text-white' : 'bg-gold-shine text-white shadow-soft'}`}>
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>
      <div className={`max-w-[78%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-2`}>
        <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap
          ${isUser
            ? 'bg-crimson-500 text-white rounded-tr-sm'
            : 'bg-white text-ink-900 border border-ink-200 rounded-tl-sm shadow-soft'}`}>
          {m.content}
        </div>
        {m.actions?.length > 0 && (
          <div className="grid grid-cols-1 gap-1.5 w-full">
            {m.actions.map((a, i) => <ToolBadge key={i} action={a} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chatbot() {
  const { open, setOpen, messages, busy, send, reset, suggestions, pending, scrollRef } = useChat();
  const { selected } = usePortfolio();
  const [draft, setDraft] = useState('');
  const localScrollRef = useRef(null);
  const ref = scrollRef || localScrollRef;

  useEffect(() => {
    if (open && ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [messages, open, pending, ref]);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 group"
        title="Ask GridWise AI"
      >
        <div className="w-14 h-14 rounded-2xl bg-gold-shine shadow-soft flex items-center justify-center group-hover:scale-105 transition">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-crimson-500 ring-2 ring-white animate-pulse" />
      </button>
    );
  }

  const handleSend = () => {
    const t = draft.trim();
    if (!t) return;
    setDraft('');
    send(t);
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-ink-900/30 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="w-full max-w-md h-full bg-white border-l border-ink-200 flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-ink-200 flex items-center gap-3 bg-gold-soft">
          <div className="w-10 h-10 rounded-xl bg-gold-shine flex items-center justify-center shadow-soft">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display font-bold text-ink-900 leading-none">GridWise AI</div>
            <div className="text-[11px] text-ink-500 mt-1 truncate">
              {selected ? `Context: ${selected.name}` : 'Building energy copilot'}
            </div>
          </div>
          <button onClick={reset} title="Reset conversation" className="p-2 rounded-lg hover:bg-white/60 text-ink-700">
            <RotateCcw className="w-4 h-4" />
          </button>
          <button onClick={() => setOpen(false)} title="Close" className="p-2 rounded-lg hover:bg-white/60 text-ink-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div ref={ref} className="flex-1 overflow-y-auto nice-scroll px-4 py-5 space-y-4 bg-ink-50">
          {messages.map((m, i) => <Message key={i} m={m} />)}
          {busy && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-gold-shine flex items-center justify-center shadow-soft">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-white border border-ink-200 text-sm text-ink-500 rounded-tl-sm shadow-soft">
                <span className="inline-flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-500 animate-bounce" style={{ animationDelay: '120ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-500 animate-bounce" style={{ animationDelay: '240ms' }} />
                </span>
                <span className="ml-2">{pending || 'Thinking…'}</span>
              </div>
            </div>
          )}
        </div>

        {messages.length <= 1 && (
          <div className="px-4 pb-3 grid grid-cols-1 gap-2">
            {suggestions.slice(0, 3).map((s, i) => (
              <button
                key={i}
                onClick={() => send(s)}
                className="text-left text-xs text-ink-700 bg-white border border-ink-200 hover:border-gold-300 hover:bg-gold-50 rounded-xl px-3 py-2.5 transition"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="p-3 border-t border-ink-200 bg-white">
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={1}
              placeholder="Ask about spikes, simulate savings, or send a command…"
              className="flex-1 resize-none rounded-xl border border-ink-200 focus:border-gold-400 focus:ring-4 focus:ring-gold-100 outline-none px-3 py-2.5 text-sm bg-white placeholder:text-ink-500"
            />
            <button
              onClick={handleSend}
              disabled={busy || !draft.trim()}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed px-3"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
