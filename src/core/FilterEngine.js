/**
 * FilterEngine.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Central matching engine that
 * determines if a request/element should be blocked.
 * 
 * Open/Closed: New rule types can be plugged in via
 * addRules() without modifying engine internals.
 * 
 * Dependency Inversion: Depends on NetworkFilter and
 * CosmeticFilter abstractions, not on Chrome APIs.
 */

import { Logger } from '../shared/Logger.js';

const log = new Logger('FilterEngine');

export class FilterEngine {
    constructor() {
        /** @type {import('./NetworkFilter.js').NetworkFilter[]} */
        this._networkRules = [];
        /** @type {import('./NetworkFilter.js').NetworkFilter[]} */
        this._networkExceptions = [];
        /** @type {import('./CosmeticFilter.js').CosmeticFilter[]} */
        this._cosmeticRules = [];
        /** @type {import('./CosmeticFilter.js').CosmeticFilter[]} */
        this._cosmeticExceptions = [];

        this._initialized = false;
    }

    /**
     * Add parsed rules to the engine.
     * @param {{ networkRules: import('./NetworkFilter.js').NetworkFilter[], cosmeticRules: import('./CosmeticFilter.js').CosmeticFilter[] }} rules
     */
    addRules({ networkRules = [], cosmeticRules = [] }) {
        for (const rule of networkRules) {
            if (rule.isException) {
                this._networkExceptions.push(rule);
            } else {
                this._networkRules.push(rule);
            }
        }

        for (const rule of cosmeticRules) {
            if (rule.isException) {
                this._cosmeticExceptions.push(rule);
            } else {
                this._cosmeticRules.push(rule);
            }
        }

        this._initialized = true;
        log.info(
            `Engine loaded: ${this._networkRules.length} network, ` +
            `${this._networkExceptions.length} exceptions, ` +
            `${this._cosmeticRules.length} cosmetic rules`
        );
    }

    /**
     * Clear all rules from the engine.
     */
    clearRules() {
        this._networkRules = [];
        this._networkExceptions = [];
        this._cosmeticRules = [];
        this._cosmeticExceptions = [];
        this._initialized = false;
        log.info('All rules cleared');
    }

    /**
     * Check if a network request should be blocked.
     * @param {string} url - Request URL
     * @param {string} sourceDomain - Domain of the requesting page
     * @param {string} resourceType - Resource type (script, image, etc.)
     * @returns {{ blocked: boolean, rule: string|null }}
     */
    matchNetwork(url, sourceDomain = '', resourceType = '') {
        if (!this._initialized) {
            return { blocked: false, rule: null };
        }

        // Check exceptions first (@@rules)
        for (const exception of this._networkExceptions) {
            if (exception.matches(url, sourceDomain, resourceType)) {
                return { blocked: false, rule: exception.raw };
            }
        }

        // Check blocking rules
        for (const rule of this._networkRules) {
            if (rule.matches(url, sourceDomain, resourceType)) {
                return { blocked: true, rule: rule.raw };
            }
        }

        return { blocked: false, rule: null };
    }

    /**
     * Get CSS selectors to hide for a specific domain.
     * @param {string} domain - Page domain
     * @returns {string[]} Array of CSS selectors
     */
    matchCosmetic(domain) {
        if (!this._initialized) return [];

        // Gather exception selectors for this domain
        const exceptionSelectors = new Set();
        for (const exception of this._cosmeticExceptions) {
            if (exception.domains.length === 0 || exception.domains.some((d) => domain.endsWith(d))) {
                exceptionSelectors.add(exception.selector);
            }
        }

        // Gather matching selectors, excluding exceptions
        const selectors = [];
        for (const rule of this._cosmeticRules) {
            if (rule.appliesTo(domain) && !exceptionSelectors.has(rule.selector)) {
                selectors.push(rule.selector);
            }
        }

        return selectors;
    }

    /**
     * Get engine statistics.
     * @returns {Object}
     */
    getStats() {
        return {
            networkRules: this._networkRules.length,
            networkExceptions: this._networkExceptions.length,
            cosmeticRules: this._cosmeticRules.length,
            cosmeticExceptions: this._cosmeticExceptions.length,
            initialized: this._initialized,
        };
    }
}
