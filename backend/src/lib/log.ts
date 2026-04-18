import { createConsola } from 'consola'

export const log = createConsola({
  level: process.env.LOG_LEVEL ? Number(process.env.LOG_LEVEL) : undefined,
})

export const watcherLog = log.withTag('watcher')
export const socketLog = log.withTag('socket')
