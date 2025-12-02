/**
 * Logger utility - Disables console logs in production
 */

const isDev = process.env.NODE_ENV === 'development';

export const logger = {
  log: (...args: any[]) => {
    if (isDev) console.log(...args);
  },
  error: (...args: any[]) => {
    if (isDev) console.error(...args);
  },
  warn: (...args: any[]) => {
    if (isDev) console.warn(...args);
  },
  debug: (...args: any[]) => {
    if (isDev) console.debug(...args);
  },
};

// Override global console in production (optional, more aggressive)
if (!isDev) {
  (global as any).console = {
    log: () => {},
    error: () => {},
    warn: () => {},
    debug: () => {},
    info: () => {},
  };
}
