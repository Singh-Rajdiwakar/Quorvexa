function UploadPreview({ file, previewUrl, progress = 0, onClear }) {
  if (!file) return null;

  return (
    <div className="rounded-xl border border-dashed border-slate-600 bg-slate-900/50 p-3 text-xs text-slate-300">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="truncate">{file.name}</p>
        <button className="focus-ring rounded px-2 py-1 text-[11px] hover:bg-slate-700" onClick={onClear}>
          Remove
        </button>
      </div>
      {previewUrl && <img src={previewUrl} alt="upload preview" className="mb-2 h-24 w-full rounded-lg object-cover" />}
      <div className="h-1.5 rounded-full bg-slate-700">
        <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-slate-400">{progress}% uploaded</p>
    </div>
  );
}

export default UploadPreview;
