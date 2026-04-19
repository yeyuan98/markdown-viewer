import { io } from 'socket.io-client'

const URL = import.meta.env.VITE_API_URL || 'http://localhost:3003'
const TOKEN = import.meta.env.VITE_SOCKET_TOKEN || ''

export const socket = TOKEN
  ? io(URL, { auth: { token: TOKEN } })
  : io(URL)

socket.on('connect', () => console.log('[socket] connected, id=', socket.id))
socket.on('disconnect', (reason) => console.info('[socket] disconnected:', reason))
socket.on('connect_error', (err) => console.error('[socket] connect error:', err.message))
