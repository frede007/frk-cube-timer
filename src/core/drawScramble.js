/**
 * Kuba uzlīmes krāsa.
 * @typedef {'W' | 'O' | 'G' | 'R' | 'B' | 'Y'} StickerColor
 */

/**
 * Kuba stāvoklis: 6 skaldnes, katrā 3×3 uzlīmes.
 * Skaldņu secība: U, L, F, R, B, D.
 * @typedef {StickerColor[][][]} Cube
 */

/**
 * Viena kuba skaldne ar 3×3 uzlīmēm.
 * @typedef {StickerColor[][]} CubeFace
 */

/**
 * Kuba grieziena skaldne.
 * @typedef {'F' | 'U' | 'R' | 'L' | 'D' | 'B'} CubeFaceMove
 */

/**
 * Atgriež kuba objektu saliktā stāvoklī.
 * @returns {Cube}
 */
function createSolvedCube() {
  return [
    [['W', 'W', 'W'], 
    ['W', 'W', 'W'], 
    ['W', 'W', 'W']], // Up
    [['O', 'O', 'O'], 
    ['O', 'O', 'O'], 
    ['O', 'O', 'O']], // Left
    [['G', 'G', 'G'], 
    ['G', 'G', 'G'], 
    ['G', 'G', 'G']], // Front
    [['R', 'R', 'R'], 
    ['R', 'R', 'R'], 
    ['R', 'R', 'R']], // Right
    [['B', 'B', 'B'], 
    ['B', 'B', 'B'], 
    ['B', 'B', 'B']], // Back
    [['Y', 'Y', 'Y'], 
    ['Y', 'Y', 'Y'], 
    ['Y', 'Y', 'Y']], // Down
  ]
}

// Up = cube[0], Left = cube[1], Front = cube[2], Right = cube[3], Back = cube[4], Down = cube[5]
// Center for each side is cube[x][1][1], always stays in place
// For [x][y][z], if y+z is even => corner, if y+x is odd => edge, except center [1][1], of course
/*
  [[[x][0][0], [x][0][1], [x][0][2]], 

   [[x][1][0], [x][1][1], [x][1][2]], 

   [[x][2][0], [x][2][1], [x][2][2]]]

*/

// After an F move
// Front face
/*
  [[[2][2][0], [2][1][0], [2][0][0]], 

   [[2][2][1], [2][1][1], [2][0][1]], 

   [[2][2][2], [2][1][2], [2][0][2]]]

*/
// Up face
/*
  [[[0][0][0], [0][0][1], [0][0][2]], 

   [[0][1][0], [0][1][1], [0][1][2]], 

   [[1][2][2], [1][1][2], [1][0][2]]]

*/
// Left face
/*
  [[[1][0][0], [1][0][1], [5][0][0]], 

   [[1][1][0], [1][1][1], [5][0][1]], 

   [[1][2][0], [1][2][1], [5][0][2]]]

*/
// Right face
/*
  [[[0][2][0], [3][0][1], [3][0][2]], 

   [[0][2][1], [3][1][1], [3][1][2]], 

   [[0][2][2], [3][2][1], [3][2][2]]]

*/
// Down face
/*
  [[[3][0][0], [3][1][0], [3][2][0]], 

   [[5][1][0], [5][1][1], [5][1][2]], 

   [[5][2][0], [5][2][1], [5][2][2]]]

*/

/**
 * Pagriež kuba skaldnes 3x3 uzlīmes par 90 grādiem pulksteņrādītāja virzienā.
 * @param {CubeFace} face
 * @returns {CubeFace}
 */
function moveFaceClockwise(face) {
  return [
    [face[2][0], face[1][0], face[0][0]], 

    [face[2][1], face[1][1], face[0][1]], 

    [face[2][2], face[1][2], face[0][2]]
  ]
}

/**
 * Atgriež norādītās skaldnes rindas uzlīmju koordinātas.
 * @param {number} face - Skaldnes indekss
 * @param {number} r - Rindas indekss
 * @param {boolean} [reverse] - Vai apgriezt koordinātu secību
 * @returns {[number, number, number][]}
 */
function row(face, r, reverse = false) {
  if (reverse) {
    return [[face, r, 2], [face, r, 1], [face, r, 0]];
  }

  return [[face, r, 0], [face, r, 1], [face, r, 2]];
}

/**
 * Atgriež norādītās skaldnes kolonnas uzlīmju koordinātas.
 * @param {number} face - Skaldnes indekss
 * @param {number} c - Kolonnas indekss
 * @param {boolean} [reverse] - Vai apgriezt koordinātu secību
 * @returns {[number, number, number][]}
 */
function column(face, c, reverse = false) {
  if (reverse) {
    return [[face, 2, c], [face, 1, c], [face, 0, c]];
  }

  return [[face, 0, c], [face, 1, c], [face, 2, c]];
}

const ADJACENT_STRIPS = {
  F: [
    row(0, 2),
    column(3, 0),
    row(5, 0, true),
    column(1, 2, true)
  ],

  U: [
    row(4, 0),
    row(3, 0),
    row(2, 0),
    row(1, 0)
  ],

  R: [
    column(0, 2),
    column(4, 0, true),
    column(5, 2),
    column(2, 2)
  ],

  L: [
    column(0, 0),
    column(2, 0),
    column(5, 0),
    column(4, 2, true)
  ],

  D: [
    row(2, 2),
    row(3, 2),
    row(4, 2),
    row(1, 2)
  ],

  B: [
    row(0, 0),
    column(1, 0, true),
    row(5, 2, true),
    column(3, 2)
  ],
};

