import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { chat as chatApi } from '../api.js';

const ChatContext = createContext(null);

const SUGGESTED = [
  'Why did energy usage spike 25% at the Chicago distribution center this weekend?',
  'Show me the biggest anomalies across the portfolio in the last 7 days.',
  "Set all non-critical Chicago DC thermostats to eco-mode between 8 PM and 6 AM starting tonight.",
  'What is the weather-driven load forecast for the Austin R&D campus next week?',
  'Simulate a 4 °F cooling setpoint relaxation + 25% lighting cut for the NYC HQ tower.',
];

export function ChatProvider({ children }) {
  const [open, setOpen]       = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm GridWise AI — your building energy copilot. Ask me about spikes, run a peak-shaving simulation, or send a command like *set eco-mode overnight*.",
      actions: [],
    },
  ]);
  const [busy, setBusy]       = useState(false);
  const [error, setError]     = useState(null);
  const [pending, setPending] = useState(null);
  const scrollRef = useRef(null);

  const send = useCallback(async (text) => {
    if (!text?.trim() || busy) return;
    setError(null);
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setBusy(true);
    setPending('Thinking…');
    try {
      const res = await chatApi(next);
      setMessages((m) => [...m, { role: 'assistant', content: res.reply, actions: res.actions || [] }]);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
      setMessages((m) => [...m, { role: 'assistant', content: '⚠️ ' + (e.response?.data?.error || e.message), actions: [] }]);
    } finally {
      setBusy(false);
      setPending(null);
    }
  }, [messages, busy]);

  const reset = useCallback(() => {
    setMessages([{
      role: 'assistant',
      content: "Fresh start — what would you like to look into?",
      actions: [],
    }]);
    setError(null);
  }, []);

  const value = useMemo(() => ({
    open, setOpen, messages, busy, error, pending, send, reset, scrollRef, suggestions: SUGGESTED,
  }), [open, messages, busy, error, pending, send, reset]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used inside <ChatProvider>');
  return ctx;
};
