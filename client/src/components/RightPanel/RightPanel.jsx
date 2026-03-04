import { useEffect, useState } from 'react';
import { Ban, Flag, BellOff, ImageOff } from 'lucide-react';
import Avatar from '../Avatar/Avatar';
import { cn } from '../../utils/format';

function SharedMediaThumb({ item }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [item.url]);

  return (
    <a href={item.url} target="_blank" rel="noreferrer">
      {item.type === 'image' && !failed ? (
        <img
          src={item.url}
          alt={item.name || 'shared media'}
          className="h-20 w-full rounded-lg object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="grid h-20 w-full place-items-center rounded-lg border border-slate-700 bg-slate-900/70 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1">
            <ImageOff size={14} />
            {item.name || 'Open media'}
          </span>
        </div>
      )}
    </a>
  );
}

function RightPanel({
  open,
  chat,
  sharedMedia = [],
  currentUserId,
  onClose,
  isMobile,
  memberSearch,
  onMemberSearchChange,
  memberSearchResults,
  onAddMember,
  onRemoveMember,
  onRoleChange,
  isManaging,
  onToggleMute,
  onBlockUser,
  onUnblockUser,
  isUserBlocked = false,
  onReportUser
}) {
  if (!open || !chat) return null;
  const canManage = chat.type === 'group' && ['owner', 'admin'].includes(chat.myRole);

  return (
    <aside
      className={cn(
        'glass animate-fadeSlide h-full overflow-y-auto rounded-2xl border border-slate-700/60 p-4',
        isMobile ? 'fixed inset-4 z-40' : 'w-[320px]'
      )}
      aria-label="Chat details panel"
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textMain">Chat Info</h3>
        <button className="focus-ring rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-slate-700" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/60 p-3">
        <Avatar src={chat.avatar} name={chat.name} size="lg" online={chat.online} />
        <div>
          <p className="font-medium">{chat.name}</p>
          <p className="text-xs text-slate-400">
            {chat.type === 'group' ? `${chat.memberDetails?.length || 0} members` : 'Direct message'}
          </p>
        </div>
      </div>

      {chat.type === 'group' && (
        <div className="mb-4">
          <h4 className="mb-2 text-xs uppercase tracking-wide text-slate-400">Members</h4>
          <div className="max-h-48 space-y-2 overflow-y-auto">
            {(chat.memberDetails || []).map((member) => (
              <div key={member.userId} className="rounded-lg border border-slate-700 bg-slate-900/60 p-2">
                <div className="mb-1 flex items-center gap-2">
                  <Avatar
                    src={member.avatar}
                    name={member.name || member.userId}
                    size="sm"
                  />
                  <p className="truncate text-xs text-slate-200">{member.name || member.userId}</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    className="focus-ring flex-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-200"
                    value={member.role}
                    disabled={!canManage || member.userId === currentUserId || member.role === 'owner' || isManaging}
                    onChange={(e) => onRoleChange(member.userId, e.target.value)}
                  >
                    <option value="owner">owner</option>
                    <option value="admin">admin</option>
                    <option value="moderator">moderator</option>
                    <option value="member">member</option>
                  </select>
                  <button
                    className="focus-ring rounded border border-red-500/40 px-2 py-1 text-[11px] text-red-300 disabled:opacity-50"
                    disabled={!canManage || member.role === 'owner' || member.userId === currentUserId || isManaging}
                    onClick={() => onRemoveMember(member.userId)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {canManage && (
            <div className="mt-2 space-y-2">
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => onMemberSearchChange(e.target.value)}
                placeholder="Add members by name/username"
                className="focus-ring w-full rounded-lg border border-slate-700 bg-slate-900/60 px-2 py-1.5 text-xs"
              />
              <div className="max-h-24 space-y-1 overflow-y-auto">
                {(memberSearchResults || []).map((user) => (
                  <button
                    key={user._id}
                    className="focus-ring flex w-full items-center justify-between rounded border border-slate-700 bg-slate-900/50 px-2 py-1 text-xs hover:bg-slate-800/70"
                    onClick={() => onAddMember(user._id)}
                    disabled={isManaging}
                  >
                    <span>{user.name}</span>
                    <span className="text-primary">Add</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mb-4">
        <h4 className="mb-2 text-xs uppercase tracking-wide text-slate-400">Shared Media</h4>
        {sharedMedia.length === 0 ? (
          <p className="rounded-lg border border-slate-700 bg-slate-900/50 px-3 py-2 text-xs text-slate-400">
            No shared media yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {sharedMedia.slice(0, 12).map((m) => <SharedMediaThumb key={m.id} item={m} />)}
          </div>
        )}
      </div>

      <button
        className="focus-ring mb-2 flex w-full items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
        onClick={onToggleMute}
      >
        <BellOff size={16} /> Mute notifications
      </button>
      {isUserBlocked ? (
        <button
          className="focus-ring mb-2 flex w-full items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200 hover:bg-emerald-500/20"
          onClick={onUnblockUser}
        >
          <Ban size={16} /> Unblock user
        </button>
      ) : (
        <button
          className="focus-ring mb-2 flex w-full items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300 hover:bg-red-500/20"
          onClick={onBlockUser}
        >
          <Ban size={16} /> Block user
        </button>
      )}
      <button
        className="focus-ring flex w-full items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300 hover:bg-amber-500/20"
        onClick={onReportUser}
      >
        <Flag size={16} /> Report chat
      </button>
    </aside>
  );
}

export default RightPanel;
