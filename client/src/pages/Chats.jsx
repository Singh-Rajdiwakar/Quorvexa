import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useChatStore } from '../store/chatStore';
import useI18n from '../hooks/useI18n';
import {
  addGroupMemberApi,
  aiReplySuggestionsApi,
  aiSummaryApi,
  blockUserApi,
  chatMediaApi,
  chatsApi,
  createDmApi,
  createGroupApi,
  deliveredApi,
  logoutApi,
  meApi,
  messagesApi,
  removeGroupMemberApi,
  reportUserApi,
  searchMessagesApi,
  searchUsersApi,
  seenApi,
  sendMessageApi,
  unblockUserApi,
  updateGroupMemberRoleApi,
  updateNotificationPrefsApi,
  uploadFileApi
} from '../api/chatApi';
import { adaptChat, adaptMessage, adaptUser, resolveMediaUrl } from '../utils/adapters';
import { enqueueOfflineMessage, flushOfflineQueue } from '../utils/offlineQueue';
import { useIsMobile } from '../hooks/useIsMobile';
import socket from '../socket/socket';
import Sidebar from '../components/Sidebar/Sidebar';
import ChatList from '../components/ChatList/ChatList';
import ChatWindow from '../components/ChatWindow/ChatWindow';
import RightPanel from '../components/RightPanel/RightPanel';
import Modal from '../components/Modal/Modal';
import Avatar from '../components/Avatar/Avatar';
import Toast from '../components/Toast/Toast';
import CallModal from '../components/CallModal/CallModal';

const SERVER_URL =
  import.meta.env.VITE_SOCKET_URL || `${window.location.protocol}//${window.location.hostname}:5000`;

