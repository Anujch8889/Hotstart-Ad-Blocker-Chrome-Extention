/**
 * StatsService.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Tracks ad blocking statistics
 * (total blocked, per-domain, per-tab).
 * 
 * Liskov Substitution: Follows same init/destroy lifecycle
 * as other services.
 */

import { StorageService } from './StorageService.js';
import { STORAGE_KEYS, DEFAULTS } from '../shared/constants.js';
import { Logger } from '../shared/Logger.js';

const log = new Logger('StatsService');

export class StatsService {
    constructor() {
        this._totalBlocked = 0;
        this._perDomain = {};
        this._perTab = {};
        this._startDate = null;
        this._saveTimer = null;
    }

    /**
     * Initialize stats from storage.
     */
    async init() {
        const stats = await StorageService.get(STORAGE_KEYS.STATS_TOTAL, DEFAULTS.STATS);
        this._totalBlocked = stats.total || 0;
        this._perDomain = stats.perDomain || {};
        this._startDate = stats.startDate || new Date().toISOString();

        // Auto-save every 30 seconds
        this._saveTimer = setInterval(() => this._persist(), 30000);

        log.info(`Stats loaded: ${this._totalBlocked} total blocked`);
    }

    /**
     * Clean up resources.
     */
    destroy() {
        if (this._saveTimer) {
            clearInterval(this._saveTimer);
            this._saveTimer = null;
        }
        this._persist();
    }

    /**
     * Record a blocked request.
     * @param {number} tabId - Tab where the block happened
     * @param {string} domain - Domain of the page
     */
    recordBlock(tabId, domain) {
        this._totalBlocked++;

        // Per-domain stats
        if (domain) {
            this._perDomain[domain] = (this._perDomain[domain] || 0) + 1;
        }

        // Per-tab stats (for badge display)
        this._perTab[tabId] = (this._perTab[tabId] || 0) + 1;
    }

    /**
     * Get blocked count for a specific tab.
     * @param {number} tabId
     * @returns {number}
     */
    getTabCount(tabId) {
        return this._perTab[tabId] || 0;
    }

    /**
     * Reset tab counter (e.g., on navigation).
     * @param {number} tabId
     */
    resetTab(tabId) {
        this._perTab[tabId] = 0;
    }

    /**
     * Remove tab data when tab closes.
     * @param {number} tabId
     */
    removeTab(tabId) {
        delete this._perTab[tabId];
    }

    /**
     * Get all stats for display.
     * @returns {Object}
     */
    getAll() {
        return {
            total: this._totalBlocked,
            perDomain: { ...this._perDomain },
            startDate: this._startDate,
            topDomains: this._getTopDomains(10),
        };
    }

    /**
     * Reset all statistics.
     */
    async reset() {
        this._totalBlocked = 0;
        this._perDomain = {};
        this._perTab = {};
        this._startDate = new Date().toISOString();
        await this._persist();
        log.info('Stats reset');
    }

    /**
     * Get top N domains by blocked count.
     * @param {number} n
     * @returns {Array<{domain: string, count: number}>}
     */
    _getTopDomains(n) {
        return Object.entries(this._perDomain)
            .sort(([, a], [, b]) => b - a)
            .slice(0, n)
            .map(([domain, count]) => ({ domain, count }));
    }

    /**
     * Persist stats to storage.
     */
    async _persist() {
        await StorageService.set(STORAGE_KEYS.STATS_TOTAL, {
            total: this._totalBlocked,
            perDomain: this._perDomain,
            startDate: this._startDate,
        });
    }
}
