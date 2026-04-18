import { io } from 'socket.io-client'

const URL = import.meta.env.VITE_API_URL || 'http://localhost:3003'
const TOKEN = import.meta.env.VITE_AUTH_TOKEN || ''

export const socket = io(URL, {
  auth: { token: TOKEN },
})
