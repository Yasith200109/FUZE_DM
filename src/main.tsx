import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import './styles/tokens.css';
import './index.css';
import './styles/foundation.css';
import './styles/f7-polish.css';
import './styles/f10-hardening.css';
const mountNode = document.getElementById('root');
if (!mountNode) {
  throw new Error('FUZE could not find its application mount node.');
}
ReactDOM.createRoot(mountNode).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
