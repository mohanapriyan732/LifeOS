import { createContext, useContext } from 'react';
import { useApi } from '../hooks/useApi.js';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const { data, loading, error, refetch } = useApi('/settings');

  const value = {
    user: data?.user ?? null,
    settings: data?.settings ?? null,
    loading,
    error,
    refetch,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used inside a SettingsProvider.');
  }
  return context;
}
