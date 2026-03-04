import { Info, Phone, Video, ArrowLeft } from 'lucide-react';
import Avatar from '../Avatar/Avatar';

function ChatHeader({
  chat,
  onToggleInfo,
  isMobile,
  mobileView,
  onBack,
  onStartVoiceCall,
  onStartVideoCall
}) {
  if (!chat) return null;

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-700/70 bg-slate-900/80 px-4 py-3 backdrop-blur">
      <div className="flex items-center gap-3">
        {isMobile && mobileView === 'chat' && (
          <button className="focus-ring rounded-lg p-2 text-slate-300 hover:bg-slate-800" onClick={onBack} aria-label="Back to chat list">
            <ArrowLeft size={18} />
          </button>
        )}
        <Avatar src={chat.avatar} name={chat.name} online={chat.online} />
        <div>
          <p className="text-sm font-semibold text-textMain">{chat.name}</p>
          <p className="text-xs text-slate-400">{chat.online ? 'Online now' : 'Last seen 2h ago'}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          className="focus-ring rounded-lg p-2 text-slate-300 hover:bg-slate-800"
          aria-label="Start voice call"
          onClick={onStartVoiceCall}
        >
          <Phone size={17} />
        </button>
        <button
          className="focus-ring rounded-lg p-2 text-slate-300 hover:bg-slate-800"
          aria-label="Start video call"
          onClick={onStartVideoCall}
        >
          <Video size={17} />
        </button>
        <button className="focus-ring rounded-lg p-2 text-slate-300 hover:bg-slate-800" onClick={onToggleInfo} aria-label="Open chat info">
          <Info size={17} />
        </button>
      </div>
    </header>
  );
}

export default ChatHeader;
