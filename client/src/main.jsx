import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App.jsx';
import './index.css';
import { clearServiceWorkerCache, registerServiceWorker } from './utils/push';
import { I18nProvider } from './i18n/I18nProvider';

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </I18nProvider>
    </QueryClientProvider>
  </React.StrictMode>
);

if (typeof window !== 'undefined') {
  if (import.meta.env.DEV) {
    clearServiceWorkerCache().catch(() => {});
  } else {
    registerServiceWorker().catch(() => {});
  }
}
