import { io } from 'socket.io-client';

const socketHost = `${window.location.protocol}//${window.location.hostname}:5000`;

const socket = io(import.meta.env.VITE_SOCKET_URL || socketHost, {
  autoConnect: false,
  transports: ['websocket']
});

export default socket;
