export const endpoints = {
  auth: {
    login: '/auth/login',
    signup: '/auth/signup',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    logoutAll: '/auth/logout-all',
    changePassword: '/auth/change-password'
  },
  users: {
    me: '/users/me',
    search: '/users/search',
    privacy: '/users/me/privacy',
    notifications: '/users/me/notifications',
    export: '/users/me/export'
  },
  chats: '/chats',
  messages: '/messages',
  uploads: '/uploads',
  calls: '/calls',
  notifications: '/notifications',
  ai: '/ai',
  stories: '/stories'
};
