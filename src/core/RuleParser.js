/**
 * RuleParser.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Parses EasyList / AdBlock Plus 
 * filter syntax into structured NetworkFilter & CosmeticFilter objects.
 * 
 * Open/Closed: New filter formats can be supported by
 * extending this parser without modifying FilterEngine.
 */

import { NetworkFilter } from './NetworkFilter.js';
import { CosmeticFilter } from './CosmeticFilter.js';
import { Logger } from '../shared/Logger.js';

const log = new Logger('RuleParser', 'WARN');

export class RuleParser {
    /**
     * Parse raw filter list text into categorized rules.
     * @param {string} rawText - Raw EasyList-format filter text
     * @returns {{ networkRules: NetworkFilter[], cosmeticRules: CosmeticFilter[] }}
     */
    static parse(rawText) {
        const networkRules = [];
        const cosmeticRules = [];

        const lines = rawText.split('\n');

        for (const rawLine of lines) {
            const line = rawLine.trim();

            // Skip empty lines, comments, and header
            if (!line || line.startsWith('!') || line.startsWith('[')) {
                continue;
            }

            try {
                // Cosmetic filter (element hiding)
                if (line.includes('##') || line.includes('#@#')) {
                    const cosmetic = RuleParser._parseCosmeticRule(line);
                    if (cosmetic) cosmeticRules.push(cosmetic);
                } else {
                    // Network filter
                    const network = RuleParser._parseNetworkRule(line);
                    if (network) networkRules.push(network);
                }
            } catch (e) {
                log.debug(`Skipping unparseable rule: ${line}`);
            }
        }

        log.info(`Parsed ${networkRules.length} network + ${cosmeticRules.length} cosmetic rules`);
        return { networkRules, cosmeticRules };
    }

    /**
     * Parse a single cosmetic (element hiding) rule.
     * Format: domain1,domain2##selector  OR  domain1,domain2#@#selector (exception)
     * @param {string} line
     * @returns {CosmeticFilter|null}
     */
    static _parseCosmeticRule(line) {
        const isException = line.includes('#@#');
        const separator = isException ? '#@#' : '##';
        const parts = line.split(separator);

        if (parts.length < 2) return null;

        const domainPart = parts[0].trim();
        const selector = parts.slice(1).join(separator).trim();

        if (!selector) return null;

        const domains = [];
        const excludedDomains = [];

        if (domainPart) {
            domainPart.split(',').forEach((d) => {
                const domain = d.trim();
                if (domain.startsWith('~')) {
                    excludedDomains.push(domain.slice(1));
                } else {
                    domains.push(domain);
                }
            });
        }

        return new CosmeticFilter({
            selector,
            domains,
            excludedDomains,
            isException,
            raw: line,
        });
    }

    /**
     * Parse a single network blocking rule.
     * Format: @@||example.com^$option1,option2 (exception) or ||example.com^$option1 (block)
     * @param {string} line
     * @returns {NetworkFilter|null}
     */
    static _parseNetworkRule(line) {
        let rule = line;
        const isException = rule.startsWith('@@');

        if (isException) {
            rule = rule.slice(2);
        }

        // Split off options
        let optionsPart = '';
        const dollarIndex = rule.lastIndexOf('$');
        if (dollarIndex > 0) {
            optionsPart = rule.slice(dollarIndex + 1);
            rule = rule.slice(0, dollarIndex);
        }

        // Convert pattern to regex
        const pattern = rule;
        const regex = RuleParser._patternToRegex(pattern);

        if (!regex) return null;

        // Parse options
        const options = RuleParser._parseOptions(optionsPart);

        return new NetworkFilter({
            pattern,
            regex,
            isException,
            domains: options.domains,
            excludedDomains: options.excludedDomains,
            resourceTypes: options.resourceTypes,
            thirdParty: options.thirdParty,
            raw: line,
        });
    }

    /**
     * Convert an AdBlock pattern into a RegExp.
     * @param {string} pattern
     * @returns {RegExp|null}
     */
    static _patternToRegex(pattern) {
        try {
            // Already a regex (starts with /)
            if (pattern.startsWith('/') && pattern.endsWith('/')) {
                return new RegExp(pattern.slice(1, -1), 'i');
            }

            let escaped = pattern
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&') // Escape regex specials
                .replace(/\\\*/g, '.*')                    // * → .*
                .replace(/\\\^/g, '[^\\w.%-]')            // ^ → separator
                .replace(/^\\\|\\\|/, '^https?://([a-z0-9-]+\\.)*') // || → domain anchor
                .replace(/^\\\|/, '^')                     // | at start → string start
                .replace(/\\\|$/, '$');                    // | at end → string end

            return new RegExp(escaped, 'i');
        } catch {
            return null;
        }
    }

    /**
     * Parse the $options part of a filter rule.
     * @param {string} optionsStr
     * @returns {Object}
     */
    static _parseOptions(optionsStr) {
        const result = {
            domains: [],
            excludedDomains: [],
            resourceTypes: [],
            thirdParty: null,
        };

        if (!optionsStr) return result;

        const options = optionsStr.split(',');

        for (const opt of options) {
            const option = opt.trim().toLowerCase();

            if (option === 'third-party') {
                result.thirdParty = true;
            } else if (option === '~third-party') {
                result.thirdParty = false;
            } else if (option.startsWith('domain=')) {
                const domainList = option.slice(7).split('|');
                domainList.forEach((d) => {
                    if (d.startsWith('~')) {
                        result.excludedDomains.push(d.slice(1));
                    } else {
                        result.domains.push(d);
                    }
                });
            } else if (['script', 'image', 'stylesheet', 'font', 'media', 'xmlhttprequest', 'subdocument', 'object', 'ping', 'other'].includes(option)) {
                result.resourceTypes.push(option);
            }
        }

        return result;
    }
}
