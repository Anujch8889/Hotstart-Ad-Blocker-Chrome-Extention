/**
 * content.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Applies cosmetic filters
 * (element hiding) to the current page's DOM.
 * 
 * Uses MutationObserver to handle dynamically injected ads.
 * Communicates with background via message passing only.
 */

(function () {
    'use strict';

    const STYLE_ID = 'hotstart-cosmetic-filters';
    let appliedSelectors = new Set();
    let observer = null;

    /**
     * Apply CSS selectors to hide ad elements.
     * @param {string[]} selectors
     */
    function applyFilters(selectors) {
        if (!selectors || selectors.length === 0) return;

        // Track applied selectors to avoid duplicates
        const newSelectors = selectors.filter((s) => !appliedSelectors.has(s));
        if (newSelectors.length === 0) return;

        newSelectors.forEach((s) => appliedSelectors.add(s));

        // Create or update the style element
        let styleEl = document.getElementById(STYLE_ID);
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = STYLE_ID;
            styleEl.setAttribute('type', 'text/css');
            (document.head || document.documentElement).appendChild(styleEl);
        }

        // Build CSS rules — hide matching elements
        const css = newSelectors
            .map((selector) => {
                try {
                    // Validate selector
                    document.querySelector(selector);
                    return `${selector} { display: none !important; visibility: hidden !important; height: 0 !important; min-height: 0 !important; overflow: hidden !important; }`;
                } catch {
                    return ''; // Invalid selector — skip
                }
            })
            .filter(Boolean)
            .join('\n');

        if (css) {
            styleEl.textContent += '\n' + css;
        }
    }

    /**
     * Request cosmetic filters from background.
     */
    function requestFilters() {
        try {
            chrome.runtime.sendMessage(
                { type: 'GET_COSMETIC_FILTERS', payload: { domain: location.hostname } },
                (response) => {
                    if (chrome.runtime.lastError) return;
                    if (response?.selectors) {
                        applyFilters(response.selectors);
                    }
                }
            );
        } catch {
            // Extension context may be invalidated
        }
    }

    /**
     * Set up MutationObserver to re-hide dynamically added ad elements.
     */
    function setupObserver() {
        if (observer) return;

        observer = new MutationObserver((mutations) => {
            let shouldReapply = false;

            for (const mutation of mutations) {
                if (mutation.addedNodes.length > 0) {
                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            // Check if any applied selector matches the new node or its children
                            if (node.querySelector && appliedSelectors.size > 0) {
                                shouldReapply = true;
                                break;
                            }
                        }
                    }
                }
                if (shouldReapply) break;
            }

            if (shouldReapply) {
                reapplyHiddenStyles();
            }
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
        });
    }

    /**
     * Re-apply hiding to dynamically added elements.
     */
    function reapplyHiddenStyles() {
        for (const selector of appliedSelectors) {
            try {
                const elements = document.querySelectorAll(selector);
                elements.forEach((el) => {
                    if (el.style.display !== 'none') {
                        el.style.setProperty('display', 'none', 'important');
                        el.style.setProperty('visibility', 'hidden', 'important');
                    }
                });
            } catch {
                // Invalid selector
            }
        }
    }

    // Listen for cosmetic filter messages from background
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.type === 'APPLY_COSMETIC_FILTERS' && message.payload?.selectors) {
            applyFilters(message.payload.selectors);
            sendResponse({ applied: true });
        }
        return false;
    });

    // Request filters when page loads
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            requestFilters();
            setupObserver();
        });
    } else {
        requestFilters();
        setupObserver();
    }
})();
