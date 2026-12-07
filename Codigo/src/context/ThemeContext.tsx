'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type TemaSistema = 'dark' | 'light';

interface ThemeContextType {
  tema: TemaSistema;
  setTema: (nuevoTema: TemaSistema) => void;
  toggleTema: () => void;
}

const STORAGE_KEY = 'tkd_tema_sistema';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function aplicarTemaAlDocumento(tema: TemaSistema) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', tema);
  if (tema === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tema, setTemaState] = useState<TemaSistema>('dark');

  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(STORAGE_KEY);
      if (guardado === 'light' || guardado === 'dark') {
        setTemaState(guardado);
        aplicarTemaAlDocumento(guardado);
      } else {
        aplicarTemaAlDocumento('dark');
      }
    } catch {
      aplicarTemaAlDocumento('dark');
    }
  }, []);

  const setTema = (nuevoTema: TemaSistema) => {
    setTemaState(nuevoTema);
    aplicarTemaAlDocumento(nuevoTema);
    try {
      window.localStorage.setItem(STORAGE_KEY, nuevoTema);
    } catch {
      // Ignorar si localStorage no está disponible
    }
  };

  const toggleTema = () => {
    setTema(tema === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ tema, setTema, toggleTema }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme debe usarse dentro de ThemeProvider');
  }
  return ctx;
}
