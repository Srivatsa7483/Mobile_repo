import React, { createContext, useState } from 'react';

export const ThemeContext = createContext<any>(null);

export const ThemeProvider = ({ children }: any) => {
  const [darkMode, setDarkMode] = useState(true);

  const theme = {
    darkMode,
    toggleTheme: () => setDarkMode(!darkMode),
    colors: darkMode
      ? {
        background: '#05070d',       // Deep dark background from Landing
        card: '#101524',             // Slightly lighter dark for cards
        text: '#F8FAFC',
        subtext: '#EAEAEA',
        primary: '#FF6B00',          // Brand Orange
        success: '#22C55E',
      }
      : {
        background: '#F8FAFC',
        card: '#FFFFFF',
        text: '#0F172A',
        subtext: '#64748B',
        primary: '#FF6B00',          // Brand Orange
        success: '#16A34A',
      },
  };

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};