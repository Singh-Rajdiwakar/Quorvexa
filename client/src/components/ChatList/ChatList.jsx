import { Plus, Search } from 'lucide-react';
import Avatar from '../Avatar/Avatar';
import { cn } from '../../utils/format';

function ChatList({
  chats,
  activeChatId,
  onOpenChat,
  onOpenCreateChat,
  searchTerm,
  onSearchTermChange,
  isLoading = false,
  error = '',
  isMobile,
  mobileView
}) {
  if (isMobile && mobileView === 'chat') return null;

  const filtered = chats.filter((chat) => {
    const v = searchTerm.toLowerCase();
    return chat.name.toLowerCase().includes(v) || chat.lastMessage.toLowerCase().includes(v);
  });

  return (
    <section className="glass h-full rounded-2xl border border-slate-700/60">
      <header className="flex items-center justify-between border-b border-slate-700/70 px-5 py-4">
        <h1 className="text-lg font-semibold text-textMain">Chats</h1>
        <button
          className="focus-ring rounded-xl bg-primary/20 p-2 text-primary transition hover:bg-primary/30"
          aria-label="New chat"
          onClick={onOpenCreateChat}
        >
          <Plus size={16} />
        </button>
      </header>

      <div className="px-4 py-3">
        <label className="relative block">
          <Search size={16} className="pointer-events-none absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchTermChange(e.target.value)}
            placeholder="Search chats"
            className="focus-ring w-full rounded-xl border border-slate-700 bg-slate-900/60 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-400"
            aria-label="Search chats"
          />
        </label>
      </div>

      <div className="max-h-[calc(100vh-180px)] space-y-1 overflow-y-auto px-2 pb-3">
        {isLoading &&
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={`chat-skeleton-${i}`}
              className="h-14 animate-pulse rounded-xl border border-slate-700/60 bg-slate-800/50"
            />
          ))}
        {error && !isLoading && <p className="px-2 text-xs text-red-300">{error}</p>}
        {!isLoading && !error && filtered.length === 0 && (
          <p className="px-2 text-xs text-slate-400">No chats found. Start one with the + button.</p>
        )}
        {filtered.map((chat) => {
          const active = chat.id === activeChatId;
          return (
            <button
              key={chat.id}
              onClick={() => onOpenChat(chat.id)}
              className={cn(
                'focus-ring flex w-full items-start gap-3 rounded-xl border border-transparent px-3 py-2 text-left transition duration-200 hover:-translate-y-0.5 hover:bg-slate-800/60',
                active && 'border-primary/50 bg-primary/15 shadow-glow'
              )}
              aria-label={`Open chat with ${chat.name}`}
            >
              <Avatar src={chat.avatar} name={chat.name} online={chat.online} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-textMain">{chat.name}</p>
                  <span className="text-xs text-slate-400">{chat.timestamp}</span>
                </div>
                <p className="truncate text-xs text-slate-400">{chat.lastMessage}</p>
              </div>
              {chat.unreadCount > 0 && (
                <span className="mt-1 rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-semibold text-accent">
                  {chat.unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default ChatList;
