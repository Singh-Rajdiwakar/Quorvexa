import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, ImageOff, Trash2 } from 'lucide-react';
import { createStoryApi, deleteStoryApi, meApi, storiesFeedApi, uploadFileApi, viewStoryApi } from '../api/chatApi';
import { useChatStore } from '../store/chatStore';
import { resolveMediaUrl } from '../utils/adapters';
import Avatar from '../components/Avatar/Avatar';

function normalizeMedia(url) {
  return resolveMediaUrl(url);
}

function StoryImage({ src }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="mb-2 grid h-36 w-full place-items-center rounded-lg border border-slate-700 bg-slate-900/60 text-slate-300">
        <span className="inline-flex items-center gap-1 text-xs">
          <ImageOff size={14} />
          Unable to load image
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt="story"
      className="mb-2 h-36 w-full rounded-lg object-cover"
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}

function StoriesPage() {
  const token = localStorage.getItem('quorvexa_access_token');
  const setActiveNav = useChatStore((state) => state.setActiveNav);
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [background, setBackground] = useState('from-indigo-600 to-cyan-500');
  const [mediaFile, setMediaFile] = useState(null);

  if (!token) return <Navigate to="/login" replace />;

  useEffect(() => {
    setActiveNav('stories');
  }, [setActiveNav]);

  const storiesQuery = useQuery({
    queryKey: ['stories-feed'],
    queryFn: storiesFeedApi
  });
  const meQuery = useQuery({ queryKey: ['me-for-stories'], queryFn: meApi });

  const groupedStories = useMemo(() => {
    const byUser = new Map();
    (storiesQuery.data || []).forEach((story) => {
      const userId = String(story.userId?._id || story.userId);
      if (!byUser.has(userId)) byUser.set(userId, []);
      byUser.get(userId).push(story);
    });
    return [...byUser.entries()].map(([userId, stories]) => ({
      userId,
      user: stories[0]?.userId || {},
      stories
    }));
  }, [storiesQuery.data]);

  const createMutation = useMutation({
    mutationFn: async () => {
      let mediaUrl = '';
      if (mediaFile) {
        const uploaded = await uploadFileApi(mediaFile);
        mediaUrl = uploaded.url || '';
      }

      return createStoryApi({
        text: text.trim(),
        mediaUrl,
        background
      });
    },
    onSuccess: () => {
      setText('');
      setMediaFile(null);
      queryClient.invalidateQueries({ queryKey: ['stories-feed'] });
    }
  });

  const viewMutation = useMutation({
    mutationFn: (storyId) => viewStoryApi(storyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stories-feed'] })
  });

  const deleteMutation = useMutation({
    mutationFn: (storyId) => deleteStoryApi(storyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stories-feed'] })
  });

  return (
    <div className="mx-auto max-w-5xl p-6 text-slate-200">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Stories</h1>
        <Link className="focus-ring rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm" to="/chats">
          Back to chats
        </Link>
      </div>

      <div className="mb-5 rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
        <h2 className="mb-2 text-sm font-semibold">Create Story</h2>
        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <div className="space-y-2">
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Write a status..."
              className="focus-ring h-24 w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <select
              value={background}
              onChange={(event) => setBackground(event.target.value)}
              className="focus-ring rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="from-indigo-600 to-cyan-500">Indigo Cyan</option>
              <option value="from-emerald-600 to-teal-500">Emerald Teal</option>
              <option value="from-rose-600 to-orange-500">Rose Orange</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="focus-ring flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm">
              <Camera size={16} />
              <span>{mediaFile ? mediaFile.name : 'Attach image'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => setMediaFile(event.target.files?.[0] || null)}
              />
            </label>
            <button
              className="focus-ring w-full rounded-xl bg-primary px-4 py-2 text-sm font-medium disabled:opacity-60"
              disabled={createMutation.isPending || (!text.trim() && !mediaFile)}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? 'Publishing...' : 'Publish Story'}
            </button>
          </div>
        </div>
      </div>

      {storiesQuery.isLoading && <p className="text-sm text-slate-400">Loading stories...</p>}
      {storiesQuery.isError && <p className="text-sm text-red-300">Failed to load stories.</p>}

      <div className="space-y-4">
        {groupedStories.map((group) => (
          <div key={group.userId} className="rounded-2xl border border-slate-700 bg-slate-900/50 p-3">
            <div className="mb-3 flex items-center gap-2">
              <Avatar src={normalizeMedia(group.user?.avatarUrl)} name={group.user?.name || group.user?.username || 'User'} size="sm" />
              <p className="text-sm font-medium">{group.user?.name || group.user?.username || 'User'}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.stories.map((story) => (
                <article
                  key={story._id}
                  className={`relative overflow-hidden rounded-xl border border-slate-700 p-3 ${
                    story.type === 'text' ? `bg-gradient-to-br ${story.background || 'from-indigo-600 to-cyan-500'}` : 'bg-slate-800'
                  }`}
                >
                  {story.type === 'image' && (
                    <StoryImage src={normalizeMedia(story.mediaUrl)} />
                  )}
                  {story.text && <p className="text-sm text-slate-100">{story.text}</p>}
                  <div className="mt-3 flex items-center justify-between">
                    <button
                      className="focus-ring rounded border border-slate-600 bg-slate-900/50 px-2 py-1 text-xs"
                      onClick={() => viewMutation.mutate(story._id)}
                    >
                      {story.hasViewed ? 'Viewed' : 'Mark viewed'}
                    </button>
                    {String(story.userId?._id || story.userId) === String(meQuery.data?._id || '') && (
                      <button
                        className="focus-ring rounded border border-red-500/40 bg-red-500/10 p-1 text-red-200"
                        onClick={() => deleteMutation.mutate(story._id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StoriesPage;
