import { db } from './db.js';

/** @typedef {import('../core/events.js').EventType} EventType} */

/**
 * @typedef {Object} Session
 * @property {string} id
 * @property {string} name
 * @property {number} listIndex
 * @property {number} nextSolveNumber
 * @property {EventType} eventType
 * @property {string | null} cube
 * @property {number} createdAt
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

    /** @type {Session} */
    const session = {
      id: crypto.randomUUID(),
      name: name,
      listIndex: nextIndex,
      nextSolveNumber: 1,
      eventType: '333',
      cube: null,
      createdAt: Date.now()
    };

    await db.table('sessions').add(session);

    return session;
  });
}

/**
 * Iegūst visas sesijas.
 */
export async function listSessions() {
  const sessions = await db.table('sessions').toArray();

  return sessions.sort((a, b) => a.listIndex - b.listIndex);
}

/**
 * Atjaunina sesijas datus.
 * @param {string} sessionId 
 * @param {*} changes // TODO: add precise types for changes object
 * @returns {Promise<void>}
 */
export async function updateSession(sessionId, changes) {
  const updates = {};

  if (changes.name !== undefined) {
    const trimmedName = changes.name.trim();

    if (trimmedName === '') {
      throw new Error('Session name cannot be empty');
    }

    updates.name = trimmedName;
  }

  if (changes.eventType !== undefined) {
    // TODO: validate eventType

    updates.eventType = changes.eventType;
  }
  
  if (changes.cube !== undefined) {
    // TODO: validate cube

    updates.cube = changes.cube;
  }

  if (Object.keys(updates).length === 0) return;

  // Beigās atgriež cik ieraksti tika atjaunināti.
  const updated = await db.table('sessions').update(sessionId, updates);

  if (updated === 0) {
    throw new Error('Session not found');
  }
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
  });
}



// TODO: add reorder session function, working on listIndex property