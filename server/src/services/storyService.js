import Story from '../models/Story.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';

const DEFAULT_LIFETIME_HOURS = 24;

function buildExpiry(hours = DEFAULT_LIFETIME_HOURS) {
  const safeHours = Math.max(1, Math.min(Number(hours || DEFAULT_LIFETIME_HOURS), 48));
  return new Date(Date.now() + safeHours * 60 * 60 * 1000);
}

export async function getStoryFeed(userId) {
  const now = new Date();
  const stories = await Story.find({ expiresAt: { $gt: now } })
    .populate('userId', 'name username avatarUrl')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return stories.map((story) => ({
    ...story,
    hasViewed: (story.viewers || []).some((viewer) => String(viewer.userId) === String(userId))
  }));
}

export async function createStory(userId, payload) {
  const text = String(payload.text || '').trim();
  const mediaUrl = String(payload.mediaUrl || '').trim();
  if (!text && !mediaUrl) throw badRequest('Story needs text or media');

  const type = mediaUrl ? 'image' : 'text';
  const story = await Story.create({
    userId,
    type,
    text: text.slice(0, 500),
    mediaUrl,
    background: String(payload.background || 'from-indigo-600 to-cyan-500'),
    expiresAt: buildExpiry(payload.expireHours)
  });

  return story;
}

export async function markViewed(storyId, userId) {
  const story = await Story.findByIdAndUpdate(
    storyId,
    {
      $addToSet: {
        viewers: { userId, viewedAt: new Date() }
      }
    },
    { new: true }
  ).lean();

  if (!story) throw notFound('Story');
  return story;
}

export async function removeStory(storyId, userId) {
  const story = await Story.findById(storyId);
  if (!story) throw notFound('Story');
  if (String(story.userId) !== String(userId)) throw forbidden('Can only delete your own story');

  await Story.deleteOne({ _id: storyId });
}
