'use strict';

// Menú de pausa. Se carga antes que game.js; usa togglePause() e init() de este.

const MAX_START_LEVEL = 10;

// Nivel con el que empezará la próxima partida
let startLevel = 1;

const pauseOverlay = document.getElementById('pause-overlay');
const resumeBtn = document.getElementById('resume-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const controlsBtn = document.getElementById('controls-btn');
const pauseControls = document.getElementById('pause-controls');
const startLevelSelect = document.getElementById('start-level');

function showPauseControls(visible) {
  pauseControls.classList.toggle('hidden', !visible);
  controlsBtn.textContent = visible ? 'Ocultar controles' : 'Ver controles';
  controlsBtn.setAttribute('aria-expanded', String(visible));
}

function openPauseMenu() {
  showPauseControls(false);
  pauseOverlay.classList.remove('hidden');
}

function closePauseMenu() {
  pauseOverlay.classList.add('hidden');
  // Sin foco residual: Space/Enter no deben volver a pulsar un botón durante el juego
  if (document.activeElement) document.activeElement.blur();
}

for (let n = 1; n <= MAX_START_LEVEL; n++) startLevelSelect.add(new Option(n, n));
// El navegador puede restaurar el valor del selector al recargar
startLevelSelect.value = startLevel;

startLevelSelect.addEventListener('change', () => {
  startLevel = Number(startLevelSelect.value);
});
resumeBtn.addEventListener('click', () => togglePause());
pauseRestartBtn.addEventListener('click', () => init());
controlsBtn.addEventListener('click', () => {
  showPauseControls(pauseControls.classList.contains('hidden'));
});
