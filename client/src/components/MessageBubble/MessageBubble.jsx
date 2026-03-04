import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCheck, FileArchive, FileAudio, FileText, ImageOff } from 'lucide-react';
import { cn, formatMessageTime } from '../../utils/format';

function MessageBubble({ message, isMine, groupSize = 2 }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [message.mediaUrl]);

  const statusIcon = {
    sent: <Check size={13} className="text-indigo-200/90" />,
    delivered: <CheckCheck size={13} className="text-indigo-200/90" />,
    seen: <CheckCheck size={13} className="text-cyan-300" />
  };
  const deliveredCount = message.deliveredTo?.length || 0;
  const seenCount = message.seenBy?.length || 0;
  const isGroup = groupSize > 2;

  const FileIcon = useMemo(() => {
    if (message.fileMeta?.mimeType?.startsWith('audio/')) return FileAudio;
    if (message.fileMeta?.mimeType?.includes('zip')) return FileArchive;
    return FileText;
  }, [message.fileMeta?.mimeType]);

  const stickerText = message.type === 'sticker' ? (message.text || '\u{1F642}') : '';

  return (
    <div className={cn('flex animate-bubbleIn', isMine ? 'justify-end' : 'justify-start')}>
      <article
        className={cn(
          'max-w-[78%] rounded-2xl border px-3 py-2 shadow-soft',
          isMine
            ? 'border-primary/40 bg-gradient-to-br from-indigo-500/80 to-indigo-600/80 text-indigo-50'
            : 'border-slate-700 bg-slate-800 text-slate-100'
        )}
      >
        {message.replyTo && (
          <div className="mb-2 rounded-lg border-l-2 border-accent bg-black/20 px-2 py-1 text-xs text-slate-200">
            <p className="font-medium">Replying to {message.replyTo.sender}</p>
            <p className="truncate opacity-80">{message.replyTo.text}</p>
          </div>
        )}

        {message.type === 'sticker' ? (
          <p className="text-5xl leading-none">{stickerText}</p>
        ) : (
          message.text && <p className="text-sm leading-relaxed">{message.text}</p>
        )}

        {message.mediaUrl && (
          <div className="mt-2">
            {message.type === 'image' && !imageFailed ? (
              <img
                src={message.mediaUrl}
                alt={message.fileMeta?.name || 'shared image'}
                className="max-h-56 w-full rounded-lg object-cover"
                onError={() => setImageFailed(true)}
                loading="lazy"
              />
            ) : message.type === 'audio' ? (
              <audio controls preload="metadata" className="h-10 w-full max-w-[320px] rounded-lg">
                <source src={message.mediaUrl} type={message.fileMeta?.mimeType || 'audio/webm'} />
              </audio>
            ) : (
              <a
                href={message.mediaUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-black/20 px-2 py-1 text-xs underline"
              >
                {message.type === 'image' ? <ImageOff size={12} /> : <FileIcon size={12} />}
                {message.fileMeta?.name || (message.type === 'image' ? 'Open image' : 'Open file')}
              </a>
            )}
          </div>
        )}

        {message.reactions?.length > 0 && (
          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5 text-xs">
            {message.reactions.map((r, i) => (
              <span key={`${message.id}-reaction-${i}`}>{r}</span>
            ))}
          </div>
        )}

        <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-indigo-100/80">
          {message.edited && <span>edited</span>}
          <span>{formatMessageTime(message.createdAt)}</span>
          {isMine && statusIcon[message.status]}
          {isMine && isGroup && (
            <span className="ml-1 text-[10px] opacity-90">
              d:{Math.max(0, deliveredCount - 1)} s:{Math.max(0, seenCount - 1)}
            </span>
          )}
        </div>
      </article>
    </div>
  );
}

export default MessageBubble;
