import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

const DEFAULTS = {
  whatsapp: '', phone: '', bkash: '', nagad: '', facebook: '',
  delivery_fee: 70, free_delivery_over: 2000, low_stock_at: 5, notice: ''
};

const SettingsContext = createContext({ settings: DEFAULTS, setSettings: () => {} });

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);

  useEffect(() => {
    api.get('/settings').then((res) => setSettings({ ...DEFAULTS, ...res.data })).catch(() => {});
  }, []);

  return <SettingsContext.Provider value={{ settings, setSettings }}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
