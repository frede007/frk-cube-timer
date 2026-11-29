import { db } from './db.js';
import { isValidEventType, getEventScramble } from '../core/events.js';

/** @typedef {import('../core/events.js').EventType} EventType */

/**
 * @typedef {Object} Session
 * @property {string} id
 * @property {string} name
 * @property {number} listIndex
 * @property {number} nextSolveNumber
 * @property {EventType} eventType
 * @property {string | null} cubeId
 * @property {number} createdAt
 */

/**
 * @typedef {Partial<Pick<Session, 'name' | 'eventType' | 'cubeId'>>} SessionChanges
 */

/**
 * Izveido jaunu sesiju.
 * @param {string} name
 * @returns {Promise<Session>}
 */
export async function createSession(name = 'Default') {
  return await db.transaction('rw', 'sessions', async () => {
    const sessions = await listSessions();

    const nextIndex = sessions.length === 0 ? 1 : Math.max(...sessions.map(s => s.listIndex)) + 1;

    const trimmedName = name.trim();

    if (trimmedName === '') {
      throw new Error('Session name cannot be empty.');
    }

    /** @type {Session} */
    const session = {
      id: crypto.randomUUID(),
      name: trimmedName,
      listIndex: nextIndex,
      nextSolveNumber: 1,
      eventType: '333',
      cubeId: null,
      createdAt: Date.now()
    };

    await db.table('sessions').add(session);

    return session;
  });
}

/**
 * Iegūst visas sesijas.
 * @returns {Promise<Session[]>}
 */
export async function listSessions() {
  const sessions = await db.table('sessions').toArray();

  return sessions.sort((a, b) => a.listIndex - b.listIndex);
}

/**
 * Atjaunina sesijas datus.
 * @param {string} sessionId
 * @param {SessionChanges} changes
 * @returns {Promise<void>}
 */
export async function updateSession(sessionId, changes) {
  return await db.transaction('rw', 'sessions', 'cubes', async () => {
    const session = await db.table('sessions').get(sessionId);

    if (!session) {
      throw new Error('Session not found.');
    }

    /** @type {SessionChanges} */
    const updates = {};

    // Sesijas nosaukuma validācija
    if (changes.name !== undefined) {
      const trimmedName = changes.name.trim();

      if (trimmedName === '') {
        throw new Error('Session name cannot be empty.');
      }

      updates.name = trimmedName;
    }

    // Disciplīnas validācija
    if (changes.eventType !== undefined) {
      if (!isValidEventType(changes.eventType)) {
        throw new Error('Invalid event type.');
      }

      updates.eventType = changes.eventType;
    }

    if (changes.cubeId !== undefined) {
      updates.cubeId = changes.cubeId;
    }

    if (Object.keys(updates).length === 0) return;

    // Apvieno esošos sesijas datus ar izmaiņām.
    const updatedSession = {
      ...session,
      ...updates
    };

    // Kuba validācija, ja tiek mainīts kubs vai disciplīna.
    if (changes.cubeId !== undefined || changes.eventType !== undefined) {
      if (updatedSession.cube != null) {
        const cube = await db.table('cubes').get(updatedSession.cube);

        if (!cube) {
          throw new Error('Cube not found.');
        }

        if (cube.archived) {
          throw new Error('Cannot assign an archived cube to a session.');
        }

        if (cube.cubeType !== getEventScramble(updatedSession.eventType)) {
          throw new Error('Cube is not compatible with the session event.');
        }
      }
    }

    await db.table('sessions').update(sessionId, updates);
  });
}


/**
 * Dzēš sesiju un tās licienus. Neļauj dzēst pēdējo sesiju.
 * @param {string} sessionId 
 */
export async function deleteSession(sessionId) {
  await db.transaction('rw', 'sessions', 'solves', async () => {
    const session = await db.table('sessions').get(sessionId);

    if (!session) {
      throw new Error('Session not found');
    }

    if ((await listSessions()).length <= 1) {
      throw new Error('Cannot delete the last session');
    }

    await db.table('solves').where('sessionId').equals(sessionId).delete();

    await db.table('sessions').delete(sessionId);
  });
}

/**
 * Dzēš visus norādītās sesijas licienus.
 * @param {string} sessionId
 * @returns {Promise<void>}
 */
export async function clearSessionSolves(sessionId) {
  await db.transaction('rw', 'sessions', 'solves', async () => {
    const session = await db.table('sessions').get(sessionId);

    if (!session) {
      throw new Error('Session not found');
    }
    
    await db.table('solves').where('sessionId').equals(sessionId).delete();

    // Atiestata sesijas licienu numerāciju.
    await db.table('sessions').update(sessionId, { nextSolveNumber: 1 });
  });
}



// TODO: add reorder session function, working on listIndex property