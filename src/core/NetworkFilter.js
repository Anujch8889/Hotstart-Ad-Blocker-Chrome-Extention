/**
 * NetworkFilter.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Data class representing a
 * single network-level blocking rule.
 * 
 * Open/Closed: New filter fields can be added without
 * modifying existing matching logic.
 */

export class NetworkFilter {
    /**
     * @param {Object} options
     * @param {string} options.pattern - URL pattern to match
     * @param {RegExp} [options.regex] - Compiled regex for matching
     * @param {boolean} [options.isException=false] - Is this an exception rule?
     * @param {string[]} [options.domains] - Domains this rule applies to
     * @param {string[]} [options.excludedDomains] - Domains to exclude
     * @param {string[]} [options.resourceTypes] - Resource types to match
     * @param {boolean} [options.thirdParty] - Only match third-party requests
     * @param {string} options.raw - Original raw filter text
     */
    constructor({
        pattern,
        regex = null,
        isException = false,
        domains = [],
        excludedDomains = [],
        resourceTypes = [],
        thirdParty = null,
        raw = '',
    }) {
        this.pattern = pattern;
        this.regex = regex;
        this.isException = isException;
        this.domains = domains;
        this.excludedDomains = excludedDomains;
        this.resourceTypes = resourceTypes;
        this.thirdParty = thirdParty;
        this.raw = raw;
    }

    /**
     * Test if this filter matches a given URL.
     * @param {string} url - Request URL
     * @param {string} sourceDomain - Domain of the page making the request
     * @param {string} resourceType - Type of resource being requested
     * @returns {boolean}
     */
    matches(url, sourceDomain = '', resourceType = '') {
        // Check resource type filter
        if (this.resourceTypes.length > 0 && !this.resourceTypes.includes(resourceType)) {
            return false;
        }

        // Check domain restrictions
        if (this.domains.length > 0) {
            const domainMatch = this.domains.some((d) => sourceDomain.endsWith(d));
            if (!domainMatch) return false;
        }

        // Check excluded domains
        if (this.excludedDomains.length > 0) {
            const excluded = this.excludedDomains.some((d) => sourceDomain.endsWith(d));
            if (excluded) return false;
        }

        // Check third-party
        if (this.thirdParty !== null) {
            const urlDomain = this._extractDomain(url);
            const isThirdParty = urlDomain !== sourceDomain;
            if (this.thirdParty !== isThirdParty) return false;
        }

        // Match by regex or pattern
        if (this.regex) {
            return this.regex.test(url);
        }

        return url.includes(this.pattern);
    }

    /**
     * Extract domain from a URL string.
     * @param {string} url
     * @returns {string}
     */
    _extractDomain(url) {
        try {
            return new URL(url).hostname;
        } catch {
            return '';
        }
    }
}