function ChatsPage() {
  const { t } = useI18n();
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeMode, setComposeMode] = useState('dm');
  const [userSearch, setUserSearch] = useState('');
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [messageSearchTerm, setMessageSearchTerm] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [toasts, setToasts] = useState([]);
  const [aiSummary, setAiSummary] = useState('');
  const [callState, setCallState] = useState({
    open: false,
    status: 'idle',
    callId: null,
    type: 'voice',
    chatId: null,
    remoteUserId: null,
    remoteName: '',
    isMuted: false,
    isCameraOff: false
  });
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const pendingOfferRef = useRef(null);
  const heartbeatIntervalRef = useRef(null);
  const lastSyncAtRef = useRef(new Date().toISOString());

  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const {
    navItems,
    activeNav,
    setActiveNav,
    activeChatId,
    setActiveChatId,
    openChat,
    rightPanelOpen,
    toggleRightPanel,
    closeRightPanel,
    typingByChat,
    setTyping,
    mobileView,
    backToList,
    searchTerm,
    setSearchTerm
  } = useChatStore();

  const token = localStorage.getItem('quorvexa_access_token');
  if (!token) return <Navigate to="/login" replace />;

  useEffect(() => {
    setActiveNav('chats');
  }, [setActiveNav]);

  const handleNavChange = (navId) => {
    setActiveNav(navId);
    if (navId === 'settings') {
      navigate('/settings');
      return;
    }
    if (navId === 'chats') {
      navigate('/chats');
      return;
    }
    if (navId === 'calls') {
      navigate('/calls');
      return;
    }
    if (navId === 'stories') {
      navigate('/stories');
      return;
    }
    pushToast(`${navId} section coming soon`, 'success');
  };

  const pushToast = (message, type = 'error') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const meQuery = useQuery({ queryKey: ['me'], queryFn: meApi, enabled: Boolean(token) });
  const currentUser = useMemo(() => adaptUser(meQuery.data), [meQuery.data]);

  const chatsQuery = useQuery({
    queryKey: ['chats'],
    queryFn: chatsApi,
    enabled: Boolean(currentUser?.id),
    select: (rows) => rows.map((row) => adaptChat(row, currentUser?.id))
  });

  const chats = chatsQuery.data || [];

  useEffect(() => {
    if (!activeChatId && chats.length > 0) setActiveChatId(chats[0].id);
  }, [activeChatId, chats, setActiveChatId]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestedChatId = params.get('chatId');
    if (!requestedChatId) return;
    const exists = chats.some((chat) => chat.id === requestedChatId);
    if (!exists) return;
    openChatWithRead(requestedChatId);
  }, [location.search, chats]);

  const activeChat = useMemo(() => chats.find((c) => c.id === activeChatId) || null, [chats, activeChatId]);
  const activeDmTargetUserId = useMemo(() => {
    if (!activeChat || activeChat.type !== 'dm') return '';
    const target = activeChat.memberDetails?.find((member) => member.userId !== currentUser?.id);
    return target?.userId || '';
  }, [activeChat, currentUser?.id]);
  const isActiveDmUserBlocked = useMemo(() => {
    const blocked = meQuery.data?.blockedUsers || [];
    return blocked.some((id) => String(id) === String(activeDmTargetUserId));
  }, [meQuery.data?.blockedUsers, activeDmTargetUserId]);

  const resetCallUi = () => {
    setCallState({
      open: false,
      status: 'idle',
      callId: null,
      type: 'voice',
      chatId: null,
      remoteUserId: null,
      remoteName: '',
      isMuted: false,
      isCameraOff: false
    });
    setLocalStream(null);
    setRemoteStream(null);
    pendingOfferRef.current = null;
  };

  const cleanupCallResources = () => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onconnectionstatechange = null;
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
  };

  const finishCallLocally = () => {
    cleanupCallResources();
    setCallState((prev) => ({ ...prev, status: 'ended' }));
    setTimeout(() => {
      resetCallUi();
    }, 1200);
  };

  const getPeerFromChat = (chat) => {
    if (!chat || chat.type !== 'dm') return null;
    return (chat.memberDetails || []).find((member) => member.userId !== currentUser?.id) || null;
  };

  const createPeerConnection = ({ callId, chatId, remoteUserId }) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    pc.onicecandidate = (event) => {
      if (!event.candidate || !remoteUserId) return;
      socket.emit('call:ice', {
        callId,
        chatId,
        toUserId: remoteUserId,
        candidate: event.candidate
      });
    };

    pc.ontrack = (event) => {
      const stream = event.streams?.[0];
      if (stream) setRemoteStream(stream);
    };

    pc.onconnectionstatechange = () => {
      if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) {
        finishCallLocally();
      }
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  const prepareLocalStream = async (callType) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callType === 'video'
    });
    localStreamRef.current = stream;
    setLocalStream(stream);
    return stream;
  };

  const startCall = async (type) => {
    if (!activeChat) return;
    if (activeChat.type !== 'dm') {
      pushToast('Phase 3 call currently supports direct chats only');
      return;
    }

    const peer = getPeerFromChat(activeChat);
    if (!peer?.userId) {
      pushToast('Could not find call peer');
      return;
    }

    try {
      cleanupCallResources();
      const stream = await prepareLocalStream(type);
      setCallState({
        open: true,
        status: 'outgoing',
        callId: null,
        type,
        chatId: activeChat.id,
        remoteUserId: peer.userId,
        remoteName: peer.name || activeChat.name,
        isMuted: false,
        isCameraOff: false
      });

      const startViaSocket = () =>
        new Promise((resolve) => {
          socket.emit('call:start', { chatId: activeChat.id, type }, (response) => {
            resolve(response);
          });
        });

      const socketResponse = await startViaSocket();
      if (!socketResponse?.ok || !socketResponse.call?._id) {
        throw new Error(socketResponse?.message || 'Unable to start call');
      }
      const callId = String(socketResponse.call._id);

      const pc = createPeerConnection({ callId, chatId: activeChat.id, remoteUserId: peer.userId });
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('call:offer', {
        callId,
        chatId: activeChat.id,
        toUserId: peer.userId,
        sdp: offer
      });

      setCallState((prev) => ({ ...prev, callId, status: 'connecting' }));
    } catch (error) {
      cleanupCallResources();
      resetCallUi();
      pushToast(error?.message || 'Unable to start call');
    }
  };

  const acceptIncomingCall = async () => {
    if (!callState.callId || !callState.remoteUserId) return;
    try {
      cleanupCallResources();
      const stream = await prepareLocalStream(callState.type);

      socket.emit('call:accept', { callId: callState.callId });
      const pc = createPeerConnection({
        callId: callState.callId,
        chatId: callState.chatId,
        remoteUserId: callState.remoteUserId
      });

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      if (pendingOfferRef.current?.callId === callState.callId && pendingOfferRef.current?.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(pendingOfferRef.current.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('call:answer', {
          callId: callState.callId,
          chatId: callState.chatId,
          toUserId: callState.remoteUserId,
          sdp: answer
        });
        pendingOfferRef.current = null;
      }

      setCallState((prev) => ({ ...prev, status: 'in-call' }));
    } catch (error) {
      pushToast(error?.message || 'Unable to accept call');
      cleanupCallResources();
      resetCallUi();
    }
  };

  const declineIncomingCall = () => {
    if (callState.callId) socket.emit('call:decline', { callId: callState.callId });
    cleanupCallResources();
    resetCallUi();
  };

  const endCurrentCall = () => {
    if (callState.callId) {
      socket.emit('call:end', { callId: callState.callId, status: 'ended' });
    }
    finishCallLocally();
  };

  const toggleMute = () => {
    if (!localStreamRef.current) return;
    const nextMuted = !callState.isMuted;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setCallState((prev) => ({ ...prev, isMuted: nextMuted }));
  };

  const toggleCamera = () => {
    if (!localStreamRef.current || callState.type !== 'video') return;
    const nextCameraOff = !callState.isCameraOff;
    localStreamRef.current.getVideoTracks().forEach((track) => {
      track.enabled = !nextCameraOff;
    });
    setCallState((prev) => ({ ...prev, isCameraOff: nextCameraOff }));
  };

  const messagesQuery = useQuery({
    queryKey: ['messages', activeChatId],
    queryFn: () => messagesApi(activeChatId),
    enabled: Boolean(activeChatId),
    select: (rows) => rows.map(adaptMessage).reverse()
  });

  const messageSearchQuery = useQuery({
    queryKey: ['message-search', activeChatId, messageSearchTerm],
    queryFn: () => searchMessagesApi(activeChatId, messageSearchTerm),
    enabled: Boolean(activeChatId) && messageSearchTerm.trim().length >= 2,
    select: (rows) => rows.map(adaptMessage).reverse()
  });

  const displayedMessages = messageSearchTerm.trim().length >= 2 ? messageSearchQuery.data || [] : messagesQuery.data || [];

  const chatMediaQuery = useQuery({
    queryKey: ['chat-media', activeChatId],
    queryFn: () => chatMediaApi(activeChatId),
    enabled: Boolean(activeChatId)
  });

  const aiSuggestionsQuery = useQuery({
    queryKey: ['ai-suggestions', activeChatId, displayedMessages.length],
    queryFn: () => aiReplySuggestionsApi(activeChatId),
    enabled: Boolean(activeChatId),
    staleTime: 1000 * 20
  });

  const aiSummaryMutation = useMutation({
    mutationFn: () => aiSummaryApi(activeChatId, 60),
    onSuccess: (data) => {
      setAiSummary(data?.summary || '');
    },
    onError: (error) => {
      pushToast(error?.response?.data?.message || 'Failed to summarize chat');
    }
  });

  const openChatWithRead = (chatId) => {
    openChat(chatId);
    setMessageSearchTerm('');
  };

  useEffect(() => {
    setAiSummary('');
  }, [activeChatId]);

  const userSearchQuery = useQuery({
    queryKey: ['user-search', userSearch],
    queryFn: () => searchUsersApi(userSearch),
    enabled: composeOpen && userSearch.trim().length >= 2
  });

  const memberSearchQuery = useQuery({
    queryKey: ['member-search', memberSearch],
    queryFn: () => searchUsersApi(memberSearch),
    enabled: rightPanelOpen && activeChat?.type === 'group' && memberSearch.trim().length >= 2
  });

  const createDmMutation = useMutation({
    mutationFn: createDmApi,
    onSuccess: async (chat) => {
      const newChatId = String(chat._id);
      await queryClient.invalidateQueries({ queryKey: ['chats'] });
      openChatWithRead(newChatId);
      setComposeOpen(false);
      setUserSearch('');
    },
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to create direct chat')
  });

  const createGroupMutation = useMutation({
    mutationFn: createGroupApi,
    onSuccess: async (chat) => {
      const newChatId = String(chat._id);
      await queryClient.invalidateQueries({ queryKey: ['chats'] });
      openChatWithRead(newChatId);
      setComposeOpen(false);
      setUserSearch('');
      setGroupName('');
      setSelectedMembers([]);
      setComposeMode('dm');
    },
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to create group')
  });

  const sendMutation = useMutation({
    mutationFn: ({ chatId, payload }) => sendMessageApi(chatId, payload),
    onSuccess: (message) => {
      const mapped = adaptMessage(message);
      queryClient.setQueryData(['messages', activeChatId], (prev = []) => {
        if (prev.some((m) => m.id === mapped.id)) return prev;
        return [...prev, mapped];
      });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
    onError: (error, variables) => {
      const isNetworkIssue = !error?.response || /network/i.test(String(error?.message || ''));
      if (isNetworkIssue && variables?.chatId && variables?.payload) {
        queueMessageForOffline(variables.chatId, variables.payload);
        return;
      }
      pushToast(error?.response?.data?.message || 'Failed to send message');
    }
  });

  const addMemberMutation = useMutation({
    mutationFn: ({ chatId, memberId }) => addGroupMemberApi(chatId, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      setMemberSearch('');
    },
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to add member')
  });

  const removeMemberMutation = useMutation({
    mutationFn: ({ chatId, memberId }) => removeGroupMemberApi(chatId, memberId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chats'] }),
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to remove member')
  });

  const roleMutation = useMutation({
    mutationFn: ({ chatId, memberId, role }) => updateGroupMemberRoleApi(chatId, memberId, role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chats'] }),
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to update member role')
  });

  const logoutMutation = useMutation({
    mutationFn: logoutApi,
    onSettled: () => {
      localStorage.removeItem('quorvexa_access_token');
      navigate('/login');
    }
  });

  const blockMutation = useMutation({
    mutationFn: blockUserApi,
    onSuccess: () => {
      pushToast('User blocked', 'success');
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to block user')
  });

  const unblockMutation = useMutation({
    mutationFn: unblockUserApi,
    onSuccess: () => {
      pushToast('User unblocked', 'success');
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to unblock user')
  });

  const reportMutation = useMutation({
    mutationFn: ({ userId, chatId }) => reportUserApi(userId, { chatId, reason: 'User reported from chat panel' }),
    onSuccess: () => pushToast('Report submitted', 'success'),
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to report user')
  });

  const muteMutation = useMutation({
    mutationFn: (muteUntil) =>
      updateNotificationPrefsApi({
        ...(meQuery.data?.notificationPrefs || {}),
        muteUntil
      }),
    onSuccess: () => pushToast('Notification preference updated', 'success'),
    onError: (error) => pushToast(error?.response?.data?.message || 'Failed to update mute')
  });

  const appendOptimisticOfflineMessage = (chatId, payload) => {
    const localMessage = {
      id: `offline-${Date.now()}-${Math.random()}`,
      senderId: currentUser?.id || 'me',
      text: payload.text || '',
      type: payload.type || 'text',
      mediaUrl: payload.mediaUrl || '',
      fileMeta: payload.fileMeta || null,
      createdAt: new Date().toISOString(),
      status: 'sent',
      edited: false,
      reactions: [],
      deliveredTo: [currentUser?.id].filter(Boolean),
      seenBy: [currentUser?.id].filter(Boolean),
      replyTo: null,
      tempId: ''
    };

    queryClient.setQueryData(['messages', chatId], (prev = []) => [...prev, localMessage]);
    queryClient.invalidateQueries({ queryKey: ['chats'] });
  };

  const queueMessageForOffline = (chatId, payload) => {
    enqueueOfflineMessage({ chatId, payload });
    appendOptimisticOfflineMessage(chatId, payload);
    pushToast('Offline mode: message queued and will send automatically', 'success');
  };

  const flushQueuedMessages = async () => {
    if (!navigator.onLine) return;
    const result = await flushOfflineQueue((item) => sendMessageApi(item.chatId, item.payload));
    if (result.flushed > 0) {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      if (activeChatId) queryClient.invalidateQueries({ queryKey: ['messages', activeChatId] });
      pushToast(`Synced ${result.flushed} queued message(s)`, 'success');
    }
  };

  useEffect(() => {
    if (!currentUser?.id || !token) return undefined;

    const onConnect = () => {
      socket.emit('auth:join', { token });
      socket.emit('sync:missed', { since: lastSyncAtRef.current });
    };

    socket.on('connect', onConnect);
    if (!socket.connected) socket.connect();
    if (socket.connected) onConnect();

    if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
    heartbeatIntervalRef.current = setInterval(() => {
      socket.emit('presence:ping', { ts: Date.now() });
    }, 20000);

    const onNew = (incoming) => {
      const mapped = adaptMessage(incoming);
      const chatId = String(incoming.chatId);

      queryClient.setQueryData(['messages', chatId], (prev = []) => {
        if (prev.some((m) => m.id === mapped.id)) return prev;
        return [...prev, mapped];
      });

      queryClient.invalidateQueries({ queryKey: ['chats'] });

      if (chatId === activeChatId && mapped.senderId !== currentUser.id) {
        deliveredApi(chatId, mapped.id).catch(() => {});
      }

      lastSyncAtRef.current = new Date().toISOString();
    };

    const onStatus = ({ messageId, status, seenBy, deliveredTo }) => {
      const currentChatId = activeChatId;
      if (!currentChatId) return;
      queryClient.setQueryData(['messages', currentChatId], (prev = []) =>
        prev.map((m) =>
          m.id === String(messageId)
            ? {
                ...m,
                status,
                seenBy: (seenBy || m.seenBy || []).map((id) => String(id)),
                deliveredTo: (deliveredTo || m.deliveredTo || []).map((id) => String(id))
              }
            : m
        )
      );
    };

    const onTyping = ({ chatId, isTyping, userId }) => {
      if (userId === currentUser.id) return;
      setTyping(String(chatId), isTyping);
    };

    const onPresence = ({ userId, online }) => {
      queryClient.setQueryData(['chats'], (prev = []) =>
        prev.map((chat) => {
          if (chat.type !== 'dm') return chat;
          if (!chat.members.includes(String(userId))) return chat;
          return { ...chat, online };
        })
      );
    };

    const onChatUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    };

    const onMemberUpdate = ({ chat }) => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      if (chat?._id && String(chat._id) === activeChatId) {
        queryClient.invalidateQueries({ queryKey: ['messages', activeChatId] });
      }
    };

    const onSyncState = ({ missedMessages = [], updatedChats = [], serverTime }) => {
      missedMessages.forEach((message) => {
        const mapped = adaptMessage(message);
        const chatId = String(message.chatId);
        queryClient.setQueryData(['messages', chatId], (prev = []) => {
          if (prev.some((m) => m.id === mapped.id)) return prev;
          return [...prev, mapped];
        });
      });

      if (updatedChats.length > 0 || missedMessages.length > 0) {
        queryClient.invalidateQueries({ queryKey: ['chats'] });
      }

      if (serverTime) {
        lastSyncAtRef.current = serverTime;
      }
    };

    const onCallIncoming = ({ call, fromUserId }) => {
      const callId = String(call?._id || '');
      if (!callId) return;
      if (String(fromUserId) === String(currentUser.id)) return;
      if (callState.open && callState.callId && callState.callId !== callId) return;

      const incomingChatId = String(call.chatId);
      if (incomingChatId && incomingChatId !== activeChatId) {
        openChat(incomingChatId);
      }
      const chat = chats.find((c) => c.id === incomingChatId);
      const fromMember = chat?.memberDetails?.find((member) => member.userId === String(fromUserId));

      setCallState({
        open: true,
        status: 'incoming',
        callId,
        type: call.type || 'voice',
        chatId: incomingChatId,
        remoteUserId: String(fromUserId),
        remoteName: fromMember?.name || chat?.name || 'Incoming call',
        isMuted: false,
        isCameraOff: false
      });
    };

    const onCallOffer = async ({ callId, chatId, fromUserId, sdp }) => {
      const normalizedCallId = String(callId);
      pendingOfferRef.current = {
        callId: normalizedCallId,
        chatId: String(chatId),
        fromUserId: String(fromUserId),
        sdp
      };

      if (callState.status !== 'in-call' || callState.callId !== normalizedCallId) return;

      try {
        const pc = peerConnectionRef.current;
        if (!pc) return;
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('call:answer', {
          callId: normalizedCallId,
          chatId: String(chatId),
          toUserId: String(fromUserId),
          sdp: answer
        });
      } catch (error) {
        pushToast(error?.message || 'Failed to handle incoming offer');
      }
    };

    const onCallAnswer = async ({ sdp, callId }) => {
      if (String(callId) !== String(callState.callId)) return;
      try {
        const pc = peerConnectionRef.current;
        if (!pc) return;
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        setCallState((prev) => ({ ...prev, status: 'in-call' }));
      } catch (error) {
        pushToast(error?.message || 'Failed to process call answer');
      }
    };

    const onCallIce = async ({ candidate, callId }) => {
      if (String(callId) !== String(callState.callId)) return;
      try {
        const pc = peerConnectionRef.current;
        if (!pc || !candidate) return;
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // ignore invalid ICE candidate
      }
    };

    const onCallEnded = ({ callId }) => {
      if (String(callId) !== String(callState.callId)) return;
      finishCallLocally();
    };

    const onCallAccepted = ({ callId }) => {
      if (String(callId) !== String(callState.callId)) return;
      setCallState((prev) => ({ ...prev, status: 'in-call' }));
    };

    socket.on('msg:new', onNew);
    socket.on('msg:status', onStatus);
    socket.on('typing:update', onTyping);
    socket.on('presence:update', onPresence);
    socket.on('chat:update', onChatUpdate);
    socket.on('chat:member-update', onMemberUpdate);
    socket.on('sync:state', onSyncState);
    socket.on('call:incoming', onCallIncoming);
    socket.on('call:offer', onCallOffer);
    socket.on('call:answer', onCallAnswer);
    socket.on('call:ice', onCallIce);
    socket.on('call:ended', onCallEnded);
    socket.on('call:declined', onCallEnded);
    socket.on('call:accepted', onCallAccepted);

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = null;
      }
      socket.off('connect', onConnect);
      socket.off('msg:new', onNew);
      socket.off('msg:status', onStatus);
      socket.off('typing:update', onTyping);
      socket.off('presence:update', onPresence);
      socket.off('chat:update', onChatUpdate);
      socket.off('chat:member-update', onMemberUpdate);
      socket.off('sync:state', onSyncState);
      socket.off('call:incoming', onCallIncoming);
      socket.off('call:offer', onCallOffer);
      socket.off('call:answer', onCallAnswer);
      socket.off('call:ice', onCallIce);
      socket.off('call:ended', onCallEnded);
      socket.off('call:declined', onCallEnded);
      socket.off('call:accepted', onCallAccepted);
    };
  }, [activeChatId, callState.callId, callState.open, callState.status, chats, currentUser?.id, openChat, queryClient, setTyping, token]);

  useEffect(() => {
    if (!activeChatId) return;
    socket.emit('chat:join', { chatId: activeChatId });
  }, [activeChatId]);

  useEffect(() => {
    if (!activeChatId || !displayedMessages.length || !currentUser?.id || messageSearchTerm.trim().length >= 2) return;
    const last = displayedMessages[displayedMessages.length - 1];
    // Mark latest message as seen even if it was sent by current user.
    // This ensures read-state cursor advances and unread count resets reliably.
    seenApi(activeChatId, last.id)
      .then(() => queryClient.invalidateQueries({ queryKey: ['chats'] }))
      .catch((error) => {
        const message = error?.response?.data?.message || 'Failed to update seen status';
        pushToast(message);
      });
    if (last.senderId !== currentUser.id) {
      socket.emit('msg:seen', { chatId: activeChatId, messageId: last.id });
    }
  }, [activeChatId, displayedMessages, currentUser?.id, messageSearchTerm, queryClient]);

  useEffect(() => {
    return () => {
      cleanupCallResources();
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    flushQueuedMessages().catch(() => {});
    const handleOnline = () => {
      flushQueuedMessages().catch(() => {});
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [activeChatId]);

  if (meQuery.isError) {
    const status = meQuery.error?.response?.status;
    if (status === 401) {
      localStorage.removeItem('quorvexa_access_token');
      return <Navigate to="/login" replace />;
    }
    return <div className="grid h-screen place-items-center text-red-300">Unable to reach server. Please retry.</div>;
  }

  if (meQuery.isLoading || chatsQuery.isLoading) {
    return <div className="grid h-screen place-items-center text-slate-300">Loading chats...</div>;
  }

  return (
    <div className="h-screen p-3 lg:p-4">
      <div className="mx-auto grid h-full max-w-[1700px] grid-cols-1 gap-3 lg:grid-cols-[70px_320px_minmax(0,1fr)_320px]">
        <Sidebar
          navItems={navItems}
          activeNav={activeNav}
          onNavChange={handleNavChange}
          currentUser={currentUser}
          onLogout={() => logoutMutation.mutate()}
          isMobile={isMobile}
        />

        <ChatList
          chats={chats}
          activeChatId={activeChatId}
          onOpenChat={openChatWithRead}
          onOpenCreateChat={() => setComposeOpen(true)}
          searchTerm={searchTerm}
          onSearchTermChange={setSearchTerm}
          isLoading={chatsQuery.isFetching && !chats.length}
          error={chatsQuery.isError ? chatsQuery.error?.response?.data?.message || 'Failed to load chats' : ''}
          isMobile={isMobile}
          mobileView={mobileView}
        />

        <ChatWindow
          chat={activeChat}
          messages={displayedMessages}
          currentUserId={currentUser?.id}
          onUpload={async (file, onProgress) => {
            let uploaded;
            try {
              uploaded = await uploadFileApi(file, onProgress);
            } catch (error) {
              const message = error?.response?.data?.message || 'Upload failed';
              pushToast(message);
              throw error;
            }
            return {
              ...uploaded,
              absoluteUrl: resolveMediaUrl(uploaded.url),
              normalizedUrl: uploaded.url || ''
            };
          }}
          onSend={({ text, attachment, messageType }) => {
            const normalizedMediaUrl = attachment?.normalizedUrl || attachment?.url || attachment?.absoluteUrl || '';
            const inferredType = attachment
              ? attachment.mimeType?.startsWith('image/')
                ? 'image'
                : attachment.mimeType?.startsWith('audio/')
                  ? 'audio'
                  : 'file'
              : 'text';

            const payload = {
              text: text?.trim() || '',
              type: messageType || inferredType,
              mediaUrl: normalizedMediaUrl,
              fileMeta: attachment
                ? {
                    name: attachment.name,
                    mimeType: attachment.mimeType,
                    size: attachment.size
                  }
                : undefined
            };
            if (!payload.text && !payload.mediaUrl) return;
            if (!navigator.onLine) {
              queueMessageForOffline(activeChatId, payload);
              return;
            }
            sendMutation.mutate({ chatId: activeChatId, payload });
          }}
          onToggleInfo={toggleRightPanel}
          typing={typingByChat[activeChatId]}
          onTyping={(isTyping) => {
            setTyping(activeChatId, isTyping);
            socket.emit('msg:typing', { chatId: activeChatId, isTyping });
          }}
          messageSearchTerm={messageSearchTerm}
          onMessageSearchChange={setMessageSearchTerm}
          isMessagesLoading={messagesQuery.isLoading || messageSearchQuery.isFetching}
          onComposerError={(message) => pushToast(message)}
          isMobile={isMobile}
          mobileView={mobileView}
          onBack={backToList}
          onStartVoiceCall={() => startCall('voice')}
          onStartVideoCall={() => startCall('video')}
          aiSuggestions={aiSuggestionsQuery.data?.suggestions || []}
          onUseAiSuggestion={(text) => {
            if (!text?.trim()) return;
            const payload = { text: text.trim(), type: 'text', mediaUrl: '' };
            if (!navigator.onLine) {
              queueMessageForOffline(activeChatId, payload);
              return;
            }
            sendMutation.mutate({ chatId: activeChatId, payload });
          }}
          onSummarizeChat={() => aiSummaryMutation.mutate()}
          aiSummary={aiSummary}
          aiSummaryLoading={aiSummaryMutation.isPending}
        />

        <RightPanel
          open={rightPanelOpen && !isMobile}
          chat={activeChat}
          sharedMedia={(chatMediaQuery.data || []).map((item) => ({
            id: String(item._id),
            url: resolveMediaUrl(item.mediaUrl || ''),
            type: item.type || 'image',
            name: item.fileMeta?.name || ''
          }))}
          currentUserId={currentUser?.id}
          memberSearch={memberSearch}
          onMemberSearchChange={setMemberSearch}
          memberSearchResults={(memberSearchQuery.data || []).filter((u) => {
            const inGroup = activeChat?.memberDetails?.some((member) => member.userId === String(u._id));
            return !inGroup;
          })}
          onAddMember={(memberId) => addMemberMutation.mutate({ chatId: activeChatId, memberId })}
          onRemoveMember={(memberId) => removeMemberMutation.mutate({ chatId: activeChatId, memberId })}
          onRoleChange={(memberId, role) => roleMutation.mutate({ chatId: activeChatId, memberId, role })}
          isManaging={addMemberMutation.isPending || removeMemberMutation.isPending || roleMutation.isPending}
          onToggleMute={() => {
            const now = new Date();
            now.setHours(now.getHours() + 8);
            muteMutation.mutate(now.toISOString());
          }}
          isUserBlocked={isActiveDmUserBlocked}
          onBlockUser={() => {
            if (activeChat?.type !== 'dm') return pushToast('Block is available for direct chats only');
            const target = activeChat.memberDetails?.find((m) => m.userId !== currentUser?.id);
            if (!target?.userId) return;
            blockMutation.mutate(target.userId);
          }}
          onUnblockUser={() => {
            if (!activeDmTargetUserId) return;
            unblockMutation.mutate(activeDmTargetUserId);
          }}
          onReportUser={() => {
            const target = activeChat?.type === 'dm'
              ? activeChat.memberDetails?.find((m) => m.userId !== currentUser?.id)
              : null;
            if (!target?.userId) return pushToast('Select a direct chat to report a user');
            reportMutation.mutate({ userId: target.userId, chatId: activeChatId });
          }}
          onClose={closeRightPanel}
        />
      </div>

      {isMobile && rightPanelOpen && (
        <RightPanel
          open={rightPanelOpen}
          chat={activeChat}
          sharedMedia={(chatMediaQuery.data || []).map((item) => ({
            id: String(item._id),
            url: resolveMediaUrl(item.mediaUrl || ''),
            type: item.type || 'image',
            name: item.fileMeta?.name || ''
          }))}
          currentUserId={currentUser?.id}
          memberSearch={memberSearch}
          onMemberSearchChange={setMemberSearch}
          memberSearchResults={(memberSearchQuery.data || []).filter((u) => {
            const inGroup = activeChat?.memberDetails?.some((member) => member.userId === String(u._id));
            return !inGroup;
          })}
          onAddMember={(memberId) => addMemberMutation.mutate({ chatId: activeChatId, memberId })}
          onRemoveMember={(memberId) => removeMemberMutation.mutate({ chatId: activeChatId, memberId })}
          onRoleChange={(memberId, role) => roleMutation.mutate({ chatId: activeChatId, memberId, role })}
          isManaging={addMemberMutation.isPending || removeMemberMutation.isPending || roleMutation.isPending}
          onToggleMute={() => {
            const now = new Date();
            now.setHours(now.getHours() + 8);
            muteMutation.mutate(now.toISOString());
          }}
          isUserBlocked={isActiveDmUserBlocked}
          onBlockUser={() => {
            if (activeChat?.type !== 'dm') return pushToast('Block is available for direct chats only');
            const target = activeChat.memberDetails?.find((m) => m.userId !== currentUser?.id);
            if (!target?.userId) return;
            blockMutation.mutate(target.userId);
          }}
          onUnblockUser={() => {
            if (!activeDmTargetUserId) return;
            unblockMutation.mutate(activeDmTargetUserId);
          }}
          onReportUser={() => {
            const target = activeChat?.type === 'dm'
              ? activeChat.memberDetails?.find((m) => m.userId !== currentUser?.id)
              : null;
            if (!target?.userId) return pushToast('Select a direct chat to report a user');
            reportMutation.mutate({ userId: target.userId, chatId: activeChatId });
          }}
          onClose={closeRightPanel}
          isMobile
        />
      )}

      <Modal open={composeOpen} onClose={() => setComposeOpen(false)} title="Start New Chat">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
                composeMode === 'dm'
                  ? 'border-primary bg-primary/20 text-primary'
                  : 'border-slate-700 bg-slate-900/50 text-slate-200'
              }`}
              onClick={() => setComposeMode('dm')}
            >
              Direct
            </button>
            <button
              className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
                composeMode === 'group'
                  ? 'border-primary bg-primary/20 text-primary'
                  : 'border-slate-700 bg-slate-900/50 text-slate-200'
              }`}
              onClick={() => setComposeMode('group')}
            >
              Group
            </button>
          </div>

          {composeMode === 'group' && (
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name"
              className="focus-ring w-full rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400"
            />
          )}

          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search by name or username"
            className="focus-ring w-full rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400"
          />

          {userSearch.trim().length < 2 && (
            <p className="text-xs text-slate-400">Type at least 2 characters to search users.</p>
          )}

          <div className="max-h-72 space-y-2 overflow-y-auto">
            {(userSearchQuery.data || [])
              .filter((user) => String(user._id) !== currentUser?.id)
              .map((user) => (
                <button
                  key={user._id}
                  className="focus-ring flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900/50 p-2 text-left hover:bg-slate-800/70"
                  onClick={() => {
                    if (composeMode === 'dm') {
                      createDmMutation.mutate(String(user._id));
                      return;
                    }
                    setSelectedMembers((prev) => {
                      const id = String(user._id);
                      return prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id];
                    });
                  }}
                  disabled={createDmMutation.isPending || createGroupMutation.isPending}
                >
                  <span className="flex items-center gap-2">
                    <Avatar src={resolveMediaUrl(user.avatarUrl || '')} name={user.name} size="sm" />
                    <span>
                      <p className="text-sm text-slate-100">{user.name}</p>
                      <p className="text-xs text-slate-400">@{user.username}</p>
                    </span>
                  </span>
                  {composeMode === 'dm' ? (
                    <span className="text-xs text-primary">Start</span>
                  ) : (
                    <span className="text-xs text-primary">
                      {selectedMembers.includes(String(user._id)) ? 'Selected' : 'Select'}
                    </span>
                  )}
                </button>
              ))}
          </div>

          {composeMode === 'group' && (
            <button
              className="focus-ring w-full rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={groupName.trim().length < 2 || selectedMembers.length === 0 || createGroupMutation.isPending}
              onClick={() =>
                createGroupMutation.mutate({
                  groupName: groupName.trim(),
                  memberIds: selectedMembers
                })
              }
            >
              {createGroupMutation.isPending ? 'Creating group...' : `Create Group (${selectedMembers.length} selected)`}
            </button>
          )}
        </div>
      </Modal>

      <Toast toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />

      <CallModal
        open={callState.open}
        state={callState}
        localStream={localStream}
        remoteStream={remoteStream}
        onAccept={acceptIncomingCall}
        onDecline={declineIncomingCall}
        onEnd={endCurrentCall}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
      />

      {isMobile && (
        <nav className="fixed bottom-2 left-1/2 z-30 flex w-[94%] -translate-x-1/2 items-center justify-around rounded-2xl border border-slate-700 bg-slate-900/90 p-2 backdrop-blur lg:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                className={`focus-ring rounded-xl p-2 ${active ? 'bg-primary/20 text-primary' : 'text-slate-300'}`}
                onClick={() => handleNavChange(item.id)}
                aria-label={t(item.id)}
              >
                <Icon size={18} />
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export default ChatsPage;
