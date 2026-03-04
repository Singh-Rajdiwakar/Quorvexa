import { cn } from '../../utils/format';
import { useEffect, useMemo, useState } from 'react';

function Avatar({ src, name, size = 'md', online = false }) {
  const [failed, setFailed] = useState(false);
  const sizeMap = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base'
  };
  const canShowImage = Boolean(src) && !failed;
  const initials = useMemo(() => {
    const safeName = String(name || 'U').trim();
    if (!safeName) return 'U';
    const parts = safeName.split(/\s+/).slice(0, 2);
    return parts.map((part) => part.charAt(0).toUpperCase()).join('');
  }, [name]);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div className="relative inline-flex">
      {canShowImage ? (
        <img
          src={src}
          alt={name}
          className={cn('rounded-full border border-slate-500/40 object-cover', sizeMap[size])}
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          className={cn(
            'grid rounded-full border border-slate-500/40 bg-gradient-to-br from-indigo-500/60 to-cyan-500/60 font-semibold text-slate-100',
            sizeMap[size]
          )}
        >
          <span className="place-self-center">{initials}</span>
        </div>
      )}
      {online && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-appbg bg-emerald-400" />}
    </div>
  );
}

export default Avatar;
