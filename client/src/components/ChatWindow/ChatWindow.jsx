import ChatHeader from '../ChatHeader/ChatHeader';
import MessageList from '../MessageList/MessageList';
import Composer from '../Composer/Composer';
import AiAssist from '../AiAssist/AiAssist';

function ChatWindow({
  chat,
  messages,
  currentUserId,
  onSend,
  onUpload,
  onComposerError,
  onToggleInfo,
  typing,
  onTyping,
  messageSearchTerm,
  onMessageSearchChange,
  isMessagesLoading,
  isMobile,
  mobileView,
  onBack,
  onStartVoiceCall,
  onStartVideoCall,
  aiSuggestions,
  onUseAiSuggestion,
  onSummarizeChat,
  aiSummary,
  aiSummaryLoading
}) {
  if (!chat) {
    return <section className="glass hidden h-full items-center justify-center rounded-2xl lg:flex">Select a chat</section>;
  }

  if (isMobile && mobileView !== 'chat') return null;

  return (
    <section className="glass flex h-full min-h-0 flex-col rounded-2xl border border-slate-700/60">
      <ChatHeader
        chat={chat}
        onToggleInfo={onToggleInfo}
        isMobile={isMobile}
        mobileView={mobileView}
        onBack={onBack}
        onStartVoiceCall={onStartVoiceCall}
        onStartVideoCall={onStartVideoCall}
      />
      <div className="border-b border-slate-700/50 px-4 py-2">
        <input
          type="text"
          value={messageSearchTerm}
          onChange={(e) => onMessageSearchChange(e.target.value)}
          placeholder="Search in this chat..."
          className="focus-ring w-full rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-400"
        />
      </div>
      <AiAssist
        suggestions={aiSuggestions}
        onUseSuggestion={onUseAiSuggestion}
        onSummarize={onSummarizeChat}
        summaryText={aiSummary}
        loadingSummary={aiSummaryLoading}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MessageList
          messages={messages}
          currentUserId={currentUserId}
          typing={typing}
          isLoading={isMessagesLoading}
          searchTerm={messageSearchTerm}
          groupSize={chat.memberDetails?.length || 2}
        />
      </div>
      <Composer onSend={onSend} onUpload={onUpload} onTyping={onTyping} onError={onComposerError} />
    </section>
  );
}

export default ChatWindow;
