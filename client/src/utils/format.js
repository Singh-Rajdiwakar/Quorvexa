export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatMessageTime(iso) {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
