/**
 * WhitelistService.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: CRUD operations for the
 * domain whitelist (sites where blocking is disabled).
 * 
 * Interface Segregation: Exposes only what consumers
 * need — isWhitelisted(), add(), remove(), getAll().
 */

import { StorageService } from './StorageService.js';
import { STORAGE_KEYS, DEFAULTS } from '../shared/constants.js';
import { Logger } from '../shared/Logger.js';

const log = new Logger('WhitelistService');

export class WhitelistService {
    constructor() {
        /** @type {Set<string>} */
        this._whitelist = new Set();
    }

    /**
     * Initialize whitelist from storage.
     */
    async init() {
        const list = await StorageService.get(STORAGE_KEYS.WHITELIST, DEFAULTS.WHITELIST);
        this._whitelist = new Set(list);
        log.info(`Whitelist loaded: ${this._whitelist.size} domains`);
    }

    /**
     * Check if a domain is whitelisted.
     * @param {string} domain
     * @returns {boolean}
     */
    isWhitelisted(domain) {
        if (!domain) return false;

        // Check exact match and parent domains
        const parts = domain.split('.');
        for (let i = 0; i < parts.length - 1; i++) {
            const check = parts.slice(i).join('.');
            if (this._whitelist.has(check)) return true;
        }

        return false;
    }

    /**
     * Add a domain to the whitelist.
     * @param {string} domain
     * @returns {Promise<boolean>} Whether the domain was newly added
     */
    async add(domain) {
        const normalized = this._normalize(domain);
        if (!normalized || this._whitelist.has(normalized)) return false;

        this._whitelist.add(normalized);
        await this._persist();
        log.info(`Whitelisted: ${normalized}`);
        return true;
    }

    /**
     * Remove a domain from the whitelist.
     * @param {string} domain
     * @returns {Promise<boolean>} Whether the domain was removed
     */
    async remove(domain) {
        const normalized = this._normalize(domain);
        if (!this._whitelist.has(normalized)) return false;

        this._whitelist.delete(normalized);
        await this._persist();
        log.info(`Removed from whitelist: ${normalized}`);
        return true;
    }

    /**
     * Get all whitelisted domains.
     * @returns {string[]}
     */
    getAll() {
        return Array.from(this._whitelist).sort();
    }

    /**
     * Normalize domain string.
     * @param {string} domain
     * @returns {string}
     */
    _normalize(domain) {
        return domain
            .toLowerCase()
            .replace(/^www\./, '')
            .replace(/\/+$/, '')
            .trim();
    }

    /**
     * Persist whitelist to storage.
     */
    async _persist() {
        await StorageService.set(STORAGE_KEYS.WHITELIST, Array.from(this._whitelist));
    }
}
