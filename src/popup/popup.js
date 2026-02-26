/**
 * popup.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Thin UI controller for the
 * popup. All business logic lives in BackgroundController.
 * 
 * Interface Segregation: Only uses MSG constants to
 * communicate — no direct access to services.
 */

(function () {
    'use strict';

    // ── DOM Elements ──────────────────────────────
    const dom = {
        container: document.querySelector('.popup-container'),
        toggleInput: document.getElementById('toggleInput'),
        tabBlocked: document.getElementById('tabBlocked'),
        totalBlocked: document.getElementById('totalBlocked'),
        siteDomain: document.getElementById('siteDomain'),
        siteStatus: document.getElementById('siteStatus'),
        whitelistBtn: document.getElementById('whitelistBtn'),
        whitelistIcon: document.getElementById('whitelistIcon'),
        whitelistText: document.getElementById('whitelistText'),
        filterCount: document.getElementById('filterCount'),
        cosmeticCount: document.getElementById('cosmeticCount'),
        engineStatus: document.getElementById('engineStatus'),
        optionsLink: document.getElementById('optionsLink'),
        rateLink: document.getElementById('rateLink'),
        shareLink: document.getElementById('shareLink'),
    };

    // ── State ─────────────────────────────────────
    let state = {
        enabled: true,
        domain: '',
        isWhitelisted: false,
        tabBlocked: 0,
        totalBlocked: 0,
    };

    // ── Messaging ─────────────────────────────────
    function sendMessage(type, payload = null) {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ type, payload }, (response) => {
                if (chrome.runtime.lastError) {
                    console.warn('Message error:', chrome.runtime.lastError.message);
                    resolve(null);
                    return;
                }
                resolve(response);
            });
        });
    }

    // ── Animate number counting ───────────────────
    function animateNumber(element, target) {
        const current = parseInt(element.textContent.replace(/,/g, '')) || 0;
        if (current === target) return;

        const duration = 600;
        const start = performance.now();

        function update(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            const value = Math.round(current + (target - current) * eased);
            element.textContent = value.toLocaleString();

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }

    // ── Update UI from state ──────────────────────
    function updateUI() {
        // Toggle
        dom.toggleInput.checked = state.enabled;
        dom.container.classList.toggle('disabled', !state.enabled);

        // Stats
        animateNumber(dom.tabBlocked, state.tabBlocked);
        animateNumber(dom.totalBlocked, state.totalBlocked);

        // Domain info
        dom.siteDomain.textContent = state.domain || 'No site';

        // Status indicator
        if (!state.enabled) {
            dom.siteStatus.textContent = 'Blocking Disabled';
            dom.siteStatus.className = 'site-status disabled';
        } else if (state.isWhitelisted) {
            dom.siteStatus.textContent = 'Whitelisted';
            dom.siteStatus.className = 'site-status whitelisted';
        } else {
            dom.siteStatus.textContent = 'Protected';
            dom.siteStatus.className = 'site-status';
        }

        // Whitelist button
        if (state.isWhitelisted) {
            dom.whitelistBtn.classList.add('active');
            dom.whitelistIcon.textContent = '✓';
            dom.whitelistText.textContent = 'Whitelisted';
        } else {
            dom.whitelistBtn.classList.remove('active');
            dom.whitelistIcon.textContent = '✚';
            dom.whitelistText.textContent = 'Whitelist';
        }

        // Engine stats
        if (state.engineStats) {
            dom.filterCount.textContent = formatCount(state.engineStats.networkRules || 0);
            dom.cosmeticCount.textContent = formatCount(state.engineStats.cosmeticRules || 0);
            dom.engineStatus.textContent = state.enabled ? 'Active' : 'Off';
            dom.engineStatus.style.color = state.enabled ? '#00E676' : '#FF5252';
        }
    }

    function formatCount(n) {
        if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
        return String(n);
    }

    // ── Load status from background ───────────────
    async function loadStatus() {
        const response = await sendMessage('GET_STATUS');
        if (!response) return;

        state = {
            enabled: response.enabled,
            domain: response.domain,
            isWhitelisted: response.isWhitelisted,
            tabBlocked: response.tabBlocked,
            totalBlocked: response.totalBlocked,
            engineStats: response.engineStats,
        };

        updateUI();
    }

    // ── Event Handlers ────────────────────────────
    dom.toggleInput.addEventListener('change', async () => {
        const response = await sendMessage('TOGGLE_BLOCKING');
        if (response) {
            state.enabled = response.enabled;
            updateUI();
        }
    });

    dom.whitelistBtn.addEventListener('click', async () => {
        if (!state.domain) return;

        if (state.isWhitelisted) {
            const response = await sendMessage('WHITELIST_REMOVE', { domain: state.domain });
            if (response?.success) {
                state.isWhitelisted = false;
                updateUI();
            }
        } else {
            const response = await sendMessage('WHITELIST_ADD', { domain: state.domain });
            if (response?.success) {
                state.isWhitelisted = true;
                updateUI();
            }
        }
    });

    dom.optionsLink.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.runtime.openOptionsPage();
    });

    dom.rateLink.addEventListener('click', (e) => {
        e.preventDefault();
        const extId = chrome.runtime.id;
        chrome.tabs.create({
            url: `https://chrome.google.com/webstore/detail/${extId}`,
        });
    });

    dom.shareLink.addEventListener('click', (e) => {
        e.preventDefault();
        const extId = chrome.runtime.id;
        const shareUrl = `https://chrome.google.com/webstore/detail/${extId}`;
        const text = encodeURIComponent('Check out Hotstart Ad Blocker — a fast, lightweight ad blocker for Chrome!');
        chrome.tabs.create({
            url: `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(shareUrl)}`,
        });
    });

    // ── Initialize ────────────────────────────────
    loadStatus();
})();
