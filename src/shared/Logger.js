/**
 * Logger.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Structured, prefixed logging
 * with level control for debugging.
 */

const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3, NONE: 4 };

export class Logger {
    /**
     * @param {string} module - Module name for prefix
     * @param {string} [level='INFO'] - Minimum log level
     */
    constructor(module, level = 'INFO') {
        this._module = module;
        this._level = LOG_LEVELS[level] ?? LOG_LEVELS.INFO;
    }

    _shouldLog(level) {
        return LOG_LEVELS[level] >= this._level;
    }

    _format(level, msg) {
        return `[Hotstart][${this._module}][${level}] ${msg}`;
    }

    debug(msg, ...args) {
        if (this._shouldLog('DEBUG')) {
            console.log(this._format('DEBUG', msg), ...args);
        }
    }

    info(msg, ...args) {
        if (this._shouldLog('INFO')) {
            console.info(this._format('INFO', msg), ...args);
        }
    }

    warn(msg, ...args) {
        if (this._shouldLog('WARN')) {
            console.warn(this._format('WARN', msg), ...args);
        }
    }

    error(msg, ...args) {
        if (this._shouldLog('ERROR')) {
            console.error(this._format('ERROR', msg), ...args);
        }
    }
}
