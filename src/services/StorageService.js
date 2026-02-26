/**
 * StorageService.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Wraps chrome.storage.local
 * with a clean async interface and default values.
 * 
 * Dependency Inversion: All other services depend on
 * this abstraction rather than calling chrome.storage directly.
 */

import { Logger } from '../shared/Logger.js';

const log = new Logger('StorageService');

export class StorageService {
    /**
     * Get a value from storage.
     * @param {string} key - Storage key
     * @param {*} [defaultValue=null] - Default if key doesn't exist
     * @returns {Promise<*>}
     */
    static async get(key, defaultValue = null) {
        try {
            const result = await chrome.storage.local.get(key);
            return result[key] !== undefined ? result[key] : defaultValue;
        } catch (err) {
            log.error(`Failed to get "${key}":`, err);
            return defaultValue;
        }
    }

    /**
     * Get multiple values from storage.
     * @param {Object} keysWithDefaults - { key: defaultValue, ... }
     * @returns {Promise<Object>}
     */
    static async getMultiple(keysWithDefaults) {
        try {
            const keys = Object.keys(keysWithDefaults);
            const result = await chrome.storage.local.get(keys);
            const merged = {};
            for (const key of keys) {
                merged[key] = result[key] !== undefined ? result[key] : keysWithDefaults[key];
            }
            return merged;
        } catch (err) {
            log.error('Failed to get multiple keys:', err);
            return { ...keysWithDefaults };
        }
    }

    /**
     * Set a value in storage.
     * @param {string} key - Storage key
     * @param {*} value - Value to store
     * @returns {Promise<void>}
     */
    static async set(key, value) {
        try {
            await chrome.storage.local.set({ [key]: value });
        } catch (err) {
            log.error(`Failed to set "${key}":`, err);
        }
    }

    /**
     * Set multiple values at once.
     * @param {Object} items - { key: value, ... }
     * @returns {Promise<void>}
     */
    static async setMultiple(items) {
        try {
            await chrome.storage.local.set(items);
        } catch (err) {
            log.error('Failed to set multiple keys:', err);
        }
    }

    /**
     * Remove a key from storage.
     * @param {string} key
     * @returns {Promise<void>}
     */
    static async remove(key) {
        try {
            await chrome.storage.local.remove(key);
        } catch (err) {
            log.error(`Failed to remove "${key}":`, err);
        }
    }

    /**
     * Clear all storage.
     * @returns {Promise<void>}
     */
    static async clear() {
        try {
            await chrome.storage.local.clear();
            log.info('Storage cleared');
        } catch (err) {
            log.error('Failed to clear storage:', err);
        }
    }
}
