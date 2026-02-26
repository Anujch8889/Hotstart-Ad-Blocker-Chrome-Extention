/**
 * BadgeService.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Updates the extension icon
 * badge to show blocked ad count per tab.
 */

import { BADGE_COLORS } from '../shared/constants.js';
import { Logger } from '../shared/Logger.js';

const log = new Logger('BadgeService');

export class BadgeService {
    constructor() {
        this._showBadge = true;
    }

    /**
     * Initialize badge appearance.
     * @param {boolean} [showBadge=true]
     */
    async init(showBadge = true) {
        this._showBadge = showBadge;
        await this._setColor(BADGE_COLORS.ACTIVE);
        log.info('Badge service initialized');
    }

    /**
     * Update the badge text for a specific tab.
     * @param {number} tabId
     * @param {number} count - Number of blocked requests
     */
    async updateCount(tabId, count) {
        if (!this._showBadge) {
            await this._clearBadge(tabId);
            return;
        }

        const text = count > 0 ? this._formatCount(count) : '';

        try {
            await chrome.action.setBadgeText({ text, tabId });
        } catch (err) {
            log.debug(`Badge update failed for tab ${tabId}:`, err.message);
        }
    }

    /**
     * Show that blocking is disabled for this tab.
     * @param {number} tabId
     */
    async showDisabled(tabId) {
        try {
            await chrome.action.setBadgeText({ text: 'OFF', tabId });
            await chrome.action.setBadgeBackgroundColor({
                color: BADGE_COLORS.DISABLED,
                tabId,
            });
        } catch (err) {
            log.debug('Badge disabled state failed:', err.message);
        }
    }

    /**
     * Show that site is whitelisted.
     * @param {number} tabId
     */
    async showWhitelisted(tabId) {
        try {
            await chrome.action.setBadgeText({ text: '✓', tabId });
            await chrome.action.setBadgeBackgroundColor({
                color: BADGE_COLORS.WHITELISTED,
                tabId,
            });
        } catch (err) {
            log.debug('Badge whitelisted state failed:', err.message);
        }
    }

    /**
     * Reset badge to active state.
     * @param {number} tabId
     */
    async showActive(tabId) {
        try {
            await chrome.action.setBadgeBackgroundColor({
                color: BADGE_COLORS.ACTIVE,
                tabId,
            });
        } catch (err) {
            log.debug('Badge active state failed:', err.message);
        }
    }

    /**
     * Toggle badge visibility.
     * @param {boolean} show
     */
    setVisibility(show) {
        this._showBadge = show;
    }

    /**
     * Format large numbers compactly.
     * @param {number} count
     * @returns {string}
     */
    _formatCount(count) {
        if (count >= 1000) {
            return `${(count / 1000).toFixed(1)}k`;
        }
        return String(count);
    }

    /**
     * Clear badge for a tab.
     * @param {number} tabId
     */
    async _clearBadge(tabId) {
        try {
            await chrome.action.setBadgeText({ text: '', tabId });
        } catch {
            // Tab may no longer exist
        }
    }

    /**
     * Set badge background color globally.
     * @param {string} color
     */
    async _setColor(color) {
        try {
            await chrome.action.setBadgeBackgroundColor({ color });
        } catch (err) {
            log.debug('Badge color set failed:', err.message);
        }
    }
}
