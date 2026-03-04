import { Paperclip, Smile, Mic, SendHorizontal, Sticker, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import EmojiPicker from 'emoji-picker-react';
import UploadPreview from '../UploadPreview/UploadPreview';
import { stickerPack } from '../../data/stickers';
import { useEscape } from '../../hooks/useEscape';

function Composer({ onSend, onUpload, onError, disabled = false, onTyping }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const textRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordingStreamRef = useRef(null);
  const recordingTimerRef = useRef(null);

  useEscape(
    () => {
      setEmojiOpen(false);
      setStickerOpen(false);
    },
    emojiOpen || stickerOpen
  );

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 130)}px`;
  }, [text]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (recordingStreamRef.current) {
        recordingStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const send = async ({ forceText, forceFile, messageType } = {}) => {
    const outgoingText = forceText ?? text;
    const outgoingFile = forceFile ?? file;
    if (!outgoingText.trim() && !outgoingFile && messageType !== 'sticker') return;

    let attachment = null;
    try {
      if (outgoingFile && onUpload) {
        setUploading(true);
        let attempt = 0;
        let uploaded = null;
        while (attempt < 3 && !uploaded) {
          try {
            uploaded = await onUpload(outgoingFile, (progress) => setUploadProgress(progress));
          } catch (error) {
            attempt += 1;
            if (attempt >= 3) throw error;
          }
        }
        setUploadProgress(100);
        attachment = uploaded;
      }
    } catch {
      onError?.('Upload failed. Please retry.');
      return;
    } finally {
      setUploading(false);
    }

    try {
      onSend({ text: outgoingText, attachment, messageType });
    } catch {
      onError?.('Failed to send message.');
      return;
    }

    setText('');
    clearFile();
    onTyping?.(false);
  };

  const handleEmojiClick = (emojiData) => {
    const emoji = emojiData?.emoji || '';
    if (!emoji) return;
    setText((prev) => `${prev}${emoji}`);
    onTyping?.(true);
  };

  const sendSticker = (emoji) => {
    send({ forceText: emoji, forceFile: null, messageType: 'sticker' });
    setStickerOpen(false);
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError?.('Voice note is not supported on this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;

      const chunks = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = () => {
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        setIsRecording(false);

        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size === 0) {
          onError?.('Voice note is empty.');
        } else {
          const audioFile = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type || 'audio/webm' });
          send({ forceText: '', forceFile: audioFile, messageType: 'audio' });
        }

        if (recordingStreamRef.current) {
          recordingStreamRef.current.getTracks().forEach((track) => track.stop());
          recordingStreamRef.current = null;
        }
      };

      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
      recordingTimerRef.current = setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      onError?.(error?.message || 'Could not start recording.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    startRecording();
  };

  return (
    <div className="border-t border-slate-700/70 bg-slate-900/80 px-3 pb-3 pt-2 backdrop-blur">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
        <span>Typing indicator appears here during live socket typing events.</span>
        {isRecording && (
          <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-red-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
            Recording {recordSeconds}s
          </span>
        )}
      </div>

      {(emojiOpen || stickerOpen) && (
        <div className="mb-2 rounded-2xl border border-slate-700 bg-slate-900/95 p-2">
          <div className="mb-2 flex items-center gap-2">
            <button
              className={`focus-ring rounded-lg px-2 py-1 text-xs ${emojiOpen ? 'bg-primary/20 text-primary' : 'text-slate-300'}`}
              onClick={() => {
                setEmojiOpen(true);
                setStickerOpen(false);
              }}
            >
              Emoji
            </button>
            <button
              className={`focus-ring rounded-lg px-2 py-1 text-xs ${stickerOpen ? 'bg-primary/20 text-primary' : 'text-slate-300'}`}
              onClick={() => {
                setStickerOpen(true);
                setEmojiOpen(false);
              }}
            >
              Stickers
            </button>
            <button
              className="focus-ring ml-auto rounded-lg p-1 text-slate-300 hover:bg-slate-800"
              onClick={() => {
                setEmojiOpen(false);
                setStickerOpen(false);
              }}
              aria-label="Close picker"
            >
              <X size={14} />
            </button>
          </div>

          {emojiOpen && (
            <div className="max-h-80 overflow-y-auto rounded-xl">
              <EmojiPicker
                lazyLoadEmojis
                searchDisabled={false}
                skinTonesDisabled={false}
                onEmojiClick={handleEmojiClick}
                theme="dark"
                width="100%"
                height={300}
                previewConfig={{ showPreview: false }}
              />
            </div>
          )}

          {stickerOpen && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {stickerPack.map((sticker) => (
                <button
                  key={sticker.id}
                  className="focus-ring rounded-xl border border-slate-700 bg-slate-800/70 p-2 text-center hover:bg-slate-700"
                  onClick={() => sendSticker(sticker.emoji)}
                  title={sticker.label}
                >
                  <span className="block text-2xl">{sticker.emoji}</span>
                  <span className="mt-1 block text-[10px] text-slate-400">{sticker.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex items-end gap-2 rounded-2xl border border-slate-700 bg-slate-800/80 p-2">
        <button
          className="focus-ring rounded-lg p-2 text-slate-300 hover:bg-slate-700"
          aria-label="Open emoji picker"
          onClick={() => {
            setEmojiOpen((prev) => !prev);
            if (!emojiOpen) setStickerOpen(false);
          }}
        >
          <Smile size={18} />
        </button>
        <button
          className="focus-ring rounded-lg p-2 text-slate-300 hover:bg-slate-700"
          aria-label="Open sticker picker"
          onClick={() => {
            setStickerOpen((prev) => !prev);
            if (!stickerOpen) setEmojiOpen(false);
          }}
        >
          <Sticker size={18} />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            if (!selected) return;
            clearFile();
            setFile(selected);
            if (selected.type?.startsWith('image/')) {
              setPreviewUrl(URL.createObjectURL(selected));
            }
          }}
        />
        <button
          className="focus-ring rounded-lg p-2 text-slate-300 hover:bg-slate-700"
          aria-label="Attach file"
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip size={18} />
        </button>

        <textarea
          ref={textRef}
          rows={1}
          value={text}
          onChange={(e) => {
            const next = e.target.value;
            setText(next);
            onTyping?.(Boolean(next.trim()));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Type a message..."
          className="focus-ring max-h-[130px] min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-100 placeholder:text-slate-400"
          aria-label="Message input"
        />

        <button
          className={`focus-ring rounded-lg p-2 ${isRecording ? 'bg-red-500/20 text-red-300' : 'text-slate-300 hover:bg-slate-700'}`}
          aria-label="Record voice note"
          onClick={toggleRecording}
          title={isRecording ? 'Stop recording' : 'Start voice note'}
        >
          <Mic size={18} />
        </button>
        <button
          disabled={disabled || uploading || (!text.trim() && !file)}
          onClick={() => send()}
          className="focus-ring rounded-xl bg-primary px-3 py-2 text-white transition hover:-translate-y-0.5 hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          <SendHorizontal size={18} />
        </button>
      </div>
      <div className="mt-2">
        <UploadPreview file={file} previewUrl={previewUrl} progress={uploadProgress} onClear={clearFile} />
      </div>
    </div>
  );
}

export default Composer;
