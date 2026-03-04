const SERVER_URL =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';

export function resolveMediaUrl(url) {
  if (!url) return '';
  const value = String(url).trim();
  if (!value) return '';

  const normalizedPath = value.replace(/\\/g, '/');
  if (normalizedPath.startsWith('/uploads/')) return `${SERVER_URL}${normalizedPath}`;
  if (!normalizedPath.startsWith('http')) return `${SERVER_URL}${normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`}`;

  try {
    const parsed = new URL(normalizedPath);
    if (parsed.pathname.startsWith('/uploads/')) {
      return `${SERVER_URL}${parsed.pathname}`;
    }
    return normalizedPath;
  } catch {
    return normalizedPath;
  }
}

export function adaptUser(user) {
  if (!user) return null;
  return {
    id: String(user._id || user.id),
    name: user.name || user.username || 'Unknown',
    avatar: resolveMediaUrl(user.avatarUrl)
  };
}

export function adaptChat(chat, currentUserId) {
  const rawMembers = chat.members || [];
  const members = rawMembers.map((m) => ({
    userId: String(m.userId?._id || m.userId),
    role: m.role,
    name: m.userId?.name || '',
    avatar: resolveMediaUrl(m.userId?.avatarUrl || '')
  }));

  const otherMember = members.find((m) => m.userId !== currentUserId);
  const meMember = members.find((m) => m.userId === currentUserId);
  const dmName = otherMember?.name || 'Direct chat';
  const dmAvatar = otherMember?.avatar || '';

  const lastType = chat.lastMessageId?.type || 'text';
  const fallbackLastMessageByType = {
    image: 'Photo',
    audio: 'Voice note',
    file: chat.lastMessageId?.fileMeta?.name || 'File',
    sticker: 'Sticker',
    text: ''
  };

  return {
    id: String(chat._id),
    type: chat.type,
    name: chat.type === 'group' ? chat.groupName || 'Unnamed Group' : dmName,
    avatar: chat.type === 'group' ? resolveMediaUrl(chat.groupAvatar || '') || dmAvatar : dmAvatar,
    online: false,
    timestamp: chat.lastMessageId?.createdAt
      ? new Date(chat.lastMessageId.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '',
    unreadCount: Number(chat.unreadCount || 0),
    lastMessage: chat.lastMessageId?.text || fallbackLastMessageByType[lastType] || 'No messages yet',
    members: members.map((m) => m.userId),
    memberDetails: members,
    myRole: meMember?.role || 'member'
  };
}

export function adaptMessage(message) {
  return {
    id: String(message._id || message.id),
    senderId: String(message.senderId?._id || message.senderId),
    text: message.text || '',
    type: message.type || 'text',
    mediaUrl: resolveMediaUrl(message.mediaUrl || ''),
    fileMeta: message.fileMeta || null,
    createdAt: message.createdAt || new Date().toISOString(),
    status: message.status || 'sent',
    edited: Boolean(message.editedAt),
    reactions: (message.reactions || []).map((r) => r.emoji || r),
    deliveredTo: (message.deliveredTo || []).map((id) => String(id)),
    seenBy: (message.seenBy || []).map((id) => String(id)),
    replyTo: null,
    tempId: message.clientTempId || ''
  };
}
