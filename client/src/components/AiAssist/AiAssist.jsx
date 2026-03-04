import { Sparkles } from 'lucide-react';

function AiAssist({ suggestions = [], onUseSuggestion, onSummarize, summaryText = '', loadingSummary = false }) {
  return (
    <div className="border-b border-slate-700/50 bg-slate-900/40 px-4 py-2">
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-1 text-xs font-medium text-cyan-300">
          <Sparkles size={13} />
          AI Assist
        </p>
        <button
          className="focus-ring rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-[11px] text-cyan-100 disabled:opacity-60"
          onClick={onSummarize}
          disabled={loadingSummary}
        >
          {loadingSummary ? 'Summarizing...' : 'Summarize chat'}
        </button>
      </div>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((item) => (
            <button
              key={item}
              className="focus-ring rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
              onClick={() => onUseSuggestion(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      {summaryText && (
        <p className="mt-2 rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-[11px] text-slate-200">{summaryText}</p>
      )}
    </div>
  );
}

export default AiAssist;
