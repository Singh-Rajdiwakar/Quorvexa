import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PhoneCall, Video } from 'lucide-react';
import { getCallHistoryApi } from '../api/chatApi';
import { useChatStore } from '../store/chatStore';

function CallsPage() {
  const token = localStorage.getItem('quorvexa_access_token');
  const setActiveNav = useChatStore((state) => state.setActiveNav);
  if (!token) return <Navigate to="/login" replace />;

  useEffect(() => {
    setActiveNav('calls');
  }, [setActiveNav]);

  const callsQuery = useQuery({
    queryKey: ['call-history'],
    queryFn: () => getCallHistoryApi(1, 60)
  });

  return (
    <div className="mx-auto max-w-3xl p-6 text-slate-200">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Call History</h1>
        <Link className="focus-ring rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm" to="/chats">
          Back to chats
        </Link>
      </div>

      {callsQuery.isLoading && <p className="text-sm text-slate-300">Loading calls...</p>}
      {callsQuery.isError && <p className="text-sm text-red-300">Failed to load call history.</p>}
      {!callsQuery.isLoading && !callsQuery.isError && (callsQuery.data || []).length === 0 && (
        <p className="text-sm text-slate-400">No calls yet.</p>
      )}

      <div className="space-y-2">
        {(callsQuery.data || []).map((call) => (
          <div key={call._id} className="rounded-xl border border-slate-700 bg-slate-900/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm">
                {call.type === 'video' ? <Video size={16} /> : <PhoneCall size={16} />}
                <span className="font-medium text-slate-100">{call.type === 'video' ? 'Video' : 'Voice'} call</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">{call.status}</span>
              </div>
              <p className="text-xs text-slate-400">
                {call.startedAt ? new Date(call.startedAt).toLocaleString() : '--'}
              </p>
            </div>
            <p className="mt-1 text-xs text-slate-400">Duration: {call.durationSec || 0}s</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CallsPage;
