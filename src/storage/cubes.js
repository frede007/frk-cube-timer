import { db } from './db.js';
import { isValidCubeType } from '../core/events.js';
import { isValidDate } from '../core/dateValidation.js';
import { listManufacturers } from './manufacturers.js';

/** @typedef {import('../core/scramble.js').ScrambleType} ScrambleType */

/**
 * @typedef {Object} Cube
 * @property {string} id
 * @property {string} manufacturerId
 * @property {string} name
 * @property {ScrambleType} cubeType
 * @property {string | null} releaseDate
 * @property {boolean} archived
 */

/**
 * Pievieno jaunu kubu datubāzei.
 * @param {Omit<Cube, 'id' | 'archived'>} cubeProps
 * @returns {Promise<Cube>}
 */
export async function createCube(cubeProps) {
  return await db.transaction('rw', 'manufacturers', 'cubes', async () => {
    // Ražotāja validācija
    const manufacturer = await db.table('manufacturers').get(cubeProps.manufacturerId);

    if (!manufacturer) {
      throw new Error('Manufacturer does not exist.');
    }

    if (manufacturer.archived) {
      throw new Error('Cannot add a cube to an archived manufacturer.');
    }

    // Kuba nosaukuma validācija
    const name = cubeProps.name.trim();

    if (name === '') {
      throw new Error('Cube name cannot be empty.');
    }

    // Kuba veida validācija
    if (!isValidCubeType(cubeProps.cubeType)) {
      throw new Error('Invalid cube type.');
    }

    // Izlaišanas datuma validācija
    if (cubeProps.releaseDate !== null && !isValidDate(cubeProps.releaseDate)) {
      throw new Error('Invalid release date.');
    }

    // Pārbauda, vai šāds aktīvs kubs jau pastāv.
    const existing = await db.table('cubes')
      .where('manufacturerId')
      .equals(cubeProps.manufacturerId)
      .filter(cube =>
        !cube.archived && cube.name.toLowerCase() === name.toLowerCase() &&
        cube.cubeType === cubeProps.cubeType).first();

    if (existing) {
      throw new Error('Cube already exists.');
    }

    /** @type {Cube} */
    const cube = {
      id: crypto.randomUUID(),
      manufacturerId: cubeProps.manufacturerId,
      name,
      cubeType: cubeProps.cubeType,
      releaseDate: cubeProps.releaseDate,
      archived: false
    };

    await db.table('cubes').add(cube);

    return cube;
  });
}

/** @typedef {Cube & { fullName: string }} NamedCube */

/**
 * Iegūst kubus ar to ražotāju nosaukumiem alfabētiskā secībā.
 * @param {boolean} [includeArchived=false] // Iespējams iekļaut arhivētos kubus sarakstā.
 * @returns {Promise<NamedCube[]>}
 */
export async function listCubes(includeArchived = false) {
  const cubes = await db.table('cubes').toArray();
  // Ielādē visus ražotājus, ieskaitot arhivētos, lai vecajiem kubiem būtu nosaukums
  const manufacturers = await listManufacturers(true);

  return cubes
    // Izfiltrē arhivētos kubus, ja nav prasīts tos iekļaut
    .filter(cube => includeArchived || !cube.archived)
    .map(cube => {
      // Atrod kuba ražotāju pēc ID
      const manufacturer = manufacturers.find(
        m => m.id === cube.manufacturerId
      );

      return {
        ...cube,
        // Pilnais nosaukums: ražotājs + kuba nosaukums ("Unknown", ja ražotājs nav atrasts)
        fullName: `${manufacturer?.name ?? 'Unknown'} ${cube.name}`
      };
    })
    // Kārto alfabēta secībā pēc pilnā nosaukuma, neņemot vērā lielos vai mazos burtus un mīkstinājuma zīmes
    .sort((a, b) =>
      a.fullName.localeCompare(b.fullName, undefined, { sensitivity: 'base' })
    );
}

/**
 * @typedef {Partial<Pick<Cube, 'manufacturerId' | 'name' | 'releaseDate'>>} CubeChanges
 */

/**
 * Atjaunina kuba informāciju.
 * @param {string} cubeId
 * @param {CubeChanges} changes
 * @returns {Promise<void>}
 */
export async function updateCube(cubeId, changes) {
  return await db.transaction('rw', 'manufacturers', 'cubes', async () => {
    const cube = await db.table('cubes').get(cubeId);

    if (!cube) {
      throw new Error('Cube not found.');
    }

    /** @type {CubeChanges} */
    const updates = {};

    // Ražotāja validācija
    if (changes.manufacturerId !== undefined) {
      const manufacturer = await db.table('manufacturers').get(changes.manufacturerId);

      if (!manufacturer) {
        throw new Error('Manufacturer does not exist.');
      }

      if (manufacturer.archived) {
        throw new Error('Cannot assign an archived manufacturer to a cube.');
      }

      updates.manufacturerId = changes.manufacturerId;
    }

    // Kuba nosaukuma validācija
    if (changes.name !== undefined) {
      const trimmedName = changes.name.trim();

      if (trimmedName === '') {
        throw new Error('Cube name cannot be empty.');
      }

      updates.name = trimmedName;
    }

    // Izlaišanas datuma validācija
    if (changes.releaseDate !== undefined) {
      if (changes.releaseDate !== null && !isValidDate(changes.releaseDate)) {
        throw new Error('Invalid release date.');
      }

      updates.releaseDate = changes.releaseDate;
    }

    if (Object.keys(updates).length === 0) return;

    // Apvieno esošos kuba datus ar izmaiņām.
    const updatedCube = {
      ...cube,
      ...updates
    };

    // Pārbauda, vai jau pastāv cits aktīvs kubs ar tādu pašu nosaukumu, ražotāju un veidu.
    if (!updatedCube.archived) {
      const existing = await db.table('cubes')
        .where('manufacturerId')
        .equals(updatedCube.manufacturerId)
        .filter(c =>
          c.id !== cubeId &&
          !c.archived &&
          c.name.toLowerCase() === updatedCube.name.toLowerCase() &&
          c.cubeType === updatedCube.cubeType
        ).first();

      if (existing) {
        throw new Error('Cube already exists.');
      }
    }

    await db.table('cubes').update(cubeId, updates);
  });
}

/**
 * Arhivē kubu un noņem to no sesijām, kas izmanto to.
 * @param {string} cubeId
 * @returns {Promise<void>}
 */
export async function archiveCube(cubeId) {
  await db.transaction('rw', 'cubes', 'sessions', async () => {
    const updated = await db.table('cubes').update(cubeId, { archived: true });

    if (updated === 0) {
      throw new Error('Cube not found.');
    }

    // Noņem arhivētā kuba atlasi visās sesijās.
    await db.table('sessions').where('cubeId').equals(cubeId).modify({ cubeId: null });
  });
}