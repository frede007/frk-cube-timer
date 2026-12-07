/**
 * @typedef {{
 *   length: number,
 *   widths: number[],
 *   weights: number[],
 *   faces?: CubeFace[]
 * }} CubeScrambleConfig
 */

/**
 * @typedef {'222' | '333' | '444' | '555' | '666' | '777' | 'pyra' | 'skewb' | 'minx'} ScrambleType
 */

/** @type {Record<string, CubeScrambleConfig>} */
const CUBE_CONFIGS = {
  '222': { length: 16, widths: [1], weights: [1], faces: ['U', 'R', 'F'] },
  '333': { length: 26, widths: [1], weights: [1] },
  '444': { length: 30, widths: [1, 2], weights: [0.80, 0.20] },
  '555': { length: 60, widths: [1, 2], weights: [0.50, 0.50] },
  '666': { length: 80, widths: [1, 2, 3], weights: [0.40, 0.40, 0.20] },
  '777': { length: 100, widths: [1, 2, 3], weights: [0.36, 0.31, 0.33] }
};

/**
 * Atgriež nejaušu masīva elementu.
 *
 * @template T
 * @param {T[]} array
 * @returns {T}
 */
function randomElement(array) {
  const index = Math.floor(Math.random() * array.length);
  return array[index];
}

/**
 * Atgriež nejaušu masīva elementu, ņemot vērā tā svaru.
 *
 * @template T
 * @param {T[]} items
 * @param {number[]} weights
 */
function weightedRandomElement(items, weights) {
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  // Nejaušs skaitlis intervālā [0, totalWeight)
  const random = Math.random() * totalWeight;

  let cumulativeWeight = 0;

  for (let i = 0; i < items.length; i++) {
    // Summē svarus pēc kārtas
    cumulativeWeight += weights[i];

    // Ja nejaušais skaitlis iekrīt šī elementa daļā, atgriež to
    if (random < cumulativeWeight) {
      return items[i];
    }
  }
}

/**
 * Ģenerē norādītā veida sajaukumu.
 * @param {string} scrambleType
 * @returns {string}
 */
export function generateScramble(scrambleType = '333') {
  const cubeConfig = CUBE_CONFIGS[scrambleType];

  if (cubeConfig) {
    return generateCubeScramble(scrambleType, cubeConfig);
  }

  switch (scrambleType) {
    case 'pyra':
      return generatePyraminxScramble();

    case 'skewb':
      return generateSkewbScramble();

    case 'minx':
      return generateMegaminxScramble();

    default:
      throw new Error(`Unsupported scramble type: ${scrambleType}`);
  }
}

/** @typedef {'U' | 'D' | 'R' | 'L' | 'F' | 'B'} CubeFace */
/**
 * Ģenerē nejaušu NxNxN kuba sajaukumu.
 * @param {string} scrambleType
 * @param {CubeScrambleConfig} config
 * @returns {string}
 */
export function generateCubeScramble(scrambleType, config) {
  /** @type {CubeFace[]} */
  const faces = config.faces ?? ['U', 'D', 'L', 'R', 'F', 'B'];

  /** @type {Record<CubeFace, string>} */
  const axes = {
    U: 'y',
    D: 'y',
    R: 'x',
    L: 'x',
    F: 'z',
    B: 'z'
  };
  const mods = ['', '\'', '2'];
  let scramble = '';
  /** @type {CubeFace | ''} */
  let lastMove = '';
  let length;

  // 4x4 kubam sajaukuma sākumā jābūt 3x3 sajaukumam, un tad īsākam sajaukumam ar platajiem griezieniem.
  if (scrambleType === '444') {
    scramble = generateScramble('333');
    scramble += ' ';
  }


  for (let i = 0; i < config.length; i++) {
    let faceMove;

    do {
      faceMove = randomElement(faces);
    } while (lastMove && axes[faceMove] === axes[lastMove]); // Neļauj ģenerēt secīgus griezienus uz vienas ass

    lastMove = faceMove;
    const width = weightedRandomElement(config.widths, config.weights);
    const mod = randomElement(mods);

    if (width === 1) {
      scramble += faceMove;
    } else if (width === 2) {
      scramble += faceMove + 'w';
    } else {
      scramble += '3' + faceMove + 'w';
    }
    scramble += mod;
    scramble += ' ';
  }

  return scramble.trimEnd();
}

/**
 * Ģenerē griezienu virkni no padotajām griezienu opcijām, padotā garumā, bez secīgiem vienādiem griezieniem.
 * @param {string[]} faces
 * @param {number} count
 * @returns {string}
 */
function generateSimpleTurns(faces, count) {
  let moves = '';
  let lastMove = '';
  const mods = ['', '\''];

  for (let i = 0; i < count; i++) {
    let move;

    do {
      move = randomElement(faces);
    } while (move === lastMove);

    const mod = randomElement(mods);

    moves += move;
    moves += mod;
    moves += ' ';
    lastMove = move;
  }

  return moves.trim();
}

function generateSkewbScramble() {
  const faces = ['R', 'L', 'U', 'B'];
  return generateSimpleTurns(faces, 12);
}

function generatePyraminxScramble() {
  const faces = ['R', 'L', 'U', 'B'];
  const tips = ['r', 'l', 'u', 'b'];

  let moves = generateSimpleTurns(faces, 11);
  const mods = [null, '', '\''];

  // Pievieno pyraminx galu sajaukšanu, null - nepievieno, pārējie divi - pievieno
  // Ir daudz mazāka iespēja, ka neviens no galiem netiek iekļauts - (1/3)^4
  for (const tip of tips) {
    const mod = randomElement(mods);

    if (mod !== null) {
      moves += ' ';
      moves += tip;
      moves += mod;
    }
  }

  return moves.trim();
}

/**
 * Ģenerē Megaminx sajaukumu.
 * @returns {string}
 */
function generateMegaminxScramble() {
  const lines = [];

  for (let row = 0; row < 7; row++) {
    let moves = '';

    for (let i = 0; i < 10; i++) {
      const face = i % 2 === 0 ? 'R' : 'D';
      const mod = randomElement(['++', '--']);

      moves += face;
      moves += mod;
      moves += ' ';

    }

    moves += (randomElement(['U', "U'"]));
    lines.push(moves.trim());
  }

  return lines.join('\n');
}

console.log(generateScramble('444'));

