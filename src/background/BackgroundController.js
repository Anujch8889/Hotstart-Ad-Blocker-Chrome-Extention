/**
 * BackgroundController.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Orchestrates all services
 * and handles message routing in the background.
 * 
 * Interface Segregation: Popup/content scripts only
 * communicate through the message API, not directly
 * with individual services.
 * 
 * Dependency Inversion: Depends on service abstractions,
 * not on Chrome APIs directly.
 */

import { FilterEngine } from '../core/FilterEngine.js';
import { StatsService } from '../services/StatsService.js';
import { WhitelistService } from '../services/WhitelistService.js';
import { FilterListService } from '../services/FilterListService.js';
import { BadgeService } from '../services/BadgeService.js';
import { StorageService } from '../services/StorageService.js';
import { MessageBus } from '../shared/MessageBus.js';
import { MSG, STORAGE_KEYS, DEFAULTS } from '../shared/constants.js';
import { Logger } from '../shared/Logger.js';

const log = new Logger('BackgroundController');

export class BackgroundController {
    constructor() {
        this._engine = new FilterEngine();
        this._stats = new StatsService();
        this._whitelist = new WhitelistService();
        this._filterList = new FilterListService();
        this._badge = new BadgeService();
        this._blockingEnabled = true;
        this._unsubscribeMessage = null;
    }

    /**
     * Bootstrap all services and start blocking.
     */
    async init() {
        log.info('Initializing Hotstart Ad Blocker...');

        // Load blocking state
        this._blockingEnabled = await StorageService.get(
            STORAGE_KEYS.BLOCKING_ENABLED,
            DEFAULTS.BLOCKING_ENABLED
        );

        // Initialize all services
        await Promise.all([
            this._stats.init(),
            this._whitelist.init(),
            this._filterList.init(),
            this._badge.init(DEFAULTS.SETTINGS.showBadge),
        ]);

        // Load and apply filter rules
        await this._loadFilters();

        // Register event listeners
        this._registerListeners();

        // Start message handler
        this._unsubscribeMessage = MessageBus.onMessage(
            (msg, sender) => this._handleMessage(msg, sender)
        );

        log.info('Hotstart Ad Blocker initialized successfully ✓');
    }

    /**
     * Load filter rules into the engine.
     */
    async _loadFilters() {
        try {
            this._engine.clearRules();
            const rules = await this._filterList.loadAllFilters();
            this._engine.addRules(rules);
        } catch (err) {
            log.error('Failed to load filters:', err);
        }
    }

