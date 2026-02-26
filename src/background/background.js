/**
 * background.js
 * ─────────────────────────────────────────────────
 * MV3 Service Worker entry point.
 * Single Responsibility: Only bootstraps the controller.
 */

import { BackgroundController } from './BackgroundController.js';

const controller = new BackgroundController();

// Initialize on service worker startup
controller.init().catch((err) => {
    console.error('[Hotstart] Failed to initialize:', err);
});

// Handle install/update events
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.info('[Hotstart] Extension installed — Welcome! 🚀');
    } else if (details.reason === 'update') {
        console.info(`[Hotstart] Updated to v${chrome.runtime.getManifest().version}`);
    }
});
