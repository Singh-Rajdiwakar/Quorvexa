import { create } from 'zustand';
import { MessageCircle, Phone, Settings, CirclePlay } from 'lucide-react';

const navItems = [
  { id: 'chats', icon: MessageCircle },
  { id: 'stories', icon: CirclePlay },
  { id: 'calls', icon: Phone },
  { id: 'settings', icon: Settings }
];

export const useChatStore = create((set) => ({
  theme: typeof window !== 'undefined' ? localStorage.getItem('quorvexa_theme') || 'dark' : 'dark',
  language: typeof window !== 'undefined' ? localStorage.getItem('quorvexa_lang') || 'en' : 'en',
  mobileView: 'list',
  activeNav: 'chats',
  navItems,
  activeChatId: null,
  rightPanelOpen: true,
  searchTerm: '',
  typingByChat: {},

  setSearchTerm: (searchTerm) => set({ searchTerm }),
  setActiveNav: (activeNav) => set({ activeNav }),
  setActiveChatId: (activeChatId) => set({ activeChatId }),
  toggleTheme: () =>
    set((s) => {
      const nextTheme = s.theme === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') localStorage.setItem('quorvexa_theme', nextTheme);
      return { theme: nextTheme };
    }),
  setLanguage: (language) =>
    set(() => {
      if (typeof window !== 'undefined') localStorage.setItem('quorvexa_lang', language);
      return { language };
    }),
  openChat: (chatId) => set({ activeChatId: chatId, mobileView: 'chat' }),
  backToList: () => set({ mobileView: 'list' }),
  toggleRightPanel: () => set((s) => ({ rightPanelOpen: !s.rightPanelOpen })),
  closeRightPanel: () => set({ rightPanelOpen: false }),
  setTyping: (chatId, isTyping) =>
    set((s) => ({
      typingByChat: { ...s.typingByChat, [chatId]: isTyping }
    }))
}));
