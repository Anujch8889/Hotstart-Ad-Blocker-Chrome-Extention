/**
 * constants.js
 * ─────────────────────────────────────────────────
 * Single Responsibility: Central registry of all
 * application-wide constants, storage keys, and defaults.
 */

// ── Storage Keys ────────────────────────────────
export const STORAGE_KEYS = {
  BLOCKING_ENABLED: 'blockingEnabled',
  WHITELIST: 'whitelist',
  STATS_TOTAL: 'statsTotal',
  STATS_PER_DOMAIN: 'statsPerDomain',
  FILTER_LISTS: 'filterLists',
  CUSTOM_FILTERS: 'customFilters',
  SETTINGS: 'settings',
  LAST_FILTER_UPDATE: 'lastFilterUpdate',
};

// ── Message Types (Popup ↔ Background ↔ Content) ─
export const MSG = {
  // Popup → Background
  GET_STATUS: 'GET_STATUS',
  TOGGLE_BLOCKING: 'TOGGLE_BLOCKING',
  WHITELIST_ADD: 'WHITELIST_ADD',
  WHITELIST_REMOVE: 'WHITELIST_REMOVE',
  GET_WHITELIST: 'GET_WHITELIST',
  GET_STATS: 'GET_STATS',
  RESET_STATS: 'RESET_STATS',

  // Background → Content
  APPLY_COSMETIC_FILTERS: 'APPLY_COSMETIC_FILTERS',
  GET_COSMETIC_FILTERS: 'GET_COSMETIC_FILTERS',

  // Options → Background
  GET_FILTER_LISTS: 'GET_FILTER_LISTS',
  UPDATE_FILTER_LIST: 'UPDATE_FILTER_LIST',
  ADD_CUSTOM_FILTER: 'ADD_CUSTOM_FILTER',
  REMOVE_CUSTOM_FILTER: 'REMOVE_CUSTOM_FILTER',
  EXPORT_SETTINGS: 'EXPORT_SETTINGS',
  IMPORT_SETTINGS: 'IMPORT_SETTINGS',
};

// ── Default Settings ────────────────────────────
export const DEFAULTS = {
  BLOCKING_ENABLED: true,
  WHITELIST: [],
  STATS: {
    total: 0,
    perDomain: {},
    startDate: null,
  },
  FILTER_LISTS: [
    {
      id: 'easylist',
      name: 'EasyList',
      url: 'https://easylist.to/easylist/easylist.txt',
      enabled: true,
      builtin: true,
    },
    {
      id: 'easyprivacy',
      name: 'EasyPrivacy',
      url: 'https://easylist.to/easylist/easyprivacy.txt',
      enabled: true,
      builtin: true,
    },
    {
      id: 'annoyances',
      name: 'Fanboy Annoyances',
      url: 'https://easylist.to/easylist/fanboy-annoyance.txt',
      enabled: false,
      builtin: true,
    },
  ],
  SETTINGS: {
    showBadge: true,
    badgeColor: '#FF6B35',
    blockThirdParty: true,
    blockTrackers: true,
    cosmeticFiltering: true,
  },
};

// ── Filter Update Interval (24 hours in ms) ────
export const FILTER_UPDATE_INTERVAL = 24 * 60 * 60 * 1000;

// ── Badge Colors ────────────────────────────────
export const BADGE_COLORS = {
  ACTIVE: '#FF6B35',
  DISABLED: '#888888',
  WHITELISTED: '#4CAF50',
};

// ── Resource Types for Network Blocking ─────────
export const BLOCKED_RESOURCE_TYPES = [
  'script',
  'image',
  'stylesheet',
  'font',
  'media',
  'xmlhttprequest',
  'sub_frame',
  'object',
  'ping',
  'other',
];
