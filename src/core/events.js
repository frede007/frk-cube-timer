/**
 * @typedef {'222' | '333' | '333oh' | '333bld' | '444' | '555' | '666' | '777' | 'pyra' | 'skewb' | 'minx'} EventType
 */

/**
 * @typedef {import('../core/scramble.js').ScrambleType} ScrambleType
 */

/**
 * @typedef {{
 *   name: string,
 *   scrambleType: ScrambleType
 * }} EventDefinition
 */

/** @type {Record<EventType, EventDefinition>} */
export const EVENTS = {
  '222': { name: '2×2×2 Cube', scrambleType: '222' },
  '333': { name: '3×3×3 Cube', scrambleType: '333' },
  '333oh': { name: '3×3×3 One-Handed', scrambleType: '333' },
  '333bld': { name: '3×3×3 Blindfolded', scrambleType: '333' },
  '444': { name: '4×4×4 Cube', scrambleType: '444' },
  '555': { name: '5×5×5 Cube', scrambleType: '555' },
  '666': { name: '6×6×6 Cube', scrambleType: '666' },
  '777': { name: '7×7×7 Cube', scrambleType: '777' },
  'pyra': { name: 'Pyraminx', scrambleType: 'pyra' },
  'skewb': { name: 'Skewb', scrambleType: 'skewb' },
  'minx': { name: 'Megaminx', scrambleType: 'minx' }
};

/**
 * 
 * @param {EventType} eventId 
 */
export function getEventName(eventId) {
  return EVENTS[eventId].name;
}

/**
 * 
 * @param {EventType} eventId 
 */
export function getEventScramble(eventId) {
  return EVENTS[eventId].scrambleType;
}

/**
 * Pārbauda, vai kuba veids tiek atbalstīts.
 * @param {string} cubeType
 * @returns {boolean}
 */
export function isValidCubeType(cubeType) {
  return Object.values(EVENTS).some(
    event => event.scrambleType === cubeType
  );
}

/**
 * Pārbauda, vai disciplīna tiek atbalstīta.
 * @param {string} eventType
 * @returns {boolean}
 */
export function isValidEventType(eventType) {
  return Object.hasOwn(EVENTS, eventType);
}