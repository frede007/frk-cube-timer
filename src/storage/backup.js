import { db } from './db.js';
import { loadSettings, saveSettings } from './settings.js';

const BACKUP_VERSION = 1;

/**
 * Iegūst visus taimera datus rezerves kopijas izveidei.
 */
export async function createBackup() {
  const data = await db.transaction('r', 'manufacturers', 'cubes', 'sessions', 'solves', async () => {
    return {
      manufacturers: await db.table('manufacturers').toArray(),
      cubes: await db.table('cubes').toArray(),
      sessions: await db.table('sessions').toArray(),
      solves: await db.table('solves').toArray()
    };
  });

  return {
    format: 'frk-cube-timer',
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    data,
    settings: loadSettings()
  };
}

/**
 * Eksportē taimera datus JSON failā.
 * @returns {Promise<void>}
 */
export async function exportBackup() {
  const backup = await createBackup();
  const json = JSON.stringify(backup, null, 2);

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');

  link.href = url;
  link.download = `frk-cube-timer-backup-${new Date().toISOString().slice(0, 10)}.json`;

  link.click();

  URL.revokeObjectURL(url);
}

/**
 * Pārbauda rezerves kopijas pamatstruktūru.
 * @param {*} backup
 */
function validateBackupStructure(backup) {
  if (!backup || typeof backup !== 'object') {
    throw new Error('Invalid backup.');
  }

  if (!('format' in backup) || backup.format !== 'frk-cube-timer') {
    throw new Error('Invalid backup format.');
  }

  if (!('version' in backup) || backup.version !== BACKUP_VERSION) {
    throw new Error('Unsupported backup version.');
  }

  if (!('data' in backup) || !backup.data || typeof backup.data !== 'object') {
    throw new Error('Backup data is missing.');
  }

  for (const table of ['manufacturers', 'cubes', 'sessions', 'solves']) {
    if (!(table in backup.data) || !Array.isArray(backup.data[table])) {
      throw new Error(`Invalid backup table: ${table}`);
    }
  }

  if (!('settings' in backup) || !backup.settings || typeof backup.settings !== 'object' || Array.isArray(backup.settings)) {
    throw new Error('Invalid backup settings.');
  }
}

/**
 * Validē rezerves kopijas datus.
 * @param {*} data 
 * @returns 
 */
function validateBackupContents(data) {
  return;
}

/**
 * Atjauno datubāzes datus no validētas rezerves kopijas.
 * @param {*} data
 */
async function restoreDatabase(data) {
  await db.transaction('rw', 'manufacturers', 'cubes', 'sessions', 'solves', async () => {
    // Dzēš esošos datus.
    await db.table('solves').clear();
    await db.table('sessions').clear();
    await db.table('cubes').clear();
    await db.table('manufacturers').clear();

    // Atjauno rezerves kopijas datus.
    await db.table('manufacturers').bulkAdd(data.manufacturers);
    await db.table('cubes').bulkAdd(data.cubes);
    await db.table('sessions').bulkAdd(data.sessions);
    await db.table('solves').bulkAdd(data.solves);
  });
}

/**
 * Importē lietotnes datus no JSON faila.
 * @param {File} file
 * @returns {Promise<void>}
 */
export async function importBackup(file) {
  const json = await file.text();
  const backup = JSON.parse(json);

  validateBackupStructure(backup);

  // TODO: Validēt visus ierakstus, to saistības un iestatījumus.
  // validateBackupContents(backup);

  await restoreDatabase(backup.data);

  saveSettings(backup.settings);
}