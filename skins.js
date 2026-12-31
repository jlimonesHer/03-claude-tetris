'use strict';

// Temas visuales. Cada skin define paleta (índice = tipo de pieza), fondo,
// color de rejilla y cómo se dibuja un bloque. (px, py) es la esquina en píxeles.
// game.js envuelve drawBlock en save/restore: alpha y sombras no se propagan.

const SKIN_STORAGE_KEY = 'tetris.skin';

function roundedRect(context, x, y, w, h, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + w, y, x + w, y + h, radius);
  context.arcTo(x + w, y + h, x, y + h, radius);
  context.arcTo(x, y + h, x, y, radius);
  context.arcTo(x, y, x + w, y, radius);
  context.closePath();
}

const SKINS = {
  retro: {
    colors: [null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#7986cb', '#ffb74d'],
    background: '#1a1a25',
    grid: '#22222e',
    drawBlock(context, px, py, size, color) {
      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, size - 2, size - 2);
      // brillo superior
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(px + 1, py + 1, size - 2, 4);
    },
  },

  neon: {
    colors: [null, '#00f0ff', '#fff000', '#d400ff', '#00ff66', '#ff1744', '#3d5afe', '#ff9100'],
    background: '#000000',
    grid: '#141420',
    drawBlock(context, px, py, size, color) {
      context.shadowColor = color;
      context.shadowBlur = 12;
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(px + 3, py + 3, size - 6, size - 6);
      context.shadowBlur = 0;
      context.globalAlpha *= 0.35;
      context.fillStyle = color;
      context.fillRect(px + 4, py + 4, size - 8, size - 8);
    },
  },

  pastel: {
    colors: [null, '#a8e6ef', '#fdecac', '#d9b8ee', '#bfe8c0', '#f7b6b6', '#b9c2f0', '#fdd3a8'],
    background: '#302c40',
    grid: '#3b364e',
    drawBlock(context, px, py, size, color) {
      context.fillStyle = color;
      roundedRect(context, px + 1, py + 1, size - 2, size - 2, size * 0.3);
      context.fill();
      context.fillStyle = 'rgba(255,255,255,0.45)';
      roundedRect(context, px + 6, py + 4, size - 12, size * 0.18, size * 0.09);
      context.fill();
    },
  },

  pixel: {
    colors: [null, '#29b6d8', '#e8b820', '#9c47b8', '#4caf50', '#d84343', '#4a5ab8', '#ef8a1f'],
    background: '#101018',
    grid: '#1c1c28',
    drawBlock(context, px, py, size, color) {
      const u = size / 10; // tamaño de un "píxel" de la textura
      const rect = (x, y, w, h) => context.fillRect(px + x * u, py + y * u, w * u, h * u);
      context.fillStyle = color;
      rect(0, 0, 10, 10);
      // bisel: luz arriba/izquierda, sombra abajo/derecha
      context.fillStyle = 'rgba(255,255,255,0.4)';
      rect(0, 0, 9, 1);
      rect(0, 1, 1, 8);
      rect(2, 2, 2, 1);
      rect(2, 3, 1, 1);
      context.fillStyle = 'rgba(0,0,0,0.4)';
      rect(1, 9, 9, 1);
      rect(9, 1, 1, 8);
      // tramado
      context.fillStyle = 'rgba(0,0,0,0.18)';
      for (let y = 2; y < 8; y++)
        for (let x = 2; x < 8; x++)
          if ((x + y) % 2 === 0 && x + y > 7) rect(x, y, 1, 1);
    },
  },
};

// localStorage puede lanzar (modo privado, permisos) o contener basura.
function loadSkinName() {
  try {
    const name = localStorage.getItem(SKIN_STORAGE_KEY);
    if (Object.keys(SKINS).includes(name)) return name;
  } catch {
    // sin almacenamiento: se usa el skin por defecto
  }
  return 'retro';
}

function saveSkinName(name) {
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, name);
  } catch {
    // la preferencia no persiste, el juego sigue
  }
}

let skin;

function applySkin(name) {
  skin = SKINS[name];
  document.body.dataset.skin = name;
  for (const id of ['board', 'next-canvas'])
    document.getElementById(id).style.background = skin.background;
}

const skinSelect = document.getElementById('skin-select');
skinSelect.value = loadSkinName();
applySkin(skinSelect.value);

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value);
  saveSkinName(skinSelect.value);
  redraw(); // definida en game.js
  skinSelect.blur();
});

// Con el selector enfocado, las teclas del juego no deben cambiar de skin.
skinSelect.addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyP', 'KeyX'].includes(e.code))
    e.preventDefault();
});
