'use strict';

// Tabla de records local (localStorage) y pantalla de inicio.

const RECORDS_KEY = 'tetris-records';
const MAX_RECORDS = 5;
const DEFAULT_NAME = 'Anónimo';

const startScreen = document.getElementById('start-screen');
const playBtn = document.getElementById('play-btn');
const overRecords = document.getElementById('over-records');
const recordBadge = document.getElementById('record-badge');
const recordForm = document.getElementById('record-form');
const recordName = document.getElementById('record-name');
const recordPanels = [
  document.getElementById('start-table'),
  document.getElementById('over-table'),
];

// Copia en memoria: se usa si localStorage no está disponible.
let memoryRecords = emptyRecords();
let storageOk = true;
let pendingScore = null; // puntuación del top aún sin guardar
let savedEntry = null;   // entrada recién guardada, para resaltarla
let combo = 0;

function emptyRecords() {
  return { top: [], bestCombo: 0, maxLines: 0 };
}

function toCount(value) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

// Descarta cualquier dato con formato inesperado.
function parseRecords(raw) {
  try {
    const data = JSON.parse(raw);
    const top = (Array.isArray(data.top) ? data.top : [])
      .filter(e => e && typeof e.name === 'string' && toCount(e.score))
      .map(e => ({ name: e.name, score: toCount(e.score) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RECORDS);
    return { top, bestCombo: toCount(data.bestCombo), maxLines: toCount(data.maxLines) };
  } catch {
    return emptyRecords();
  }
}

function loadRecords() {
  if (storageOk) {
    try {
      memoryRecords = parseRecords(localStorage.getItem(RECORDS_KEY));
    } catch {
      storageOk = false;
    }
  }
  return memoryRecords;
}

function storeRecords(records) {
  memoryRecords = records;
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
    storageOk = true;
  } catch {
    storageOk = false;
  }
}

// Posición (0–4) que ocuparía la puntuación; -1 si no entra. En empate va detrás.
function rankFor(top, value) {
  if (value <= 0) return -1;
  let i = 0;
  while (i < top.length && top[i].score >= value) i++;
  return i < MAX_RECORDS ? i : -1;
}

function rankText(rank) {
  return `¡Entras en el top ${MAX_RECORDS}! Puesto ${rank + 1}`;
}

function createEl(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function renderRecords() {
  const records = loadRecords();
  const rows = records.top.map(e => ({
    ...e,
    current: !!savedEntry && e.name === savedEntry.name && e.score === savedEntry.score,
  }));
  // Varias entradas idénticas: resaltar solo la última (la nueva)
  const lastCurrent = rows.map(r => r.current).lastIndexOf(true);
  rows.forEach((r, i) => { r.current = i === lastCurrent; });

  if (pendingScore !== null) {
    const rank = rankFor(records.top, pendingScore);
    if (rank >= 0) {
      rows.splice(rank, 0, { name: 'Tú', score: pendingScore, current: true });
      rows.length = Math.min(rows.length, MAX_RECORDS);
    }
  }

  for (const panel of recordPanels) {
    const list = createEl('ol', undefined, 'records-list');
    rows.forEach((row, i) => {
      const item = createEl('li', undefined, row.current ? 'current' : '');
      item.append(
        createEl('span', `${i + 1}.`),
        createEl('span', row.name, 'records-name'),
        createEl('span', row.score.toLocaleString()),
      );
      list.append(item);
    });

    panel.replaceChildren(
      createEl('p', 'RECORDS', 'records-title'),
      rows.length ? list : createEl('p', 'Sin records todavía', 'records-note'),
      createEl('p', `Mejor combo: ${records.bestCombo} · Líneas máximas: ${records.maxLines}`, 'records-note'),
    );
    if (!storageOk) {
      panel.append(createEl('p', 'Sin almacenamiento: los records no se conservarán', 'records-note'));
    }
    panel.append(createResetControl());
  }
}

// Borrado con confirmación dentro de la página.
function createResetControl() {
  const box = createEl('div', undefined, 'records-reset');
  const button = (text, onClick) => {
    const el = createEl('button', text, 'records-btn');
    el.type = 'button';
    el.addEventListener('click', onClick);
    return el;
  };
  const ask = () => box.replaceChildren(button('Borrar records', confirm));
  const confirm = () => box.replaceChildren(
    createEl('span', '¿Borrar todo?', 'records-note'),
    button('Sí, borrar', () => {
      savedEntry = null;
      storeRecords(emptyRecords());
      recordBadge.textContent = pendingScore === null ? '' : rankText(0);
      renderRecords();
    }),
    button('Cancelar', ask),
  );
  ask();
  return box;
}

// Guarda la puntuación pendiente (una sola vez).
function savePendingRecord() {
  if (pendingScore === null) return;
  const records = loadRecords();
  const rank = rankFor(records.top, pendingScore);
  if (rank >= 0) {
    savedEntry = { name: recordName.value.trim() || DEFAULT_NAME, score: pendingScore };
    records.top.splice(rank, 0, savedEntry);
    records.top.length = Math.min(records.top.length, MAX_RECORDS);
    storeRecords(records);
  }
  pendingScore = null;
  recordForm.classList.add('hidden');
  recordBadge.textContent = rank >= 0 ? `Guardado en el puesto ${rank + 1}` : 'Ya no entra en el top';
  renderRecords();
}

// Llamada desde init(): no perder una puntuación sin guardar al reiniciar.
function recordsNewGame() {
  savePendingRecord();
  savedEntry = null;
  combo = 0;
  startScreen.classList.add('hidden');
  overRecords.classList.add('hidden');
}

// Llamada tras fijar cada pieza con el número de líneas que ha limpiado.
function recordsOnLock(cleared, totalLines) {
  combo = cleared ? combo + 1 : 0;
  if (!cleared) return;
  const records = loadRecords();
  if (combo <= records.bestCombo && totalLines <= records.maxLines) return;
  records.bestCombo = Math.max(records.bestCombo, combo);
  records.maxLines = Math.max(records.maxLines, totalLines);
  storeRecords(records);
}

function recordsGameOver(finalScore) {
  const rank = rankFor(loadRecords().top, finalScore);
  pendingScore = rank >= 0 ? finalScore : null;
  recordBadge.textContent = rank >= 0 ? rankText(rank) : '';
  recordName.value = '';
  recordForm.classList.toggle('hidden', rank < 0);
  overRecords.classList.remove('hidden');
  renderRecords();
  if (rank >= 0) recordName.focus();
}

recordForm.addEventListener('submit', e => {
  e.preventDefault();
  savePendingRecord();
});
// Ignorar la autorrepetición de teclas de juego aún pulsadas al perder
recordName.addEventListener('keydown', e => {
  if (e.repeat && e.key.length === 1) e.preventDefault();
});
window.addEventListener('pagehide', savePendingRecord);
playBtn.addEventListener('click', () => init());

renderRecords();
