import { createConsola } from 'consola'
import { createWriteStream, existsSync, mkdirSync } from 'node:fs'

export const log = createConsola({
  level: process.env.LOG_LEVEL ? Number(process.env.LOG_LEVEL) : undefined,
})

const logDir = '../logs'
if (!existsSync(logDir)) {
  mkdirSync(logDir, { recursive: true })
}

const logFile = createWriteStream(`${logDir}/backend.log`, { flags: 'w' })
logFile.on('error', () => {})

log.addReporter({
  log(logObj, _ctx) {
    const date = logObj.date.toISOString()
    const tag = logObj.tag ? `[${logObj.tag}]` : ''
    const message = logObj.args
      .map((a) => (typeof a === 'string' ? a : JSON.stringify(a)))
      .join(' ')
    logFile.write(`${date} ${logObj.level} ${tag} ${message}\n`)
  },
})

export const watcherLog = log.withTag('watcher')
export const socketLog = log.withTag('socket')
