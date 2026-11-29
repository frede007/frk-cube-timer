/**
 * Lietotnes iestatījumi.
 * @typedef {Object} Settings
 * @property {boolean} holdEnabled
 * @property {number} holdMs
 * @property {boolean} manualTimerEntry
 * @property {boolean} inspectionEnabled
 * @property {boolean} hideTime
 * @property {string[]} enabledStats
 */

/** @type {Settings} */
export const DEFAULT_SETTINGS = {
  holdEnabled: true,
  holdMs: 550,
  manualTimerEntry: false,
  inspectionEnabled: false,
  hideTime: false,
  enabledStats: [
    'single',
    'mo3',
    'ao5',
    'ao12',
    'ao50',
    'ao100',
    'ao500',
    'ao1000'
  ]
};