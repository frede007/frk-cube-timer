import { DEFAULT_SETTINGS } from '../core/settings.js'

/** @typedef {import('../core/settings.js').Settings} Settings */

const SETTINGS_KEY = 'timerSettings';

/**
 * Saglabā lietotnes iestatījumus pārlūka localStorage.
 * @param {Settings} settings
 */
export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/**
 * Atgriež noklusējuma iestatījumu kopiju.
 * @returns {Settings}
 */
function getDefaultSettings() {
  return {
    ...DEFAULT_SETTINGS,
    enabledStats: [...DEFAULT_SETTINGS.enabledStats]
  };
}

/**
 * Pārbauda iestatījumu vērtības un aizstāj nederīgās
 * vērtības ar noklusējuma vērtībām.
 * @param {Settings} settings
 * @returns {Settings}
 */
function validateSettings(settings) {
  const defaults = getDefaultSettings();

  return {
    holdEnabled:
      typeof settings.holdEnabled === 'boolean'
        ? settings.holdEnabled
        : defaults.holdEnabled,

    holdMs:
      Number.isInteger(settings.holdMs) &&
      settings.holdMs >= 1 &&
      settings.holdMs <= 1000
        ? settings.holdMs
        : defaults.holdMs,

    manualTimerEntry:
      typeof settings.manualTimerEntry === 'boolean'
        ? settings.manualTimerEntry
        : defaults.manualTimerEntry,

    inspectionEnabled:
      typeof settings.inspectionEnabled === 'boolean'
        ? settings.inspectionEnabled
        : defaults.inspectionEnabled,

    hideTime:
      typeof settings.hideTime === 'boolean'
        ? settings.hideTime
        : defaults.hideTime,

    enabledStats:
      Array.isArray(settings.enabledStats)
        ? settings.enabledStats.filter(id => typeof id === 'string')
        : defaults.enabledStats
  };
}

/**
 * Ielādē lietotnes iestatījumus no pārlūka localStorage.
 * @returns {Settings}
 */
export function loadSettings() {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);

    if (stored === null) {
      return getDefaultSettings();
    }

    const savedSettings = JSON.parse(stored);

    // apvieno noklusējuma iestatījumus ar saglabātajiem iestatījumiem un validē tos
    return validateSettings({
      ...getDefaultSettings(),
      ...savedSettings
    });
  } catch (error) {
    console.error('Failed to load settings:', error);
    return getDefaultSettings();
  }
}