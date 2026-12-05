import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter';
import './styles/index.css';
import App from './App.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ShortcutsProvider } from './context/ShortcutsContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <ShortcutsProvider>
          <ToastProvider>
            <SettingsProvider>
              <App />
            </SettingsProvider>
          </ToastProvider>
        </ShortcutsProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
);
