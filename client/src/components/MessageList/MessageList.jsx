import MessageBubble from '../MessageBubble/MessageBubble';

function MessageList({ messages, currentUserId, typing, isLoading = false, searchTerm = '', groupSize = 2 }) {
  if (isLoading) {
    return (
      <div className="space-y-3 px-4 py-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={`msg-skeleton-${i}`}
            className={`h-12 animate-pulse rounded-xl bg-slate-800/60 ${i % 2 ? 'ml-12' : 'mr-12'}`}
          />
        ))}
      </div>
    );
  }

  if (!messages?.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-slate-400">
        {searchTerm.trim() ? 'No messages match your search.' : 'No messages yet. Say hello to start the conversation.'}
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 py-4">
      <div className="flex justify-center">
        <span className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-xs text-slate-400">Today</span>
      </div>
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} isMine={m.senderId === currentUserId} groupSize={groupSize} />
      ))}
      {typing && <p className="text-xs text-accent">Typing...</p>}
    </div>
  );
}

export default MessageList;
