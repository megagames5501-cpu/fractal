let latestRequestId = 0;

function complexPower(re, im, power) {
  const r = Math.hypot(re, im);
  const theta = Math.atan2(im, re);
  const rp = r ** power;
  const angle = theta * power;
  return { re: rp * Math.cos(angle), im: rp * Math.sin(angle) };
}

function iterate(x0, y0, cfg) {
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

  const escape2 = cfg.escape * cfg.escape;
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

    if (mag > escape2) {
      return i + 1 - Math.log(Math.log(Math.sqrt(mag))) / Math.log(cfg.power);
    }
  }

  return cfg.iter;
}

function colorize(value, cfg) {
  if (value >= cfg.iter) return [0, 0, 0, 255];
  const t = value / cfg.iter;
  const hue = (cfg.hueShift + t * cfg.paletteScale * 30) % 360;
  const saturation = 80;
  const lightness = 45 + 35 * Math.sin(t * Math.PI);

  const c = (1 - Math.abs(2 * lightness / 100 - 1)) * (saturation / 100);
  const hp = hue / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hp < 1) { r1 = c; g1 = x; }
  else if (hp < 2) { r1 = x; g1 = c; }
  else if (hp < 3) { g1 = c; b1 = x; }
  else if (hp < 4) { g1 = x; b1 = c; }
  else if (hp < 5) { r1 = x; b1 = c; }
  else { r1 = c; b1 = x; }

  const m = lightness / 100 - c / 2;
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
    255,
  ];
}

function renderPass(width, height, cfg, step, targetBuffer) {
  const scale = 3.4 / cfg.zoom;
  const aspect = width / height;

  for (let py = 0; py < height; py += step) {
    for (let px = 0; px < width; px += step) {
      const x0 = (px / width - 0.5) * scale * aspect + cfg.centerX;
      const y0 = (py / height - 0.5) * scale + cfg.centerY;
      const value = iterate(x0, y0, cfg);
      const [r, g, b, a] = colorize(value, cfg);

      for (let oy = 0; oy < step && py + oy < height; oy += 1) {
        for (let ox = 0; ox < step && px + ox < width; ox += 1) {
          const idx = ((py + oy) * width + (px + ox)) * 4;
          targetBuffer[idx] = r;
          targetBuffer[idx + 1] = g;
          targetBuffer[idx + 2] = b;
          targetBuffer[idx + 3] = a;
        }
      }
    }

    if ((py & 15) === 0 && latestRequestId !== cfg.requestId) {
      return false;
    }
  }

  return true;
}

onmessage = (event) => {
  const message = event.data;
  if (message.type !== 'render') return;

  latestRequestId = message.requestId;
  const start = performance.now();

  const cfg = { ...message.config, requestId: message.requestId };
  const buffer = new Uint8ClampedArray(message.width * message.height * 4);

  const steps = message.progressive ? [4, 2, 1] : [1];

  for (let i = 0; i < steps.length; i += 1) {
    if (latestRequestId !== message.requestId) return;
    const ok = renderPass(message.width, message.height, cfg, steps[i], buffer);
    if (!ok) return;

    const final = i === steps.length - 1;
    postMessage({
      type: 'progress',
      requestId: message.requestId,
      width: message.width,
      height: message.height,
      final,
      ms: performance.now() - start,
      buffer: buffer.buffer.slice(0),
    });
  }
};
