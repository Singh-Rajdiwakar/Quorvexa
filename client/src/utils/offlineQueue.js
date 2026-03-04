const OFFLINE_QUEUE_KEY = 'quorvexa_offline_message_queue_v1';

function readQueue() {
  try {
    const parsed = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items) {
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items));
}

export function enqueueOfflineMessage(message) {
  const queue = readQueue();
  queue.push({
    ...message,
    queuedAt: new Date().toISOString()
  });
  writeQueue(queue);
  return queue.length;
}

export function getOfflineQueue() {
  return readQueue();
}

export function clearOfflineQueue() {
  writeQueue([]);
}

export async function flushOfflineQueue(sendFn) {
  const queue = readQueue();
  if (!queue.length) return { flushed: 0, remaining: 0 };

  const remaining = [];
  let flushed = 0;

  for (const item of queue) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await sendFn(item);
      flushed += 1;
    } catch {
      remaining.push(item);
    }
  }

  writeQueue(remaining);
  return { flushed, remaining: remaining.length };
}
