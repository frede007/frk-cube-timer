import { db } from './db.js';

/**
 * @typedef {Object} Manufacturer
 * @property {string} id
 * @property {string} name
 * @property {boolean} archived
 */

/**
 * Atrod ražotāju pēc tā nosaukuma.
 * @param {string} name
 * @param {string} [excludeId]
 * @returns {Promise<Manufacturer | undefined>}
 */
async function findManufacturerByName(name, excludeId) {
  return await db.table('manufacturers')
    .filter(m => m.name.toLowerCase() === name.toLowerCase() && m.id !== excludeId).first();
}

/**
 * Pievieno jaunu ražotāju vai atjauno arhivētu ražotāju.
 * @param {string} name
 * @returns {Promise<Manufacturer>}
 */
export async function createOrRestoreManufacturer(name) {
  const trimmedName = name.trim();

  if (!trimmedName) {
    throw new Error('Manufacturer name cannot be empty');
  }

  return await db.transaction('rw', 'manufacturers', async () => {
    const existing = await findManufacturerByName(trimmedName);

    if (existing) {
      if (!existing.archived) {
        throw new Error('Manufacturer name already exists');
      }

      // Atjauno arhivēto ražotāju.
      await db.table('manufacturers').update(existing.id, { archived: false });

      return { ...existing, archived: false };
    }

    // Izveido jaunu ražotāju.
    /** @type {Manufacturer} */
    const manufacturer = {
      id: crypto.randomUUID(),
      name: trimmedName,
      archived: false
    };

    await db.table('manufacturers').add(manufacturer);

    return manufacturer;
  });
}

/**
 * Iegūst ražotājus alfabētiskā secībā.
 * @param {boolean} [includeArchived=false] - Vai iekļaut arhivētos ražotājus
 * @returns {Promise<Manufacturer[]>}
 */
export async function listManufacturers(includeArchived = false) {
  const manufacturers = await db.table('manufacturers').toArray();

  return manufacturers.filter(manufacturer => includeArchived || !manufacturer.archived)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

/**
 * Atjaunina ražotāja nosaukumu.
 * @param {string} manufacturerId
 * @param {string} newName
 * @returns {Promise<void>}
 */
export async function updateManufacturer(manufacturerId, newName) {
  const name = newName.trim();

  if (name === '') {
    throw new Error('Manufacturer name cannot be empty');
  }

  await db.transaction('rw', 'manufacturers', async () => {
    if (await findManufacturerByName(name, manufacturerId)) {
      throw new Error('Manufacturer name already exists');
    }

    const updated = await db.table('manufacturers').update(manufacturerId, { name });

    if (updated === 0) {
      throw new Error('Manufacturer not found');
    }
  });
}

/**
 * Arhivē ražotāju un visus tā kubus, kā arī noņem šo kubu no sesijām, kas izmanto to.
 * @param {string} manufacturerId
 * @returns {Promise<void>}
 */
export async function archiveManufacturer(manufacturerId) {
  await db.transaction('rw', 'manufacturers', 'cubes', 'sessions', async () => {
    const manufacturer = await db.table('manufacturers').get(manufacturerId);

    if (!manufacturer) {
      throw new Error('Manufacturer not found.');
    }

    // Iegūst visu ražotāja kubu identifikatorus.
    const cubeIds = await db.table('cubes').where('manufacturerId').equals(manufacturerId).primaryKeys();

    // Noņem ražotāja kubu atlasi visās sesijās.
    if (cubeIds.length > 0) {
      await db.table('sessions').where('cubeId').anyOf(cubeIds).modify({ cubeId: null });
    }

    // Arhivē visus ražotāja kubus.
    await db.table('cubes').where('manufacturerId').equals(manufacturerId).modify({ archived: true });

    // Arhivē ražotāju.
    await db.table('manufacturers').update(manufacturerId, { archived: true });
  });
}

/**
 * Iegūst ražotāju pēc tā identifikatora.
 * @param {string} manufacturerId
 * @returns {Promise<Manufacturer | undefined>}
 */
export async function getManufacturer(manufacturerId) {
  return await db.table('manufacturers').get(manufacturerId);
}