import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useChatStore } from '../store/chatStore';
import useI18n from '../hooks/useI18n';
import {
  changePasswordApi,
  deleteMyAccountApi,
  exportMyDataApi,
  getPushPublicKeyApi,
  logoutAllApi,
  logoutApi,
  meApi,
  sendPushTestApi,
  subscribePushApi,
  unsubscribePushApi,
  uploadFileApi,
  updateNotificationPrefsApi,
  updatePrivacyApi,
  updateProfileApi
} from '../api/chatApi';
import { getCurrentPushSubscription, subscribeToPush, unsubscribeFromPush } from '../utils/push';
import Avatar from '../components/Avatar/Avatar';
import { resolveMediaUrl } from '../utils/adapters';

function SettingsPage() {
  const navigate = useNavigate();
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [profileForm, setProfileForm] = useState({ name: '', bio: '', customStatus: '' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [privacyForm, setPrivacyForm] = useState({
    lastSeen: 'everyone',
    readReceipts: true,
    profilePhoto: 'everyone',
    aboutVisibility: 'everyone',
    whoCanAddToGroups: 'everyone',
    whoCanMessage: 'everyone'
  });
  const [notifForm, setNotifForm] = useState({
    inApp: true,
    mentionsOnly: false,
    sound: true
  });
  const [feedback, setFeedback] = useState('');
  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushPublicKey, setPushPublicKey] = useState('');
  const { theme, toggleTheme, language, setLanguage, setActiveNav } = useChatStore();
  const { t } = useI18n();
  const meQuery = useQuery({ queryKey: ['settings-me'], queryFn: meApi });
  const pushPublicKeyQuery = useQuery({
    queryKey: ['push-public-key'],
    queryFn: getPushPublicKeyApi
  });

  useEffect(() => {
    setActiveNav('settings');
  }, [setActiveNav]);

  useEffect(() => {
    const user = meQuery.data;
    if (!user) return;
    setProfileForm({
      name: user.name || '',
      bio: user.bio || '',
      customStatus: user.customStatus || ''
    });
    setAvatarPreview(resolveMediaUrl(user.avatarUrl || ''));
    setPrivacyForm((prev) => ({ ...prev, ...(user.privacy || {}) }));
    setNotifForm((prev) => ({ ...prev, ...(user.notificationPrefs || {}) }));
  }, [meQuery.data]);

  useEffect(() => {
    setPushSupported('serviceWorker' in navigator && 'PushManager' in window);
    getCurrentPushSubscription()
      .then((subscription) => setPushEnabled(Boolean(subscription)))
      .catch(() => setPushEnabled(false));
  }, []);

  useEffect(() => {
    if (!pushPublicKeyQuery.data?.enabled) return;
    setPushPublicKey(pushPublicKeyQuery.data.publicKey || '');
  }, [pushPublicKeyQuery.data]);
  const logoutMutation = useMutation({
    mutationFn: logoutApi,
    onSettled: () => {
      localStorage.removeItem('quorvexa_access_token');
      navigate('/login');
    }
  });
  const logoutAllMutation = useMutation({
    mutationFn: logoutAllApi,
    onSettled: () => {
      localStorage.removeItem('quorvexa_access_token');
      navigate('/login');
    }
  });
  const changePasswordMutation = useMutation({
    mutationFn: changePasswordApi,
    onSuccess: () => {
      setFeedback('Password changed. Please login again.');
      localStorage.removeItem('quorvexa_access_token');
      navigate('/login');
    },
    onError: (error) => {
      setFeedback(error?.response?.data?.message || 'Failed to change password');
    }
  });
  const profileMutation = useMutation({
    mutationFn: updateProfileApi,
    onSuccess: () => {
      setFeedback('Profile updated');
      meQuery.refetch();
    },
    onError: (error) => setFeedback(error?.response?.data?.message || 'Failed to update profile')
  });
  const privacyMutation = useMutation({
    mutationFn: updatePrivacyApi,
    onSuccess: () => setFeedback('Privacy settings updated'),
    onError: (error) => setFeedback(error?.response?.data?.message || 'Failed to update privacy')
  });
  const notifMutation = useMutation({
    mutationFn: updateNotificationPrefsApi,
    onSuccess: () => setFeedback('Notification settings updated'),
    onError: (error) => setFeedback(error?.response?.data?.message || 'Failed to update notifications')
  });
  const exportMutation = useMutation({
    mutationFn: exportMyDataApi,
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'quorvexa-export.json';
      a.click();
      URL.revokeObjectURL(url);
      setFeedback('Data export downloaded');
    },
    onError: (error) => setFeedback(error?.response?.data?.message || 'Failed to export data')
  });
  const deleteSoftMutation = useMutation({
    mutationFn: () => deleteMyAccountApi(false),
    onSuccess: () => {
      localStorage.removeItem('quorvexa_access_token');
      navigate('/login');
    }
  });
  const deleteHardMutation = useMutation({
    mutationFn: () => deleteMyAccountApi(true),
    onSuccess: () => {
      localStorage.removeItem('quorvexa_access_token');
      navigate('/login');
    }
  });
  const pushEnableMutation = useMutation({
    mutationFn: async () => {
      const subscription = await subscribeToPush(pushPublicKey);
      await subscribePushApi(subscription);
      return subscription;
    },
    onSuccess: () => {
      setPushEnabled(true);
      setFeedback('Push notifications enabled');
    },
    onError: (error) => {
      setFeedback(error?.response?.data?.message || error?.message || 'Failed to enable push');
    }
  });

  const pushDisableMutation = useMutation({
    mutationFn: async () => {
      const current = await unsubscribeFromPush();
      if (current?.endpoint) {
        await unsubscribePushApi(current.endpoint);
      }
    },
    onSuccess: () => {
      setPushEnabled(false);
      setFeedback('Push notifications disabled');
    },
    onError: (error) => {
      setFeedback(error?.response?.data?.message || error?.message || 'Failed to disable push');
    }
  });

  const pushTestMutation = useMutation({
    mutationFn: sendPushTestApi,
    onSuccess: () => setFeedback('Push test sent'),
    onError: (error) => setFeedback(error?.response?.data?.message || 'Failed to send push test')
  });

  return (
    <div className="mx-auto max-w-2xl p-6 text-slate-200">
      <div className="mb-4 flex items-center gap-2">
        <button
          className="focus-ring rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-sm"
          onClick={() => navigate('/chats')}
        >
          <span className="inline-flex items-center gap-1">
            <ArrowLeft size={16} />
            Back
          </span>
        </button>
        <h1 className="text-xl font-semibold">{t('settings')}</h1>
      </div>
      <button className="focus-ring mb-3 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2" onClick={toggleTheme}>
        Switch to {theme === 'dark' ? 'light' : 'dark'} mode
      </button>

      <div className="mb-4 rounded-xl border border-slate-700 bg-slate-900/50 p-4">
        <h2 className="mb-2 text-sm font-semibold">{t('language')}</h2>
        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className="focus-ring rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        >
          <option value="en">English</option>
          <option value="hi">Hindi</option>
          <option value="hinglish">Hinglish</option>
        </select>
      </div>

      <div className="mb-4 rounded-xl border border-slate-700 bg-slate-900/50 p-4">
        <h2 className="mb-2 text-sm font-semibold">{t('profile')}</h2>
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Avatar src={avatarPreview} name={profileForm.name || meQuery.data?.username || 'User'} size="lg" />
            <label className="focus-ring cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm">
              Change photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setAvatarFile(file);
                  setAvatarPreview(URL.createObjectURL(file));
                }}
              />
            </label>
          </div>
          <input
            value={profileForm.name}
            onChange={(e) => setProfileForm((s) => ({ ...s, name: e.target.value }))}
            placeholder="Name"
            className="focus-ring w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            value={profileForm.customStatus}
            onChange={(e) => setProfileForm((s) => ({ ...s, customStatus: e.target.value }))}
            placeholder="Custom status"
            className="focus-ring w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <textarea
            value={profileForm.bio}
            onChange={(e) => setProfileForm((s) => ({ ...s, bio: e.target.value }))}
            placeholder="Bio"
            className="focus-ring w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <button
            className="focus-ring rounded-xl bg-primary px-4 py-2 text-sm"
            onClick={async () => {
              try {
                let avatarUrl = meQuery.data?.avatarUrl || '';
                if (avatarFile) {
                  const uploaded = await uploadFileApi(avatarFile);
                  avatarUrl = uploaded.url || avatarUrl;
                }
                profileMutation.mutate({
                  ...profileForm,
                  avatarUrl
                });
                setAvatarFile(null);
              } catch (error) {
                setFeedback(error?.response?.data?.message || 'Failed to upload profile photo');
              }
            }}
          >
            Save profile
          </button>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-slate-700 bg-slate-900/50 p-4">
        <h2 className="mb-2 text-sm font-semibold">{t('privacy')}</h2>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={privacyForm.lastSeen}
            onChange={(e) => setPrivacyForm((s) => ({ ...s, lastSeen: e.target.value }))}
            className="focus-ring rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          >
            <option value="everyone">Last seen: everyone</option>
            <option value="contacts">Last seen: contacts</option>
            <option value="nobody">Last seen: nobody</option>
          </select>
          <select
            value={privacyForm.whoCanAddToGroups}
            onChange={(e) => setPrivacyForm((s) => ({ ...s, whoCanAddToGroups: e.target.value }))}
            className="focus-ring rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          >
            <option value="everyone">Add to groups: everyone</option>
            <option value="contacts">Add to groups: contacts</option>
            <option value="nobody">Add to groups: nobody</option>
          </select>
        </div>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={privacyForm.readReceipts}
            onChange={(e) => setPrivacyForm((s) => ({ ...s, readReceipts: e.target.checked }))}
          />
          Read receipts
        </label>
        <button className="focus-ring mt-2 rounded-xl bg-primary px-4 py-2 text-sm" onClick={() => privacyMutation.mutate(privacyForm)}>
          Save privacy
        </button>
      </div>

      <div className="mb-4 rounded-xl border border-slate-700 bg-slate-900/50 p-4">
        <h2 className="mb-2 text-sm font-semibold">{t('notifications')}</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={notifForm.inApp} onChange={(e) => setNotifForm((s) => ({ ...s, inApp: e.target.checked }))} />
          In-app notifications
        </label>
        <label className="mt-1 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={notifForm.mentionsOnly} onChange={(e) => setNotifForm((s) => ({ ...s, mentionsOnly: e.target.checked }))} />
          Mentions only
        </label>
        <label className="mt-1 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={notifForm.sound} onChange={(e) => setNotifForm((s) => ({ ...s, sound: e.target.checked }))} />
          Sound
        </label>
        <button className="focus-ring mt-2 rounded-xl bg-primary px-4 py-2 text-sm" onClick={() => notifMutation.mutate(notifForm)}>
          Save notifications
        </button>
      </div>

      <div className="mb-4 rounded-xl border border-slate-700 bg-slate-900/50 p-4">
        <h2 className="mb-2 text-sm font-semibold">{t('pushNotifications')}</h2>
        {!pushSupported && <p className="text-xs text-amber-300">Push is not supported in this browser.</p>}
        {pushSupported && !pushPublicKeyQuery.data?.enabled && (
          <p className="text-xs text-amber-300">Server VAPID keys are not configured yet.</p>
        )}
        {pushSupported && pushPublicKeyQuery.data?.enabled && (
          <div className="flex flex-wrap gap-2">
            <button
              className="focus-ring rounded-xl bg-primary px-4 py-2 text-sm disabled:opacity-60"
              disabled={pushEnableMutation.isPending || pushEnabled}
              onClick={() => pushEnableMutation.mutate()}
            >
              {pushEnableMutation.isPending ? 'Enabling...' : pushEnabled ? 'Enabled' : 'Enable push'}
            </button>
            <button
              className="focus-ring rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm disabled:opacity-60"
              disabled={pushDisableMutation.isPending || !pushEnabled}
              onClick={() => pushDisableMutation.mutate()}
            >
              {pushDisableMutation.isPending ? 'Disabling...' : 'Disable push'}
            </button>
            <button
              className="focus-ring rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200 disabled:opacity-60"
              disabled={pushTestMutation.isPending || !pushEnabled}
              onClick={() => pushTestMutation.mutate()}
            >
              {pushTestMutation.isPending ? 'Sending...' : 'Send test push'}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <button
          className="focus-ring w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-left"
          onClick={() => logoutMutation.mutate()}
        >
          Logout
        </button>
        <button
          className="focus-ring w-full rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-left text-red-300"
          onClick={() => logoutAllMutation.mutate()}
        >
          Logout all devices
        </button>
      </div>

      <div className="mt-5 rounded-xl border border-slate-700 bg-slate-900/50 p-4">
        <h2 className="mb-2 text-sm font-semibold">Change Password</h2>
        <div className="space-y-2">
          <input
            type="password"
            placeholder="Current password"
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm((s) => ({ ...s, currentPassword: e.target.value }))}
            className="focus-ring w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="New password (min 8 chars)"
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm((s) => ({ ...s, newPassword: e.target.value }))}
            className="focus-ring w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <button
            className="focus-ring rounded-xl bg-primary px-4 py-2 text-sm text-white disabled:opacity-60"
            disabled={
              changePasswordMutation.isPending ||
              passwordForm.currentPassword.length < 1 ||
              passwordForm.newPassword.length < 8
            }
            onClick={() => changePasswordMutation.mutate(passwordForm)}
          >
            {changePasswordMutation.isPending ? 'Updating...' : 'Update password'}
          </button>
          {feedback && <p className="text-xs text-emerald-300">{feedback}</p>}
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-slate-700 bg-slate-900/50 p-4">
        <h2 className="mb-2 text-sm font-semibold">Account Data</h2>
        <div className="space-y-2">
          <button className="focus-ring w-full rounded-xl border border-slate-700 px-4 py-2 text-left" onClick={() => exportMutation.mutate()}>
            Export my data
          </button>
          <button className="focus-ring w-full rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-left text-amber-300" onClick={() => deleteSoftMutation.mutate()}>
            Delete account (soft)
          </button>
          <button className="focus-ring w-full rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-left text-red-300" onClick={() => deleteHardMutation.mutate()}>
            Delete account (hard)
          </button>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
