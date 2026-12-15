// The page: draws the board, reacts to clicks and animates each turn.
// All the rules come from rules.js.
import { countColumns, countRows, createGame, isGameOver, playTurn } from './rules.js';
import { playSound } from './sound.js';

const CLEAR_DELAY = 450; // ms the marked gems stay visible before they are cleared

const board = document.getElementById('board');
const overlay = document.getElementById('game-over');
const soundButton = document.getElementById('sound');

let size = 8;
let game = null;
let busy = false; // true while a turn is animating, so extra clicks are ignored

// ---------- saved settings ----------

const storage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null; // private mode
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // private mode: nothing is saved, the game still works
    }
  },
};

const bestKey = () => `gem-drop-best-${size}`;
const loadBest = () => Number.parseInt(storage.get(bestKey()), 10) || 0;
let soundOn = storage.get('gem-drop-sound') !== 'off';

function sound(name) {
  if (soundOn) playSound(name);
}

function showSoundSetting() {
  soundButton.textContent = soundOn ? '🔊' : '🔇';
  soundButton.setAttribute('aria-pressed', String(soundOn));
  soundButton.setAttribute('aria-label', soundOn ? 'Sound on' : 'Sound off');
}

// ---------- drawing ----------

const gemAt = (row, column) => board.children[row * countColumns(game.grid) + column];

function setGem(button, color) {
  button.firstChild.src = `img/${color}.svg`;
  button.setAttribute('aria-label', `${color} gem, row ${Number(button.dataset.row) + 1}, column ${Number(button.dataset.column) + 1}`);
}

function drawBoard() {
  board.replaceChildren();
  board.style.setProperty('--columns', countColumns(game.grid));
  board.classList.remove('finished');

  for (let row = 0; row < countRows(game.grid); row++) {
    for (let column = 0; column < countColumns(game.grid); column++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gem';
      button.dataset.row = row;
      button.dataset.column = column;
      const image = document.createElement('img');
      image.alt = '';
      button.append(image);
      setGem(button, game.grid[row][column]);
      board.append(button);
    }
  }
}

function updateBoard() {
  for (let row = 0; row < countRows(game.grid); row++) {
    for (let column = 0; column < countColumns(game.grid); column++) setGem(gemAt(row, column), game.grid[row][column]);
  }
}

const addClass = (cells, name) => cells.forEach(([row, column]) => gemAt(row, column).classList.add(name));
const removeClass = (name) => board.querySelectorAll(`.${name}`).forEach((el) => el.classList.remove(name));

function showStats() {
  document.getElementById('score').textContent = game.score;
  document.getElementById('turns').textContent = game.turnsLeft;
  document.getElementById('best').textContent = loadBest();
}

const setStatus = (text) => (document.getElementById('status').textContent = text);

function showGameOver() {
  const best = loadBest();
  const record = game.score > best;
  if (record) storage.set(bestKey(), String(game.score));

  board.classList.add('finished');
  document.getElementById('game-over-text').textContent = record
    ? `New best: ${game.score} points!`
    : `You scored ${game.score} points. Best on this board: ${best}.`;
  overlay.hidden = false;
  showStats();
  document.getElementById('play-again').focus();
  setTimeout(() => sound('gameover'), 400);
}

// ---------- turns ----------

function newGame(withSound) {
  game = createGame(size, size);
  busy = false;
  overlay.hidden = true;
  drawBoard();
  showStats();
  setStatus('Tap a gem to start.');
  if (withSound) sound('start');
}

function play(row, column) {
  busy = true;
  // the rules run at once; the page shows the result in two steps
  const turn = playTurn(game, row, column);
  addClass(turn.cleared, 'marked');
  sound('select');

  setTimeout(() => {
    removeClass('marked');
    removeClass('falling');
    updateBoard();
    addClass(turn.fallen, 'falling');
    showStats();
    setStatus(turn.bonus ? `${turn.points} gems: bonus turn!` : `${turn.points} ${turn.points === 1 ? 'gem' : 'gems'} cleared.`);
    sound(turn.bonus ? 'bonus' : 'clear');
    busy = false;
    if (turn.over) showGameOver();
  }, CLEAR_DELAY);
}

// ---------- events ----------

// one listener for the whole board; the clicked gem is found from event.target
board.addEventListener('click', (event) => {
  const gem = event.target.closest('.gem');
  if (!gem || busy || isGameOver(game)) return;
  play(Number(gem.dataset.row), Number(gem.dataset.column));
});

document.getElementById('sizes').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-size]');
  if (!button) return;
  document.querySelectorAll('#sizes button').forEach((b) => b.classList.toggle('active', b === button));
  size = Number(button.dataset.size);
  newGame(true);
});

document.getElementById('new-game').addEventListener('click', () => newGame(true));
document.getElementById('play-again').addEventListener('click', () => newGame(true));
soundButton.addEventListener('click', () => {
  soundOn = !soundOn;
  storage.set('gem-drop-sound', soundOn ? 'on' : 'off');
  showSoundSetting();
  sound('select');
});

showSoundSetting();
newGame(false); // no sound on load: browsers block it until the first tap
