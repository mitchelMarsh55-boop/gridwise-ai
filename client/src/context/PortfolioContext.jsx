import { createContext, useContext, useEffect, useState } from 'react';
import { listBuildings, getTariff, health as healthApi } from '../api.js';

const PortfolioContext = createContext(null);

export function PortfolioProvider({ children }) {
  const [buildings, setBuildings] = useState([]);
  const [tariffs, setTariffs] = useState({});
  const [selectedId, setSelectedId] = useState('bld-chi-dc');
  const [serverStatus, setServerStatus] = useState({ ok: null, model: '', hasToken: false });

  useEffect(() => {
    (async () => {
      try {
        const list = await listBuildings();
        setBuildings(list);
        const tariffEntries = await Promise.all(list.map((b) => getTariff(b.id).then((r) => [b.id, r.tariff])));
        setTariffs(Object.fromEntries(tariffEntries));
      } catch (e) {
        console.error('Failed to load buildings', e);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try { setServerStatus(await healthApi()); } catch { setServerStatus({ ok: false }); }
    })();
    const t = setInterval(async () => {
      try { setServerStatus(await healthApi()); } catch { setServerStatus({ ok: false }); }
    }, 30_000);
    return () => clearInterval(t);
  }, []);

  const selected = buildings.find((b) => b.id === selectedId) || buildings[0] || null;
  const tariff   = selected ? tariffs[selected.id] : null;

  return (
    <PortfolioContext.Provider value={{
      buildings, tariffs, selectedId, setSelectedId, selected, tariff,
      serverStatus,
    }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export const usePortfolio = () => {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside <PortfolioProvider>');
  return ctx;
};
