const canvas = document.getElementById('fractalCanvas');
const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });

const controls = {
  fractalType: document.getElementById('fractalType'),
  iter: document.getElementById('iter'),
  escape: document.getElementById('escape'),
  centerX: document.getElementById('centerX'),
  centerY: document.getElementById('centerY'),
  zoom: document.getElementById('zoom'),
  hueShift: document.getElementById('hueShift'),
  paletteScale: document.getElementById('paletteScale'),
  power: document.getElementById('power'),
  juliaRe: document.getElementById('juliaRe'),
  juliaIm: document.getElementById('juliaIm'),
  animate: document.getElementById('animate'),
  oscillate: document.getElementById('oscillate'),
  speed: document.getElementById('speed'),
  zoomDirection: document.getElementById('zoomDirection'),
  autoOptimize: document.getElementById('autoOptimize'),
  reset: document.getElementById('reset'),
  random: document.getElementById('random'),
};

const labels = {
  iter: document.getElementById('iterValue'),
  escape: document.getElementById('escapeValue'),
  zoom: document.getElementById('zoomValue'),
  hueShift: document.getElementById('hueShiftValue'),
  paletteScale: document.getElementById('paletteScaleValue'),
  power: document.getElementById('powerValue'),
  speed: document.getElementById('speedValue'),
};

const statusLabel = document.getElementById('status');

const defaults = {
  fractalType: 'mandelbrot',
  iter: 500,
  escape: 8,
  centerX: -0.5,
  centerY: 0,
  zoom: 1,
  hueShift: 210,
  paletteScale: 12,
  power: 2,
  juliaRe: -0.7,
  juliaIm: 0.27015,
  animate: false,
  oscillate: true,
  speed: 0.015,
  zoomDirection: 'in',
  autoOptimize: true,
};

const state = {
  zoomVelocity: 1,
  requestId: 0,
  activeRequestId: 0,
  latestFrameMs: 0,
  renderPending: false,
  imageData: null,
  dpr: Math.min(window.devicePixelRatio || 1, 2),
};

const worker = new Worker('fractal-worker.js');

const formatted = {
  zoom: () => Number(controls.zoom.value).toLocaleString('pt-BR', { maximumFractionDigits: 1 }),
  power: () => Number(controls.power.value).toFixed(1),
  speed: () => Number(controls.speed.value).toFixed(3),
};

function syncLabels() {
  Object.keys(labels).forEach((key) => {
    labels[key].textContent = formatted[key] ? formatted[key]() : controls[key].value;
  });
}

function ensureCanvasSize() {
  const rect = canvas.getBoundingClientRect();
  const targetWidth = Math.max(320, Math.floor(rect.width * state.dpr));
  const targetHeight = Math.max(220, Math.floor((rect.width * 0.66) * state.dpr));

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    state.imageData = ctx.createImageData(canvas.width, canvas.height);
    scheduleRender();
  }
}

function getConfig() {
  return {
    fractalType: controls.fractalType.value,
    iter: Number(controls.iter.value),
    escape: Number(controls.escape.value),
    centerX: Number(controls.centerX.value),
    centerY: Number(controls.centerY.value),
    zoom: Number(controls.zoom.value),
    hueShift: Number(controls.hueShift.value),
    paletteScale: Number(controls.paletteScale.value),
    power: Number(controls.power.value),
    juliaRe: Number(controls.juliaRe.value),
    juliaIm: Number(controls.juliaIm.value),
    autoOptimize: controls.autoOptimize.checked,
  };
}

function scheduleRender() {
  if (state.renderPending) return;
  state.renderPending = true;
  requestAnimationFrame(() => {
    state.renderPending = false;
    requestRender();
  });
}

function requestRender() {
  ensureCanvasSize();
  const requestId = ++state.requestId;
  state.activeRequestId = requestId;
  const config = getConfig();

  statusLabel.textContent = 'Renderizando...';

  worker.postMessage({
    type: 'render',
    requestId,
    width: canvas.width,
    height: canvas.height,
    config,
    progressive: config.autoOptimize,
  });
}

worker.onmessage = (event) => {
  const data = event.data;
  if (data.requestId !== state.activeRequestId) return;

  if (data.type === 'progress') {
    if (!state.imageData || state.imageData.width !== data.width || state.imageData.height !== data.height) {
      state.imageData = ctx.createImageData(data.width, data.height);
    }
    state.imageData.data.set(new Uint8ClampedArray(data.buffer));
    ctx.putImageData(state.imageData, 0, 0);
    statusLabel.textContent = data.final ? `Pronto (${Math.round(data.ms)}ms)` : `Refinando... (${Math.round(data.ms)}ms)`;
    state.latestFrameMs = data.ms;
  }
};

function animateLoop() {
  if (controls.animate.checked) {
    let zoom = Number(controls.zoom.value);
    const speed = Number(controls.speed.value);
    const direction = controls.zoomDirection.value === 'in' ? 1 : -1;

    if (controls.oscillate.checked) {
      state.zoomVelocity *= 1 + speed;
      if (state.zoomVelocity > 3 || state.zoomVelocity < 1 / 3) {
        state.zoomVelocity = 1 / state.zoomVelocity;
      }
      zoom *= state.zoomVelocity;
    } else {
      zoom *= direction === 1 ? 1 + speed : 1 - speed;
    }

    zoom = Math.min(Math.max(zoom, 0.2), 1000000);
    controls.zoom.value = zoom;
    syncLabels();
    requestRender();
  }

  requestAnimationFrame(animateLoop);
}

function setDefaults() {
  Object.entries(defaults).forEach(([key, value]) => {
    const input = controls[key];
    if (input.type === 'checkbox') input.checked = value;
    else input.value = value;
  });
  state.zoomVelocity = 1;
  syncLabels();
  scheduleRender();
}

function randomize() {
  controls.fractalType.selectedIndex = Math.floor(Math.random() * controls.fractalType.options.length);
  controls.iter.value = Math.floor(180 + Math.random() * 1700);
  controls.escape.value = Math.floor(2 + Math.random() * 20);
  controls.centerX.value = (-1.4 + Math.random() * 2.5).toFixed(4);
  controls.centerY.value = (-1.2 + Math.random() * 2.4).toFixed(4);
  controls.zoom.value = (0.6 + Math.random() * 100).toFixed(1);
  controls.hueShift.value = Math.floor(Math.random() * 360);
  controls.paletteScale.value = Math.floor(4 + Math.random() * 24);
  controls.power.value = (2 + Math.random() * 2).toFixed(1);
  controls.juliaRe.value = (-0.9 + Math.random() * 1.8).toFixed(3);
  controls.juliaIm.value = (-0.9 + Math.random() * 1.8).toFixed(3);
  controls.speed.value = (0.005 + Math.random() * 0.06).toFixed(3);
  syncLabels();
  scheduleRender();
}

Object.values(controls).forEach((input) => {
  const eventName = input.type === 'range' || input.type === 'number' ? 'input' : 'change';
  input.addEventListener(eventName, () => {
    syncLabels();
    scheduleRender();
  });
});

controls.reset.addEventListener('click', setDefaults);
controls.random.addEventListener('click', randomize);

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  const factor = event.deltaY < 0 ? 1.12 : 0.89;
  controls.zoom.value = Math.min(Math.max(Number(controls.zoom.value) * factor, 0.2), 1000000);
  syncLabels();
  scheduleRender();
}, { passive: false });

window.addEventListener('resize', scheduleRender);

setDefaults();
animateLoop();
