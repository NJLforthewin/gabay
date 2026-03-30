import { Request, Response, NextFunction } from 'express';
import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Winston logger setup
const winstonLogger = winston.createLogger({
  level: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
    winston.format.printf(info => `${info.timestamp} ${info.level}: ${info.message}`)
  ),
  transports: [
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'all.log'),
    }),
  ],
});

// Add console transport only in development
if (process.env.NODE_ENV === 'development') {
  winstonLogger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(info => `${info.timestamp} ${info.level}: ${info.message}`)
      ),
    })
  );
}

interface LogOptions {
  timestamp?: boolean;
  level?: 'INFO' | 'ERROR' | 'WARN' | 'DEBUG';
  icon?: string;
  category?: string;
}

/**
 * Secure logger utility - removes sensitive information
 */
export class Logger {
  /**
   * Format log message with timestamp, level, icon, and category
   * @param message Main message
   * @param options Log options
   * @example
   * Logger.info('Database connected', { icon: '💾', category: 'database' });
   * Logger.error('Connection failed', { icon: '❌', category: 'database' });
   */
  static log(message: string, options: LogOptions = {}): string {
    const {
      timestamp = true,
      level = 'INFO',
      icon = '📝',
      category = 'server'
    } = options;

    const now = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const logEntry = `${now} [${level}]: ${icon} [${category}]: ${message}`;
    
    // Log using Winston
    const winstonLevel = level.toLowerCase();
    winstonLogger.log(winstonLevel, logEntry);

    return logEntry;
  }

  static info(message: string, options?: Omit<LogOptions, 'level'>): void {
    this.log(message, { ...options, level: 'INFO' });
  }

  static error(message: string, options?: Omit<LogOptions, 'level'>): void {
    this.log(message, { ...options, level: 'ERROR' });
  }

  static warn(message: string, options?: Omit<LogOptions, 'level'>): void {
    this.log(message, { ...options, level: 'WARN' });
  }

  static debug(message: string, options?: Omit<LogOptions, 'level'>): void {
    if (process.env.NODE_ENV === 'development') {
      this.log(message, { ...options, level: 'DEBUG' });
    }
  }

  /**
   * Sanitize sensitive data from objects
   */
  static sanitize(obj: any): any {
    if (!obj || typeof obj !== 'object') return obj;
    
    const sensitiveKeys = [
      'password',
      'host',
      'port',
      'database',
      'user',
      'token',
      'apiKey',
      'secret',
      'credentials'
    ];

    const sanitized = Array.isArray(obj) ? [...obj] : { ...obj };

    for (const key in sanitized) {
      if (sensitiveKeys.some(sensitive => key.toLowerCase().includes(sensitive.toLowerCase()))) {
        sanitized[key] = '***REDACTED***';
      } else if (typeof sanitized[key] === 'object') {
        sanitized[key] = this.sanitize(sanitized[key]);
      }
    }

    return sanitized;
  }

  /**
   * Express middleware for request logging
   */
  static middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const startTime = Date.now();
      
      res.on('finish', () => {
        const duration = Date.now() - startTime;
        const method = req.method;
        const path = req.path;
        const status = res.statusCode;
        
        this.info(`${method} ${path} ${status} ${duration}ms`, {
          icon: status < 400 ? '✓' : '✗',
          category: 'http'
        });
      });

      next();
    };
  }
}

export default Logger;
