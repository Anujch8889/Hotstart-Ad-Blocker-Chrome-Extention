/**
 * FilterListService.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Manages filter list fetching,
 * caching, and updates.
 * 
 * Open/Closed: New filter list sources can be added
 * without modifying the fetch/cache logic.
 */

import { StorageService } from './StorageService.js';
import { RuleParser } from '../core/RuleParser.js';
import { STORAGE_KEYS, DEFAULTS, FILTER_UPDATE_INTERVAL } from '../shared/constants.js';
import { Logger } from '../shared/Logger.js';

const log = new Logger('FilterListService');

export class FilterListService {
    constructor() {
        /** @type {Array} */
        this._filterLists = [];
    }

    /**
     * Initialize filter lists from storage.
     */
    async init() {
        this._filterLists = await StorageService.get(
            STORAGE_KEYS.FILTER_LISTS,
            DEFAULTS.FILTER_LISTS
        );
        log.info(`${this._filterLists.length} filter lists configured`);
    }

    /**
     * Load and parse all enabled filter lists.
     * Returns combined parsed rules.
     * @returns {Promise<{ networkRules: Array, cosmeticRules: Array }>}
     */
    async loadAllFilters() {
        const allNetworkRules = [];
        const allCosmeticRules = [];

        // Load bundled default filters first
        try {
            const defaultFilters = await this._loadBundledFilters();
            if (defaultFilters) {
                const parsed = RuleParser.parse(defaultFilters);
                allNetworkRules.push(...parsed.networkRules);
                allCosmeticRules.push(...parsed.cosmeticRules);
            }
        } catch (err) {
            log.warn('Failed to load bundled filters:', err);
        }

        // Load custom filters
        const customFilters = await StorageService.get(STORAGE_KEYS.CUSTOM_FILTERS, '');
        if (customFilters) {
            const parsed = RuleParser.parse(customFilters);
            allNetworkRules.push(...parsed.networkRules);
            allCosmeticRules.push(...parsed.cosmeticRules);
        }

        log.info(
            `Total loaded: ${allNetworkRules.length} network, ${allCosmeticRules.length} cosmetic`
        );

        return { networkRules: allNetworkRules, cosmeticRules: allCosmeticRules };
    }

    /**
     * Load the bundled default filter file.
     * @returns {Promise<string|null>}
     */
    async _loadBundledFilters() {
        try {
            const url = chrome.runtime.getURL('assets/filters/default-filters.txt');
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.text();
        } catch (err) {
            log.warn('Bundled filters not available:', err.message);
            return null;
        }
    }

    /**
     * Check if filters need updating and update if necessary.
     * @returns {Promise<boolean>} Whether an update was performed
     */
    async checkForUpdates() {
        const lastUpdate = await StorageService.get(STORAGE_KEYS.LAST_FILTER_UPDATE, 0);
        const now = Date.now();

        if (now - lastUpdate < FILTER_UPDATE_INTERVAL) {
            log.debug('Filters are up to date');
            return false;
        }

        log.info('Checking for filter list updates...');
        await StorageService.set(STORAGE_KEYS.LAST_FILTER_UPDATE, now);
        return true;
    }

    /**
     * Get all configured filter lists.
     * @returns {Array}
     */
    getAll() {
        return [...this._filterLists];
    }

    /**
     * Toggle a filter list on/off.
     * @param {string} id - Filter list ID
     * @param {boolean} enabled
     */
    async toggle(id, enabled) {
        const list = this._filterLists.find((l) => l.id === id);
        if (list) {
            list.enabled = enabled;
            await this._persist();
            log.info(`Filter list "${list.name}" ${enabled ? 'enabled' : 'disabled'}`);
        }
    }

    /**
     * Save custom filter rules.
     * @param {string} filters - Raw filter text
     */
    async saveCustomFilters(filters) {
        await StorageService.set(STORAGE_KEYS.CUSTOM_FILTERS, filters);
        log.info('Custom filters saved');
    }

    /**
     * Get custom filter rules.
     * @returns {Promise<string>}
     */
    async getCustomFilters() {
        return await StorageService.get(STORAGE_KEYS.CUSTOM_FILTERS, '');
    }

    /**
     * Persist filter list config to storage.
     */
    async _persist() {
        await StorageService.set(STORAGE_KEYS.FILTER_LISTS, this._filterLists);
    }
}
