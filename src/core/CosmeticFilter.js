/**
 * CosmeticFilter.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Data class representing a
 * CSS-based element hiding rule.
 */

export class CosmeticFilter {
    /**
     * @param {Object} options
     * @param {string} options.selector - CSS selector to hide
     * @param {string[]} [options.domains] - Domains this rule applies to (empty = all)
     * @param {string[]} [options.excludedDomains] - Domains to exclude
     * @param {boolean} [options.isException=false] - Exception (unhide) rule
     * @param {string} options.raw - Original raw filter text
     */
    constructor({
        selector,
        domains = [],
        excludedDomains = [],
        isException = false,
        raw = '',
    }) {
        this.selector = selector;
        this.domains = domains;
        this.excludedDomains = excludedDomains;
        this.isException = isException;
        this.raw = raw;
    }

    /**
     * Check if this cosmetic filter applies to a given domain.
     * @param {string} domain - Page domain
     * @returns {boolean}
     */
    appliesTo(domain) {
        // Exception rules — used to unhide
        if (this.isException) return false;

        // Excluded domains take priority
        if (this.excludedDomains.length > 0) {
            if (this.excludedDomains.some((d) => domain.endsWith(d))) {
                return false;
            }
        }

        // If no domain restrictions, applies everywhere
        if (this.domains.length === 0) return true;

        // Check if domain matches
        return this.domains.some((d) => domain.endsWith(d));
    }
}
