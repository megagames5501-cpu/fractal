const canvas = document.getElementById('fractalCanvas');
const ctx = canvas.getContext('2d');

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

const defaults = {
  fractalType: 'mandelbrot',
  iter: 400,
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
  speed: 0.02,
  zoomDirection: 'in',
};

const state = {
  zoomVelocity: 1,
  needsRender: true,
};

const formatted = {
  zoom: () => Number(controls.zoom.value).toFixed(1),
  power: () => Number(controls.power.value).toFixed(1),
  speed: () => Number(controls.speed.value).toFixed(3),
};

function syncLabels() {
  Object.keys(labels).forEach((key) => {
    labels[key].textContent = formatted[key]
      ? formatted[key]()
      : controls[key].value;
  });
}

function toFractalCoords(px, py, zoom, centerX, centerY) {
  const scale = 3.4 / zoom;
  return {
    x: (px / canvas.width - 0.5) * scale * (canvas.width / canvas.height) + centerX,
    y: (py / canvas.height - 0.5) * scale + centerY,
  };
}

function complexPower(re, im, power) {
  const r = Math.hypot(re, im);
  const theta = Math.atan2(im, re);
  const rp = r ** power;
  const angle = theta * power;
  return { re: rp * Math.cos(angle), im: rp * Math.sin(angle) };
}

function iterateFractal(x0, y0, cfg) {
  let x;
  let y;
  let cRe;
  let cIm;

  if (cfg.fractalType === 'julia') {
    x = x0;
    y = y0;
    cRe = cfg.juliaRe;
    cIm = cfg.juliaIm;
  } else {
    x = 0;
    y = 0;
    cRe = x0;
    cIm = y0;
  }

  for (let i = 0; i < cfg.iter; i += 1) {
    if (cfg.fractalType === 'burningShip') {
      x = Math.abs(x);
      y = Math.abs(y);
    }

    const raised = cfg.power === 2
      ? { re: x * x - y * y, im: 2 * x * y }
      : complexPower(x, y, cfg.power);

    x = raised.re + cRe;
    y = raised.im + cIm;

    const mag = x * x + y * y;
    if (mag > cfg.escape * cfg.escape) {
      const nu = i + 1 - Math.log(Math.log(Math.sqrt(mag))) / Math.log(cfg.power);
      return nu;
    }
  }
  return cfg.iter;
}

function getColor(iteration, cfg) {
  if (iteration >= cfg.iter) return [0, 0, 0, 255];
  const smooth = iteration / cfg.iter;
  const hue = (cfg.hueShift + smooth * cfg.paletteScale * 30) % 360;
  const saturation = 80;
  const lightness = 45 + 35 * Math.sin(smooth * Math.PI);

  const c = (1 - Math.abs(2 * lightness / 100 - 1)) * (saturation / 100);
  const hp = hue / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let [r1, g1, b1] = [0, 0, 0];

  if (hp < 1) [r1, g1, b1] = [c, x, 0];
  else if (hp < 2) [r1, g1, b1] = [x, c, 0];
  else if (hp < 3) [r1, g1, b1] = [0, c, x];
  else if (hp < 4) [r1, g1, b1] = [0, x, c];
  else if (hp < 5) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  const m = lightness / 100 - c / 2;
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
    255,
  ];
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
    animate: controls.animate.checked,
    oscillate: controls.oscillate.checked,
    speed: Number(controls.speed.value),
    zoomDirection: controls.zoomDirection.value,
  };
}

function render() {
  const cfg = getConfig();
  const img = ctx.createImageData(canvas.width, canvas.height);
  const data = img.data;

  for (let py = 0; py < canvas.height; py += 1) {
    for (let px = 0; px < canvas.width; px += 1) {
      const idx = (py * canvas.width + px) * 4;
      const point = toFractalCoords(px, py, cfg.zoom, cfg.centerX, cfg.centerY);
      const val = iterateFractal(point.x, point.y, cfg);
      const [r, g, b, a] = getColor(val, cfg);
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }

  ctx.putImageData(img, 0, 0);
}

function animateLoop() {
  const cfg = getConfig();

  if (cfg.animate) {
    let zoom = Number(controls.zoom.value);
    const direction = cfg.zoomDirection === 'in' ? 1 : -1;

    if (cfg.oscillate) {
      state.zoomVelocity *= 1 + cfg.speed;
      if (state.zoomVelocity > 6 || state.zoomVelocity < 0.2) {
        state.zoomVelocity = 1 / state.zoomVelocity;
      }
      zoom *= state.zoomVelocity;
    } else {
      zoom *= direction === 1 ? 1 + cfg.speed : 1 - cfg.speed;
    }

    zoom = Math.min(Math.max(zoom, 0.2), 2500);
    controls.zoom.value = zoom;
    state.needsRender = true;
    syncLabels();
  }

  if (state.needsRender) {
    render();
    state.needsRender = false;
  }

  requestAnimationFrame(animateLoop);
}

function setDefaults() {
  Object.entries(defaults).forEach(([key, value]) => {
    const input = controls[key];
    if (input.type === 'checkbox') {
      input.checked = value;
    } else {
      input.value = value;
    }
  });
  state.zoomVelocity = 1;
  syncLabels();
  state.needsRender = true;
}

function randomize() {
  controls.fractalType.selectedIndex = Math.floor(Math.random() * controls.fractalType.options.length);
  controls.iter.value = Math.floor(120 + Math.random() * 1400);
  controls.escape.value = (2 + Math.random() * 20).toFixed(0);
  controls.centerX.value = (-1.4 + Math.random() * 2.5).toFixed(3);
  controls.centerY.value = (-1.2 + Math.random() * 2.4).toFixed(3);
  controls.zoom.value = (0.6 + Math.random() * 40).toFixed(1);
  controls.hueShift.value = Math.floor(Math.random() * 360);
  controls.paletteScale.value = Math.floor(4 + Math.random() * 24);
  controls.power.value = (2 + Math.random() * 2).toFixed(1);
  controls.juliaRe.value = (-0.9 + Math.random() * 1.8).toFixed(3);
  controls.juliaIm.value = (-0.9 + Math.random() * 1.8).toFixed(3);
  controls.speed.value = (0.01 + Math.random() * 0.08).toFixed(3);
  state.needsRender = true;
  syncLabels();
}

Object.values(controls).forEach((input) => {
  const eventName = input.type === 'range' || input.type === 'number' ? 'input' : 'change';
  input.addEventListener(eventName, () => {
    state.needsRender = true;
    syncLabels();
  });
});

controls.reset.addEventListener('click', setDefaults);
controls.random.addEventListener('click', randomize);

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  const factor = event.deltaY < 0 ? 1.12 : 0.89;
  controls.zoom.value = Math.min(Math.max(Number(controls.zoom.value) * factor, 0.2), 2500);
  state.needsRender = true;
  syncLabels();
});

setDefaults();
animateLoop();
