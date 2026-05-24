import { env } from '../config/env';

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 } as const;
type Level = keyof typeof LEVELS;

function shouldLog(level: Level): boolean {
  return LEVELS[level] <= LEVELS[env.LOG_LEVEL];
}

export const logger = {
  error: (...args: unknown[]) => shouldLog('error') && console.error(...args),
  warn:  (...args: unknown[]) => shouldLog('warn')  && console.warn(...args),
  info:  (...args: unknown[]) => shouldLog('info')  && console.info(...args),
  debug: (...args: unknown[]) => shouldLog('debug') && console.debug(...args),
};
