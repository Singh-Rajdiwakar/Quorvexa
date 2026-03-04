import api from './axios';
import { endpoints } from './endpoints';

export async function loginApi(payload) {
  const { data } = await api.post(endpoints.auth.login, payload);
  return data;
}

export async function signupApi(payload) {
  const { data } = await api.post(endpoints.auth.signup, payload);
  return data;
}

export async function logoutApi() {
  await api.post(endpoints.auth.logout);
}

export async function logoutAllApi() {
  await api.post(endpoints.auth.logoutAll);
}

export async function changePasswordApi(payload) {
  await api.post(endpoints.auth.changePassword, payload);
}

export async function meApi() {
  const { data } = await api.get(endpoints.users.me);
  return data;
}

export async function updateProfileApi(payload) {
  const { data } = await api.patch(endpoints.users.me, payload);
  return data;
}

export async function updatePrivacyApi(payload) {
  const { data } = await api.patch(endpoints.users.privacy, payload);
  return data;
}

export async function updateNotificationPrefsApi(payload) {
  const { data } = await api.patch(endpoints.users.notifications, payload);
  return data;
}

export async function exportMyDataApi() {
  const { data } = await api.get(endpoints.users.export);
  return data;
}

export async function deleteMyAccountApi(hard = false) {
  await api.delete(`${endpoints.users.me}?hard=${hard ? 'true' : 'false'}`);
}

export async function blockUserApi(userId) {
  await api.post(`/users/${userId}/block`);
}

export async function unblockUserApi(userId) {
  await api.post(`/users/${userId}/unblock`);
}

export async function reportUserApi(userId, payload) {
  await api.post(`/users/${userId}/report`, payload);
}

export async function chatsApi() {
  const { data } = await api.get(endpoints.chats);
  return data;
}

export async function searchUsersApi(query) {
  const { data } = await api.get(endpoints.users.search, { params: { q: query } });
  return data;
}

export async function createDmApi(peerId) {
  const { data } = await api.post(`${endpoints.chats}/dm`, { peerId });
  return data;
}

export async function createGroupApi(payload) {
  const { data } = await api.post(`${endpoints.chats}/group`, payload);
  return data;
}

export async function chatMediaApi(chatId) {
  const { data } = await api.get(`${endpoints.chats}/${chatId}/media`);
  return data;
}

export async function addGroupMemberApi(chatId, memberId) {
  const { data } = await api.post(`${endpoints.chats}/${chatId}/members`, { memberId });
  return data;
}

export async function removeGroupMemberApi(chatId, memberId) {
  const { data } = await api.delete(`${endpoints.chats}/${chatId}/members/${memberId}`);
  return data;
}

export async function updateGroupMemberRoleApi(chatId, memberId, role) {
  const { data } = await api.patch(`${endpoints.chats}/${chatId}/members/${memberId}/role`, { role });
  return data;
}

export async function messagesApi(chatId) {
  const { data } = await api.get(`${endpoints.messages}/${chatId}`);
  return data;
}

export async function searchMessagesApi(chatId, query) {
  const { data } = await api.get(`${endpoints.messages}/${chatId}/search`, { params: { q: query } });
  return data;
}

export async function sendMessageApi(chatId, payload) {
  const { data } = await api.post(`${endpoints.messages}/${chatId}`, payload);
  return data;
}

export async function uploadFileApi(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post(endpoints.uploads, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (!onProgress) return;
      if (event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total));
        return;
      }
      if (typeof event.progress === 'number') {
        onProgress(Math.round(event.progress * 100));
        return;
      }
      onProgress(20);
    }
  });
  return data;
}

export async function seenApi(chatId, messageId) {
  await api.post(`${endpoints.messages}/${chatId}/seen`, { messageId });
}

export async function deliveredApi(chatId, messageId) {
  await api.post(`${endpoints.messages}/${chatId}/delivered`, { messageId });
}

export async function getCallHistoryApi(page = 1, limit = 30) {
  const { data } = await api.get(`${endpoints.calls}/history`, { params: { page, limit } });
  return data;
}

export async function startCallApi(payload) {
  const { data } = await api.post(`${endpoints.calls}/start`, payload);
  return data;
}

export async function acceptCallApi(callId) {
  const { data } = await api.post(`${endpoints.calls}/${callId}/accept`);
  return data;
}

export async function declineCallApi(callId) {
  const { data } = await api.post(`${endpoints.calls}/${callId}/decline`);
  return data;
}

export async function endCallApi(callId, status = 'ended') {
  const { data } = await api.post(`${endpoints.calls}/${callId}/end`, { status });
  return data;
}

export async function getPushPublicKeyApi() {
  const { data } = await api.get(`${endpoints.notifications}/push/public-key`);
  return data;
}

export async function subscribePushApi(subscription) {
  const { data } = await api.post(`${endpoints.notifications}/push/subscribe`, { subscription });
  return data;
}

export async function unsubscribePushApi(endpoint) {
  await api.post(`${endpoints.notifications}/push/unsubscribe`, { endpoint });
}

export async function sendPushTestApi() {
  const { data } = await api.post(`${endpoints.notifications}/push/test`);
  return data;
}

export async function aiReplySuggestionsApi(chatId) {
  const { data } = await api.get(`${endpoints.ai}/${chatId}/replies`);
  return data;
}

export async function aiSummaryApi(chatId, limit = 60) {
  const { data } = await api.get(`${endpoints.ai}/${chatId}/summary`, { params: { limit } });
  return data;
}

export async function storiesFeedApi() {
  const { data } = await api.get(`${endpoints.stories}/feed`);
  return data;
}

export async function createStoryApi(payload) {
  const { data } = await api.post(endpoints.stories, payload);
  return data;
}

export async function viewStoryApi(storyId) {
  const { data } = await api.post(`${endpoints.stories}/${storyId}/view`);
  return data;
}

export async function deleteStoryApi(storyId) {
  await api.delete(`${endpoints.stories}/${storyId}`);
}