    /**
     * Register Chrome event listeners.
     */
    _registerListeners() {
        // Track tab navigations — reset per-tab stats
        chrome.webNavigation.onCommitted.addListener((details) => {
            if (details.frameId === 0) {
                this._stats.resetTab(details.tabId);
                this._updateTabBadge(details.tabId, details.url);
            }
        });

        // Clean up when tabs close
        chrome.tabs.onRemoved.addListener((tabId) => {
            this._stats.removeTab(tabId);
        });

        // Handle declarativeNetRequest matched rules for stats
        if (chrome.declarativeNetRequest?.onRuleMatchedDebug) {
            chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((info) => {
                const tabId = info.request.tabId;
                if (tabId > 0) {
                    const url = info.request.url;
                    const domain = this._extractDomain(url);
                    this._stats.recordBlock(tabId, domain);
                    this._badge.updateCount(tabId, this._stats.getTabCount(tabId));
                }
            });
        }

        // Also listen for tab updates to refresh badge
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            if (changeInfo.status === 'loading' && tab.url) {
                this._updateTabBadge(tabId, tab.url);
            }
        });
    }

    /**
     * Update badge state for a tab based on blocking/whitelist status.
     */
    async _updateTabBadge(tabId, url) {
        const domain = this._extractDomain(url);

        if (!this._blockingEnabled) {
            await this._badge.showDisabled(tabId);
        } else if (domain && this._whitelist.isWhitelisted(domain)) {
            await this._badge.showWhitelisted(tabId);
        } else {
            await this._badge.showActive(tabId);
            await this._badge.updateCount(tabId, this._stats.getTabCount(tabId));
        }

        // Send cosmetic filters to content script
        if (this._blockingEnabled && domain && !this._whitelist.isWhitelisted(domain)) {
            const selectors = this._engine.matchCosmetic(domain);
            if (selectors.length > 0) {
                MessageBus.sendToTab(tabId, MSG.APPLY_COSMETIC_FILTERS, { selectors });
            }
        }
    }

    /**
     * Handle incoming messages from popup/content/options.
     */
    async _handleMessage(message, sender) {
        const { type, payload } = message;

        switch (type) {
            case MSG.GET_STATUS: {
                const tab = await this._getActiveTab();
                const domain = tab ? this._extractDomain(tab.url) : '';
                return {
                    enabled: this._blockingEnabled,
                    domain,
                    isWhitelisted: domain ? this._whitelist.isWhitelisted(domain) : false,
                    tabBlocked: tab ? this._stats.getTabCount(tab.id) : 0,
                    totalBlocked: this._stats.getAll().total,
                    engineStats: this._engine.getStats(),
                };
            }

            case MSG.TOGGLE_BLOCKING: {
                this._blockingEnabled = !this._blockingEnabled;
                await StorageService.set(STORAGE_KEYS.BLOCKING_ENABLED, this._blockingEnabled);

                // Update DNR rules
                await this._updateDNRState();

                // Update all tab badges
                const tabs = await chrome.tabs.query({});
                for (const tab of tabs) {
                    if (tab.url) await this._updateTabBadge(tab.id, tab.url);
                }

                return { enabled: this._blockingEnabled };
            }

            case MSG.WHITELIST_ADD: {
                const added = await this._whitelist.add(payload.domain);
                if (added) {
                    const tab = await this._getActiveTab();
                    if (tab) await this._updateTabBadge(tab.id, tab.url);
                }
                return { success: added };
            }

            case MSG.WHITELIST_REMOVE: {
                const removed = await this._whitelist.remove(payload.domain);
                if (removed) {
                    const tab = await this._getActiveTab();
                    if (tab) await this._updateTabBadge(tab.id, tab.url);
                }
                return { success: removed };
            }

            case MSG.GET_WHITELIST:
                return { whitelist: this._whitelist.getAll() };

            case MSG.GET_STATS:
                return this._stats.getAll();

            case MSG.RESET_STATS:
                await this._stats.reset();
                return { success: true };

            case MSG.GET_FILTER_LISTS:
                return { lists: this._filterList.getAll() };

            case MSG.GET_COSMETIC_FILTERS: {
                const domain = payload?.domain || '';
                const selectors = this._engine.matchCosmetic(domain);
                return { selectors };
            }

            case MSG.ADD_CUSTOM_FILTER: {
                const current = await this._filterList.getCustomFilters();
                const updated = current ? `${current}\n${payload.filter}` : payload.filter;
                await this._filterList.saveCustomFilters(updated);
                await this._loadFilters();
                return { success: true };
            }

            case MSG.REMOVE_CUSTOM_FILTER: {
                const filters = await this._filterList.getCustomFilters();
                const lines = filters.split('\n').filter((l) => l.trim() !== payload.filter.trim());
                await this._filterList.saveCustomFilters(lines.join('\n'));
                await this._loadFilters();
                return { success: true };
            }

            case MSG.EXPORT_SETTINGS: {
                const whitelist = this._whitelist.getAll();
                const customFilters = await this._filterList.getCustomFilters();
                const settings = await StorageService.get(STORAGE_KEYS.SETTINGS, DEFAULTS.SETTINGS);
                return { whitelist, customFilters, settings };
            }

            case MSG.IMPORT_SETTINGS: {
                if (payload.whitelist) {
                    for (const domain of payload.whitelist) {
                        await this._whitelist.add(domain);
                    }
                }
                if (payload.customFilters) {
                    await this._filterList.saveCustomFilters(payload.customFilters);
                }
                if (payload.settings) {
                    await StorageService.set(STORAGE_KEYS.SETTINGS, payload.settings);
                }
                await this._loadFilters();
                return { success: true };
            }

            default:
                log.warn(`Unknown message type: ${type}`);
                return { error: `Unknown message type: ${type}` };
        }
    }

    /**
     * Enable/disable declarativeNetRequest rules.
     */
    async _updateDNRState() {
        try {
            const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
            const ruleIds = existingRules.map((r) => r.id);

            if (!this._blockingEnabled && ruleIds.length > 0) {
                await chrome.declarativeNetRequest.updateDynamicRules({
                    removeRuleIds: ruleIds,
                });
            }
        } catch (err) {
            log.error('DNR state update failed:', err);
        }
    }

    /**
     * Get the currently active tab.
     * @returns {Promise<chrome.tabs.Tab|null>}
     */
    async _getActiveTab() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            return tab || null;
        } catch {
            return null;
        }
    }

    /**
     * Extract hostname from URL.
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