/**
 * Pagriež kuba skaldnes ārējās uzlīmes par 90 grādiem pulksteņrādītāja virzienā.
 * @param {Cube} cube 
 * @param {CubeFaceMove} face 
 */
function moveAdjacentPieces(cube, face) {
  // Iegūst četras uzlīmju rindiņas, kuras kustēsies pa riņķi, 
  // apkārt kuba skaldnei, kas tiek pagriezta.
  const strips = ADJACENT_STRIPS[face];

  /**
   * @type {StickerColor[][]}
   */
  const buffers = [];


  // Saglabā uzlīmju vērtības, kas atrodas katrā rindiņā, no kuba
  for (const strip of strips) {
    /** @type {StickerColor[]} */
    const values = [];

    for (const coordinate of strip) {
      const faceIndex = coordinate[0];
      const row = coordinate[1];
      const col = coordinate[2];

      values.push(cube[faceIndex][row][col]);
    }

    buffers.push(values);
  }

  // Nomaina katras nākamās rindiņas uzlīmju vērtības ar iepriekšējās rindiņas, 0->1->2->3->0
  for (let i = 0; i < strips.length; i++) {
    const nextStrip = strips[(i + 1) % strips.length];

    nextStrip.forEach(([faceIndex, row, col], j) => {
      cube[faceIndex][row][col] = buffers[i][j];
    });
  }
}

// first move function I wrote, works only for the F move
/*
function moveAdjacentPiecesOld() {
  // F[2] = U[0], R[3], D[5], L[1]
  // U[0] = B[4], R[3], F[2], L[1]
  // L[1] = U[0], F[2], D[5], B[4]
  // R[3] = U[0], B[4], D[5], F[2]
  // B[4] = U[0], L[1], D[5], R[3]
  // D[5] = F[2], R[3], B[4], L[1]


  // U[0] = L[1], F[2], R[3], B[4]
  // L[1] = U[0], F[2], B[4], D[5]
  // F[2] = U[0], L[1], R[3], D[5]
  // R[3] = U[0], F[2], B[4], D[5]
  // B[4] = U[0], L[1], R[3], D[5]
  // D[5] = L[1], F[2], R[3], B[4]


  // buf1 = U, U = L, buf2 = R, R = buf1, L = D, D = buf2
  let buf1 = [cube[0][2][0], cube[0][2][1], cube[0][2][2]]
  // U = L
  for (let i = 0; i < 3; i++) {
    cube[0][2][i] = cube[1][2-i][2];
  }
  let buf2 = [cube[3][0][0], cube[3][1][0], cube[3][2][0]]
  // R = buf1
  for (let i = 0; i < 3; i++) {
    cube[3][i][0] = buf1[i];
  }
  // L = D
  for (let i = 0; i < 3; i++) {
    cube[1][i][2] = cube[5][0][i];
  }
  // D = buf2
  for (let i = 0; i < 3; i++) {
    cube[5][0][i] = buf2[2-i];
  }
}

*/
/**
 * Izvada kuba izklājumu konsolē
 * @param {Cube} cube 
 */
function printCubeFoldout(cube) {
  /**
   * Pārveido skaldnes rindas par teksta virknēm.
   * @param {CubeFace} face
   * @returns {string[]}
   */
  function faceRows(face) {
    const result = [];

    for (const row of face) {
      result.push(row.join(" "));
    }

    return result;
  }

  const [up, left, front, right, back, down] =
    cube.map(faceRows);

  const indent = " ".repeat(7);

  const lines = [
    ...up.map(row => indent + row),
    ...left.map((row, i) =>
      `${row}  ${front[i]}  ${right[i]}  ${back[i]}`
      ),
    ...down.map(row => indent + row)
  ];

  console.log(lines.join("\n"));
}

const faces = {
  U: 0,
  L: 1,
  F: 2,
  R: 3,
  B: 4,
  D: 5
}

/**
 * Veic kuba griezienu.
 * @param {Cube} cube
 * @param {string} move
 */
function move(cube, move) {
  const firstChar = move[0];

  // Pārbauda, vai firstChar ir viens no legālajiem skaldnes griezieniem
  if (!(firstChar in ADJACENT_STRIPS)) {
    throw new Error(`Invalid cube move: ${move}`);
  }

  // Dod informācjiu type checker, ka firstChar ir CubeFaceMove tips
  const face = /** @type {CubeFaceMove} */ (firstChar);
 
  const modifier = move.slice(1);

  let turns = 1;

  if (modifier === '2') {
    turns = 2;
  } else if (modifier === "'") {
    turns = 3;
  }

  for (let i = 0; i < turns; i++) {
    cube[faces[face]] = moveFaceClockwise(cube[faces[face]]);
    moveAdjacentPieces(cube, face);
  }
}


/**
 * Pielieto sajaukumu uz kuba.
 * @param {Cube} cube
 * @param {string} scramble
 */
function applyScramble(cube, scramble) {
  const moves = scramble.trim().split(/\s+/); // /  \s+ viens vai vairāki whitespace char  /

  for (const currentMove of moves) {
    move(cube, currentMove);
  }
}

/**
 * Izveido kuba stāvokli pēc sajaukuma.
 * @param {string} scramble
 */
export function cubeFromScramble(scramble) {
  const cube = createSolvedCube();

  applyScramble(cube, scramble);

  return cube;
}
