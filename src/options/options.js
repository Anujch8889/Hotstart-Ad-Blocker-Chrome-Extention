/**
 * options.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: UI controller for the
 * options/settings page. All logic delegated to
 * BackgroundController via messaging.
 */

(function () {
    'use strict';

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

    // ── Tab Navigation ────────────────────────────
    const navItems = document.querySelectorAll('.nav-item');
    const tabContents = document.querySelectorAll('.tab-content');

    navItems.forEach((item) => {
        item.addEventListener('click', () => {
            const tabId = item.dataset.tab;

            // Update nav state
            navItems.forEach((n) => n.classList.remove('active'));
            item.classList.add('active');

            // Show target tab
            tabContents.forEach((t) => t.classList.remove('active'));
            const target = document.getElementById(`tab-${tabId}`);
            if (target) {
                target.classList.add('active');
            }
        });
    });

    // ── General Settings ──────────────────────────
    const showBadge = document.getElementById('showBadge');
    const blockThirdParty = document.getElementById('blockThirdParty');
    const blockTrackers = document.getElementById('blockTrackers');
    const cosmeticFiltering = document.getElementById('cosmeticFiltering');

    async function loadSettings() {
        const data = await chrome.storage.local.get('settings');
        const settings = data.settings || {};

        showBadge.checked = settings.showBadge !== false;
        blockThirdParty.checked = settings.blockThirdParty !== false;
        blockTrackers.checked = settings.blockTrackers !== false;
        cosmeticFiltering.checked = settings.cosmeticFiltering !== false;
    }

    async function saveSettings() {
        const settings = {
            showBadge: showBadge.checked,
            blockThirdParty: blockThirdParty.checked,
            blockTrackers: blockTrackers.checked,
            cosmeticFiltering: cosmeticFiltering.checked,
        };
        await chrome.storage.local.set({ settings });
    }

    [showBadge, blockThirdParty, blockTrackers, cosmeticFiltering].forEach((el) => {
        el.addEventListener('change', saveSettings);
    });

    // ── Filter Lists ──────────────────────────────
    const filterListContainer = document.getElementById('filterListContainer');

    async function loadFilterLists() {
        const response = await sendMessage('GET_FILTER_LISTS');
        if (!response?.lists) return;

        filterListContainer.innerHTML = '';

        response.lists.forEach((list) => {
            const item = document.createElement('div');
            item.className = 'filter-list-item';
            item.innerHTML = `
        <div class="filter-list-info">
          <h4>${list.name}${list.builtin ? '<span class="badge">Built-in</span>' : ''}</h4>
          <p>${list.url}</p>
        </div>
        <label class="toggle">
          <input type="checkbox" ${list.enabled ? 'checked' : ''} data-list-id="${list.id}">
          <span class="toggle-track"></span>
        </label>
      `;
            filterListContainer.appendChild(item);

            // Toggle handler
            const toggle = item.querySelector('input');
            toggle.addEventListener('change', async () => {
                await sendMessage('UPDATE_FILTER_LIST', {
                    id: list.id,
                    enabled: toggle.checked,
                });
            });
        });
    }

    // ── Whitelist ─────────────────────────────────
    const whitelistInput = document.getElementById('whitelistInput');
    const addWhitelistBtn = document.getElementById('addWhitelistBtn');
    const whitelistContainer = document.getElementById('whitelistContainer');

    async function loadWhitelist() {
        const response = await sendMessage('GET_WHITELIST');
        if (!response?.whitelist) return;

        whitelistContainer.innerHTML = '';

        if (response.whitelist.length === 0) {
            whitelistContainer.innerHTML = '<p class="empty-state">No whitelisted sites</p>';
            return;
        }

        response.whitelist.forEach((domain) => {
            const item = document.createElement('div');
            item.className = 'whitelist-item';
            item.innerHTML = `
        <span>${domain}</span>
        <button class="remove-btn" title="Remove">✕</button>
      `;
            whitelistContainer.appendChild(item);

            item.querySelector('.remove-btn').addEventListener('click', async () => {
                await sendMessage('WHITELIST_REMOVE', { domain });
                loadWhitelist();
            });
        });
    }

    addWhitelistBtn.addEventListener('click', async () => {
        const domain = whitelistInput.value.trim();
        if (!domain) return;

        await sendMessage('WHITELIST_ADD', { domain });
        whitelistInput.value = '';
        loadWhitelist();
    });

    whitelistInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addWhitelistBtn.click();
    });

    // ── Custom Filters ────────────────────────────
    const customFiltersInput = document.getElementById('customFiltersInput');
    const saveCustomBtn = document.getElementById('saveCustomBtn');
    const clearCustomBtn = document.getElementById('clearCustomBtn');

    async function loadCustomFilters() {
        const data = await chrome.storage.local.get('customFilters');
        customFiltersInput.value = data.customFilters || '';
    }

    saveCustomBtn.addEventListener('click', async () => {
        await chrome.storage.local.set({ customFilters: customFiltersInput.value });
        showNotification('Custom filters saved!');
    });

    clearCustomBtn.addEventListener('click', async () => {
        if (confirm('Clear all custom filters?')) {
            customFiltersInput.value = '';
            await chrome.storage.local.set({ customFilters: '' });
            showNotification('Custom filters cleared');
        }
    });

    // ── Statistics ────────────────────────────────
    const optTotalBlocked = document.getElementById('optTotalBlocked');
    const optStartDate = document.getElementById('optStartDate');
    const topDomainsContainer = document.getElementById('topDomainsContainer');
    const resetStatsBtn = document.getElementById('resetStatsBtn');

    async function loadStats() {
        const response = await sendMessage('GET_STATS');
        if (!response) return;

        optTotalBlocked.textContent = (response.total || 0).toLocaleString();
        optStartDate.textContent = response.startDate
            ? new Date(response.startDate).toLocaleDateString()
            : '—';

        topDomainsContainer.innerHTML = '';

        if (response.topDomains && response.topDomains.length > 0) {
            response.topDomains.forEach((item) => {
                const row = document.createElement('div');
                row.className = 'domain-row';
                row.innerHTML = `
          <span class="domain-name">${item.domain}</span>
          <span class="domain-count">${item.count.toLocaleString()}</span>
        `;
                topDomainsContainer.appendChild(row);
            });
        } else {
            topDomainsContainer.innerHTML = '<p class="empty-state">No data yet</p>';
        }
    }

    resetStatsBtn.addEventListener('click', async () => {
        if (confirm('Reset all blocking statistics? This cannot be undone.')) {
            await sendMessage('RESET_STATS');
            loadStats();
            showNotification('Statistics reset');
        }
    });

    // ── Export/Import ─────────────────────────────
    const exportBtn = document.getElementById('exportBtn');
    const importBtn = document.getElementById('importBtn');
    const importFile = document.getElementById('importFile');

    exportBtn.addEventListener('click', async () => {
        const response = await sendMessage('EXPORT_SETTINGS');
        if (!response) return;

        const blob = new Blob([JSON.stringify(response, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'hotstart-ad-blocker-settings.json';
        a.click();
        URL.revokeObjectURL(url);
        showNotification('Settings exported');
    });

    importBtn.addEventListener('click', () => importFile.click());

    importFile.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            const data = JSON.parse(text);
            await sendMessage('IMPORT_SETTINGS', data);
            showNotification('Settings imported! Reloading...');
            setTimeout(() => location.reload(), 1500);
        } catch {
            alert('Invalid settings file.');
        }
    });

    // ── Notification Toast ────────────────────────
    function showNotification(msg) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = msg;
        toast.style.cssText = `
      position: fixed; bottom: 24px; right: 24px; padding: 12px 24px;
      background: linear-gradient(135deg, #FF6B35, #FF8040);
      color: white; border-radius: 10px; font-size: 14px; font-weight: 600;
      box-shadow: 0 8px 24px rgba(255, 107, 53, 0.3);
      animation: slideUp 0.4s ease-out;
      z-index: 9999;
    `;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }

    // ── Version ───────────────────────────────────
    const version = chrome.runtime.getManifest().version;
    document.getElementById('versionText').textContent = `v${version}`;
    document.getElementById('aboutVersion').textContent = `Version ${version}`;

    // ── Initialize ────────────────────────────────
    loadSettings();
    loadFilterLists();
    loadWhitelist();
    loadCustomFilters();
    loadStats();

    // Add slide-up animation
    const style = document.createElement('style');
    style.textContent = `@keyframes slideUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }`;
    document.head.appendChild(style);
})();
