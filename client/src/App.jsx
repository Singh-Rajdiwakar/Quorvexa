import { Navigate, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Login from './pages/Login';
import ChatsPage from './pages/Chats';
import ChatRoom from './pages/ChatRoom';
import SettingsPage from './pages/Settings';
import CallsPage from './pages/Calls';
import StoriesPage from './pages/Stories';
import { useChatStore } from './store/chatStore';
import useI18n from './hooks/useI18n';

function App() {
  const theme = useChatStore((s) => s.theme);
  const { t } = useI18n();
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <div className={theme === 'light' ? 'theme-light' : 'theme-dark'}>
      {!online && (
        <div className="fixed left-1/2 top-3 z-[100] -translate-x-1/2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs text-amber-100">
          {t('offline')}
        </div>
      )}
      <Routes>
        <Route path="/" element={<Navigate to="/chats" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/chats" element={<ChatsPage />} />
        <Route path="/chats/:chatId" element={<ChatRoom />} />
        <Route path="/stories" element={<StoriesPage />} />
        <Route path="/calls" element={<CallsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </div>
  );
}

export default App;
