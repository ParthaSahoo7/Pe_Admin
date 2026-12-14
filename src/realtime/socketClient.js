import { io } from 'socket.io-client';
import { BASE_URL } from '../constant';

let adminSocket = null;
let lastToken = '';

export function resolveSocketOrigin(apiBaseUrl = BASE_URL) {
  const cleaned = String(apiBaseUrl || '').trim().replace(/\/+$/, '');
  return cleaned.replace(/\/api\/v1$/i, '') || window.location.origin;
}

export function disconnectAdminSocket() {
  if (adminSocket) {
    adminSocket.removeAllListeners();
    adminSocket.disconnect();
    adminSocket = null;
    lastToken = '';
  }
}

export function getAdminSocket() {
  const token = typeof window !== 'undefined' ? window.localStorage?.getItem('token') || '' : '';
  if (!token) {
    disconnectAdminSocket();
    return null;
  }

  if (adminSocket && lastToken === token) {
    if (!adminSocket.connected && !adminSocket.active) {
      adminSocket.connect();
    }
    return adminSocket;
  }

  if (adminSocket) {
    disconnectAdminSocket();
  }

  lastToken = token;
  adminSocket = io(resolveSocketOrigin(BASE_URL), {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 15000,
  });

  return adminSocket;
}

export function subscribeAdminEvent(eventName, handler) {
  const socket = getAdminSocket();
  if (!socket || !eventName || typeof handler !== 'function') {
    return () => {};
  }
  socket.on(eventName, handler);
  return () => {
    socket.off(eventName, handler);
  };
}
