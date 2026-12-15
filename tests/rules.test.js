import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BONUS_POINTS, EMPTY, TURNS, clearCells, createGame, createGrid, dropColors,
  findCellsToClear, findFallenCells, isGameOver, playTurn,
} from '../src/rules.js';

// Grids are written as strings, one letter per gem, to keep the tests readable.
const LETTERS = { r: 'red', o: 'orange', y: 'yellow', g: 'green', b: 'blue', p: 'purple', '.': EMPTY };
const grid = (...rows) => rows.map((row) => [...row].map((letter) => LETTERS[letter]));
const always = (value) => () => value; // a "random" source that always returns the same number

describe('createGrid', () => {
  it('has the requested size and only known colours', () => {
    const g = createGrid(3, 5);
    assert.equal(g.length, 3);
    assert.ok(g.every((row) => row.length === 5));
    assert.ok(g.flat().every((c) => Object.values(LETTERS).includes(c) && c !== EMPTY));
  });

  it('uses the random source it is given', () => {
    assert.deepEqual(createGrid(2, 2, always(0)), grid('rr', 'rr'));
  });
});

describe('findCellsToClear', () => {
  it('takes the gem and its same-coloured neighbours, but not diagonals', () => {
    const g = grid(
      'rbr',
      'bbb',
      'rbr',
    );
    assert.deepEqual(findCellsToClear(g, 1, 1), [[1, 1], [0, 1], [2, 1], [1, 0], [1, 2]]);
  });

  it('stays inside the grid at the corners', () => {
    const g = grid('rr', 'rb');
    assert.deepEqual(findCellsToClear(g, 0, 0), [[0, 0], [1, 0], [0, 1]]);
  });

  it('returns only the gem itself when no neighbour matches', () => {
    assert.deepEqual(findCellsToClear(grid('rb', 'gy'), 1, 1), [[1, 1]]);
  });
});

describe('dropColors', () => {
  it('lets gems fall into empty cells and fills the top with new ones', () => {
    const g = grid(
      'rg',
      'b.',
      '.y',
    );
    dropColors(g, always(0.99)); // new gems are purple
    assert.deepEqual(g, grid(
      'pp',
      'rg',
      'by',
    ));
  });

  it('keeps the order of the gems in a column', () => {
    const g = grid('r', 'g', '.', 'b', '.');
    dropColors(g, always(0));
    assert.deepEqual(g.map((row) => row[0]), ['red', 'red', 'red', 'green', 'blue']);
  });
});

describe('findFallenCells', () => {
  it('covers every cell from the top down to the lowest cleared one, per column', () => {
    const fallen = findFallenCells([[2, 0], [1, 0], [1, 3]]);
    assert.deepEqual(fallen, [[0, 0], [1, 0], [2, 0], [0, 3], [1, 3]]);
  });
});

describe('playTurn', () => {
  it('scores one point per gem and uses a turn', () => {
    const game = { grid: grid('rb', 'gy'), score: 0, turnsLeft: TURNS };
    const turn = playTurn(game, 0, 0, always(0));
    assert.equal(turn.points, 1);
    assert.equal(game.score, 1);
    assert.equal(game.turnsLeft, TURNS - 1);
    assert.equal(turn.bonus, false);
  });

  it(`gives a free turn for ${BONUS_POINTS} or more gems`, () => {
    const game = { grid: grid('brb', 'rrr', 'bbb'), score: 0, turnsLeft: TURNS };
    const turn = playTurn(game, 1, 1, always(0));
    assert.equal(turn.points, 4);
    assert.equal(turn.bonus, true);
    assert.equal(game.turnsLeft, TURNS);
  });

  it('ends the game after the last turn and refuses further turns', () => {
    const game = createGame(4, 4, always(0.5));
    game.turnsLeft = 1;
    game.grid = grid('rbrb', 'brbr', 'rbrb', 'brbr'); // no neighbour matches: never a bonus
    assert.equal(playTurn(game, 0, 0).over, true);
    assert.ok(isGameOver(game));
    assert.throws(() => playTurn(game, 0, 0), /over/);
  });

  it('rejects a cell outside the board', () => {
    assert.throws(() => playTurn(createGame(3, 3), 3, 0), RangeError);
  });

  it('never leaves an empty cell behind', () => {
    const game = createGame(10, 10);
    for (let i = 0; i < 50 && !isGameOver(game); i++) playTurn(game, i % 10, (i * 3) % 10);
    assert.ok(!game.grid.flat().includes(EMPTY));
  });
});

describe('clearCells', () => {
  it('empties the cells and returns their number', () => {
    const g = grid('rr');
    assert.equal(clearCells(g, [[0, 0], [0, 1]]), 2);
    assert.deepEqual(g, grid('..'));
  });
});
