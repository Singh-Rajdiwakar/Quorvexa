import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import { forbidden } from '../utils/errors.js';

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'is',
  'are',
  'to',
  'of',
  'in',
  'on',
  'and',
  'or',
  'for',
  'with',
  'it',
  'this',
  'that',
  'i',
  'you',
  'me',
  'my',
  'we',
  'our'
]);

async function assertChatMember(chatId, userId) {
  const chat = await Chat.findOne({ _id: chatId, 'members.userId': userId }).lean();
  if (!chat) throw forbidden('Not a member of this chat');
  return chat;
}

function buildRuleBasedSuggestions(text) {
  const source = String(text || '').toLowerCase().trim();
  if (!source) return ['Sounds good', 'Let me check', 'Can we discuss this soon?'];

  if (/\?$/.test(source) || source.includes('when') || source.includes('what') || source.includes('how')) {
    return ['I will share details in 5 mins.', 'Good question, let me confirm.', 'Can we quickly jump on call?'];
  }

  if (source.includes('thanks') || source.includes('thank you')) {
    return ['Always happy to help.', 'You are welcome.', 'Anytime.'];
  }

  if (source.includes('meeting') || source.includes('call')) {
    return ['Let us do it at 6:30 PM.', 'I can join in 10 minutes.', 'Please share the meeting link.'];
  }

  if (source.includes('file') || source.includes('doc') || source.includes('image')) {
    return ['Received, reviewing now.', 'Can you resend in PDF format?', 'I have uploaded the updated version.'];
  }

  return ['Got it.', 'Noted. I will update shortly.', 'Let us proceed with this plan.'];
}

function summarizeTopWords(messages) {
  const counter = new Map();
  messages.forEach((message) => {
    const words = String(message.text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 2 && !STOP_WORDS.has(word));

    words.forEach((word) => {
      counter.set(word, (counter.get(word) || 0) + 1);
    });
  });

  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
}

export async function getReplySuggestions(chatId, userId) {
  await assertChatMember(chatId, userId);

  const messages = await Message.find({ chatId })
    .sort({ createdAt: -1 })
    .limit(25)
    .lean();

  const lastIncoming = messages.find((message) => String(message.senderId) !== String(userId) && message.text?.trim());
  const baseText = lastIncoming?.text || messages[0]?.text || '';

  return {
    sourceMessageId: lastIncoming ? String(lastIncoming._id) : null,
    suggestions: buildRuleBasedSuggestions(baseText)
  };
}

export async function summarizeChat(chatId, userId, limit = 60) {
  await assertChatMember(chatId, userId);

  const messages = await Message.find({ chatId })
    .sort({ createdAt: -1 })
    .limit(Math.max(10, Math.min(limit, 200)))
    .lean();

  const ordered = [...messages].reverse();
  const textMessages = ordered.filter((message) => message.text?.trim());
  const topWords = summarizeTopWords(textMessages);
  const first = textMessages[0];
  const last = textMessages[textMessages.length - 1];

  const summaryLines = [];
  if (first?.text) summaryLines.push(`Conversation started with: "${first.text.slice(0, 90)}"`);
  if (last?.text) summaryLines.push(`Latest context: "${last.text.slice(0, 90)}"`);
  if (topWords.length) summaryLines.push(`Frequent topics: ${topWords.join(', ')}`);

  return {
    messageCount: messages.length,
    summary: summaryLines.join(' '),
    highlights: summaryLines,
    topWords,
    generatedAt: new Date().toISOString()
  };
}
