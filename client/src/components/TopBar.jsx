import { useChat } from '../context/ChatContext.jsx';
import { usePortfolio } from '../context/PortfolioContext.jsx';
import { Bell, MessageSquareText, MapPin, Cpu } from 'lucide-react';

export default function TopBar() {
  const { setOpen, suggestions } = useChat();
  const { selected } = usePortfolio();

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-ink-200">
      <div className="h-16 px-6 flex items-center gap-4">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold">Active facility</div>
          <div className="font-display text-lg font-bold text-ink-900 truncate flex items-center gap-2">
            <MapPin className="w-4 h-4 text-gold-600" />
            {selected ? selected.name : 'Loading…'}
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 ml-4">
          {selected && (
            <>
              <span className="chip-gold"><Cpu className="w-3 h-3" />{selected.hvac}</span>
              <span className="chip-mute">{selected.sqft.toLocaleString()} sqft</span>
            </>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setOpen(true)}
            title={suggestions[0]}
            className="btn-primary"
          >
            <MessageSquareText className="w-4 h-4" />
            Ask GridWise
          </button>
          <button className="btn-secondary relative" title="Alerts">
            <Bell className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-crimson-500 ring-2 ring-white" />
          </button>
        </div>
      </div>
    </header>
  );
}
