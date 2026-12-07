import Dexie from 'dexie';

export const db = new Dexie('frk-cube-timer');

db.version(1).stores({
    sessions: 'id, cubeId',
    solves: '[sessionId+number], sessionId, cubeId',
    manufacturers: 'id',
    cubes: 'id, manufacturerId'
});