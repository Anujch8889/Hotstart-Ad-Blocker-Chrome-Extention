/**
 * MessageBus.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Abstracts chrome.runtime 
 * message passing into a clean, typed API.
 * 
 * Dependency Inversion: Other modules depend on this
 * abstraction rather than directly on chrome.runtime.
 */

export class MessageBus {
    /**
     * Send a message to the background service worker.
     * @param {string} type - Message type from MSG constants
     * @param {*} [payload] - Optional data payload
     * @returns {Promise<*>} Response from background
     */
    static async send(type, payload = null) {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({ type, payload }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }
                resolve(response);
            });
        });
    }

    /**
     * Send a message to a specific tab's content script.
     * @param {number} tabId - Target tab ID
     * @param {string} type - Message type
     * @param {*} [payload] - Optional data payload
     * @returns {Promise<*>}
     */
    static async sendToTab(tabId, type, payload = null) {
        return new Promise((resolve, reject) => {
            chrome.tabs.sendMessage(tabId, { type, payload }, (response) => {
                if (chrome.runtime.lastError) {
                    // Content script might not be loaded yet — not a critical error
                    resolve(null);
                    return;
                }
                resolve(response);
            });
        });
    }

    /**
     * Register a message handler.
     * @param {Function} handler - (message, sender) => response | Promise<response>
     * @returns {Function} Unsubscribe function
     */
    static onMessage(handler) {
        const listener = (message, sender, sendResponse) => {
            const result = handler(message, sender);

            if (result instanceof Promise) {
                result
                    .then(sendResponse)
                    .catch((err) => sendResponse({ error: err.message }));
                return true; // Keep channel open for async
            }

            sendResponse(result);
            return false;
        };

        chrome.runtime.onMessage.addListener(listener);

        // Return unsubscribe function (Open/Closed — caller controls lifecycle)
        return () => chrome.runtime.onMessage.removeListener(listener);
    }
}
