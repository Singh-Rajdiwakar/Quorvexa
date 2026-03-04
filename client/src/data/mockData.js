import { MessageCircle, Users, Phone, Settings } from 'lucide-react';

export const currentUser = {
  id: 'u1',
  name: 'Raj Singh',
  avatar: ''
};

export const users = [
  currentUser,
  { id: 'u2', name: 'Aarav Mehta', avatar: '', online: true },
  { id: 'u3', name: 'Nisha Verma', avatar: '', online: true },
  { id: 'u4', name: 'Team Orbit', avatar: '', online: false }
];

export const chats = [
  {
    id: 'c1',
    type: 'dm',
    name: 'Aarav Mehta',
    avatar: '',
    online: true,
    lastMessage: 'Let us lock the release checklist tonight.',
    timestamp: '09:42',
    unreadCount: 2,
    members: ['u1', 'u2']
  },
  {
    id: 'c2',
    type: 'dm',
    name: 'Nisha Verma',
    avatar: '',
    online: true,
    lastMessage: 'Shared design tokens in Figma.',
    timestamp: '08:11',
    unreadCount: 0,
    members: ['u1', 'u3']
  },
  {
    id: 'c3',
    type: 'group',
    name: 'Team Orbit',
    avatar: '',
    online: false,
    lastMessage: 'Sprint demo at 5 PM.',
    timestamp: 'Yesterday',
    unreadCount: 6,
    members: ['u1', 'u2', 'u3', 'u4']
  }
];

export const messagesByChat = {
  c1: [
    {
      id: 'm1',
      senderId: 'u2',
      text: 'Morning Raj! Can we review the socket ACK flow?',
      createdAt: '2026-03-01T09:20:00.000Z',
      status: 'seen',
      edited: false,
      reactions: ['??'],
      replyTo: null
    },
    {
      id: 'm2',
      senderId: 'u1',
      text: 'Yes. I added sent, delivered and seen transitions per user.',
      createdAt: '2026-03-01T09:26:00.000Z',
      status: 'seen',
      edited: true,
      reactions: ['??', '??', '??'],
      replyTo: {
        sender: 'Aarav',
        text: 'Can we review the socket ACK flow?'
      }
    },
    {
      id: 'm3',
      senderId: 'u2',
      text: 'Perfect. Let us lock the release checklist tonight.',
      createdAt: '2026-03-01T09:42:00.000Z',
      status: 'delivered',
      edited: false,
      reactions: [],
      replyTo: null
    }
  ],
  c2: [
    {
      id: 'm4',
      senderId: 'u3',
      text: 'Shared design tokens in Figma.',
      createdAt: '2026-03-01T08:11:00.000Z',
      status: 'seen',
      edited: false,
      reactions: [],
      replyTo: null
    }
  ],
  c3: [
    {
      id: 'm5',
      senderId: 'u4',
      text: 'Sprint demo at 5 PM. Bring final QA report.',
      createdAt: '2026-02-28T14:20:00.000Z',
      status: 'sent',
      edited: false,
      reactions: ['??'],
      replyTo: null
    }
  ]
};

export const navItems = [
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'groups', label: 'Groups', icon: Users },
  { id: 'calls', label: 'Calls', icon: Phone },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export const sharedMedia = [];
