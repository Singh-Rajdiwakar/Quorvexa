import { Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react';

function CallModal({
  open,
  state,
  localStream,
  remoteStream,
  onAccept,
  onDecline,
  onEnd,
  onToggleMute,
  onToggleCamera
}) {
  if (!open || !state) return null;

  const showAccept = state.status === 'incoming';
  const canControlMedia = state.status === 'outgoing' || state.status === 'connecting' || state.status === 'in-call';

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="glass w-full max-w-xl rounded-2xl border border-slate-700 p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-lg font-semibold text-slate-100">{state.remoteName || 'Call'}</p>
            <p className="text-xs text-slate-400">
              {state.status === 'incoming' && `${state.type === 'video' ? 'Video' : 'Voice'} call incoming`}
              {state.status === 'outgoing' && 'Ringing...'}
              {state.status === 'connecting' && 'Connecting...'}
              {state.status === 'in-call' && 'In call'}
              {state.status === 'ended' && 'Call ended'}
            </p>
          </div>
          <button
            className="focus-ring rounded-lg border border-red-500/40 bg-red-500/10 p-2 text-red-200"
            onClick={onEnd}
            aria-label="End call"
          >
            <PhoneOff size={18} />
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-900/60">
            <video
              className="h-52 w-full bg-slate-900 object-cover"
              ref={(node) => {
                if (!node || !localStream) return;
                if (node.srcObject !== localStream) node.srcObject = localStream;
              }}
              autoPlay
              muted
              playsInline
            />
            <span className="absolute left-2 top-2 rounded bg-black/40 px-2 py-0.5 text-xs text-slate-200">You</span>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-900/60">
            <video
              className="h-52 w-full bg-slate-900 object-cover"
              ref={(node) => {
                if (!node || !remoteStream) return;
                if (node.srcObject !== remoteStream) node.srcObject = remoteStream;
              }}
              autoPlay
              playsInline
            />
            {!remoteStream && (
              <div className="grid h-52 place-items-center text-xs text-slate-400">Waiting for remote video/audio...</div>
            )}
            <span className="absolute left-2 top-2 rounded bg-black/40 px-2 py-0.5 text-xs text-slate-200">
              {state.remoteName || 'Remote'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-3">
          {showAccept ? (
            <>
              <button
                className="focus-ring rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-200"
                onClick={onDecline}
              >
                Decline
              </button>
              <button
                className="focus-ring rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white"
                onClick={onAccept}
              >
                Accept
              </button>
            </>
          ) : (
            <>
              <button
                className="focus-ring rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-slate-200 disabled:opacity-60"
                onClick={onToggleMute}
                disabled={!canControlMedia}
              >
                {state.isMuted ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              <button
                className="focus-ring rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-slate-200 disabled:opacity-60"
                onClick={onToggleCamera}
                disabled={!canControlMedia || state.type !== 'video'}
              >
                {state.isCameraOff ? <VideoOff size={18} /> : <Video size={18} />}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CallModal;
