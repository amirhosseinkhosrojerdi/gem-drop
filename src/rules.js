// Game rules only: plain data in, plain data out, no DOM. That keeps them easy
// to test (tests/rules.test.js) and lets main.js deal with the page alone.
//
// The grid is an array of rows; each cell holds a colour name, or EMPTY for a
// moment while a turn is being played.

export const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
export const TURNS = 5;
export const BONUS_POINTS = 4; // clear this many gems at once and the turn is free
export const EMPTY = 'empty';

const NEIGHBOURS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** A random colour. `random` is injectable so tests can be deterministic. */
export function randomColor(random = Math.random) {
  return COLORS[Math.floor(random() * COLORS.length)];
}

export function createGrid(rows, columns, random = Math.random) {
  return Array.from({ length: rows }, () => Array.from({ length: columns }, () => randomColor(random)));
}

export const countRows = (grid) => grid.length;
export const countColumns = (grid) => grid[0].length;

export function isInsideGrid(grid, row, column) {
  return row >= 0 && row < countRows(grid) && column >= 0 && column < countColumns(grid);
}

/** The chosen gem and its direct neighbours of the same colour, as [row, column] pairs. */
export function findCellsToClear(grid, row, column) {
  const color = grid[row][column];
  const cells = [[row, column]];
  for (const [dRow, dColumn] of NEIGHBOURS) {
    const r = row + dRow;
    const c = column + dColumn;
    if (isInsideGrid(grid, r, c) && grid[r][c] === color) cells.push([r, c]);
  }
  return cells;
}

/** Empties the cells and returns how many points they are worth. */
export function clearCells(grid, cells) {
  for (const [row, column] of cells) grid[row][column] = EMPTY;
  return cells.length;
}

/**
 * Gems fall into the empty cells below them, and new random gems fill the top
 * of each column. Done with one pass per column: a write pointer starts at the
 * bottom and every non-empty gem is copied down to it.
 */
export function dropColors(grid, random = Math.random) {
  for (let column = 0; column < countColumns(grid); column++) {
    let target = countRows(grid) - 1;
    for (let row = countRows(grid) - 1; row >= 0; row--) {
      if (grid[row][column] !== EMPTY) {
        grid[target][column] = grid[row][column];
        target--;
      }
    }
    for (let row = target; row >= 0; row--) grid[row][column] = randomColor(random);
  }
}

/** Cells that moved or are new: in each column with a cleared cell, from the top down to the lowest one. */
export function findFallenCells(cells) {
  const lowest = new Map();
  for (const [row, column] of cells) lowest.set(column, Math.max(row, lowest.get(column) ?? -1));
  const fallen = [];
  for (const [column, bottom] of lowest) {
    for (let row = 0; row <= bottom; row++) fallen.push([row, column]);
  }
  return fallen;
}

export const earnsBonusTurn = (points) => points >= BONUS_POINTS;

export function createGame(rows, columns, random = Math.random) {
  return { grid: createGrid(rows, columns, random), score: 0, turnsLeft: TURNS };
}

export const isGameOver = (game) => game.turnsLeft <= 0;

/**
 * Plays one turn on `game` (changed in place) and reports what happened, so
 * the page can animate it: which cells were cleared and which ones fell.
 */
export function playTurn(game, row, column, random = Math.random) {
  if (isGameOver(game)) throw new Error('The game is over');
  if (!isInsideGrid(game.grid, row, column)) throw new RangeError(`No cell at ${row},${column}`);

  const cleared = findCellsToClear(game.grid, row, column);
  const points = clearCells(game.grid, cleared);
  dropColors(game.grid, random);

  game.score += points;
  const bonus = earnsBonusTurn(points);
  if (!bonus) game.turnsLeft--;

  return { cleared, fallen: findFallenCells(cleared), points, bonus, over: isGameOver(game) };
}
