// All distances in the spill are relative to a 1000-unit-wide table.
function createSpill(canvas, onVanish) {
  const ctx = canvas.getContext("2d");
  const pile = document.createElement("canvas");
  pile.width = 2000;
  pile.height = 1000;
  const grains = pile.getContext("2d");
  grains.scale(2, 2);
  grains.translate(500, 250);

  // Use a fixed pour so that restoring or rotating the screen doesn't move grains.
  let seed = 3523;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(6.283 * random());
  const center = x => -.175 * x + 3 * Math.sin(x / 42) + 1.4 * Math.sin(x / 16);

  // Pre-light small, irregular crystals. Each has a contact shadow, a shaded
  // side and a much brighter facet facing the light at the top left.
  function crystal(lit) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 28;
    const brush = sprite.getContext("2d");
    brush.translate(14, 14);
    const angle = random() * Math.PI;
    brush.rotate(angle);
    brush.scale(.73 + random() * .38, .75 + random() * .28);
    brush.beginPath();
    brush.moveTo(-7, -4);
    brush.lineTo(-4, -7);
    brush.lineTo(6, -6);
    brush.lineTo(7, 5);
    brush.lineTo(3, 7);
    brush.lineTo(-6, 6);
    brush.closePath();
    brush.setTransform(1, 0, 0, 1, 14, 14);
    const tone = (lit ? 211 : 177) + Math.round(random() * (lit ? 40 : 64));
    const light = brush.createLinearGradient(-4, -5, 4, 6);
    light.addColorStop(0, "#fffef9");
    light.addColorStop(.65, `rgb(${tone + 6},${tone + 4},${tone})`);
    light.addColorStop(1, `rgb(${tone - 24},${tone - 26},${tone - 30})`);
    brush.fillStyle = light;
    brush.shadowColor = lit ? "#60442345" : "#24140098";
    brush.shadowBlur = 3;
    brush.shadowOffsetX = 1.5;
    brush.shadowOffsetY = 3;
    brush.fill();
    brush.clip();
    brush.shadowColor = "transparent";
    brush.fillStyle = `rgba(255,255,255,${.3 + random() * .7})`;
    brush.beginPath();
    brush.moveTo(-7, -7);
    brush.lineTo(6, -6);
    brush.lineTo(-4, 2);
    brush.fill();
    return sprite;
  }

  const crystals = Array.from({length: 48}, () => crystal(false));
  const highlights = Array.from({length: 48}, () => crystal(true));
  function sprinkle(x, y, size, lit = false) {
    const sprite = (lit ? highlights : crystals)[Math.floor(random() * crystals.length)];
    grains.drawImage(sprite, x - size, y - size, 2 * size, 2 * size);
  }
  // Loose crystals, small clumps and a dense, uneven ridge.
  for (let i = 0; i < 1380; i++) {
    const x = (random() - .5) * 763 + normal() * 28;
    const spread = normal() * (i < 390 ? 88 : 41);
    const y = center(x) + spread;
    sprinkle(x, y, 1.8 + random() * 3.3);
    if (random() < .13) {
      for (let j = 0; j < 5; j++) sprinkle(x + normal() * 4, y + normal() * 4, 2 + random() * 3);
    }
  }
  for (let i = 0; i < 14000; i++) {
    const x = (random() - .5) * 667 + normal() * 13;
    const width = 11 + 1.8 * Math.cos(x / 31) + 1.4 * Math.sin(x / 13) +
      5.7 * Math.exp(-(((x + 237) / 70) ** 2)) + 2.2 * Math.sin(x / 77);
    const y = center(x) + normal() * width;
    const lit = y < center(x) + width * (.8 + .5 * normal());
    sprinkle(x, y, 2.6 + random() * 2.5, lit);
  }

  let scale, frame, cleared = false;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (cleared) return;
    const unit = Math.min(canvas.width / 1000, canvas.height / 420);
    ctx.save();
    ctx.shadowColor = "#1f100563";
    ctx.shadowOffsetX = 2 * unit;
    ctx.shadowOffsetY = 4 * unit;
    ctx.shadowBlur = 6 * unit;
    ctx.drawImage(pile, canvas.width / 2 - 500 * unit, canvas.height / 2 - 250 * unit, 1000 * unit, 500 * unit);
    ctx.restore();
  }
  function size() {
    const ratio = Math.min(devicePixelRatio, 3, 2600 / Math.max(canvas.clientWidth, canvas.clientHeight));
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    scale = Math.min(canvas.clientWidth / 1000, canvas.clientHeight / 420);
    draw();
  }
  new ResizeObserver(size).observe(canvas);
  size();

  function restore() {
    cancelAnimationFrame(frame);
    cleared = false;
    canvas.parentElement.classList.remove("wiped");
    draw();
  }
  function vanish(x) {
    if (cleared) return;
    cleared = true;
    canvas.parentElement.classList.add("wiped");
    onVanish();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return draw();
    const ratio = canvas.width / canvas.clientWidth;
    const origin = x * ratio;
    const reach = Math.max(origin, canvas.width - origin);
    const start = performance.now();
    function wipe(now) {
      const t = Math.min(1, (now - start) / 280);
      if (t === 1) return draw();
      const radius = 26 * ratio + reach * t;
      const fade = Math.min(90 * ratio, radius);
      const mask = ctx.createLinearGradient(origin - radius, 0, origin + radius, 0);
      mask.addColorStop(0, "transparent");
      mask.addColorStop(fade / (2 * radius), "black");
      mask.addColorStop(1 - fade / (2 * radius), "black");
      mask.addColorStop(1, "transparent");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = mask;
      ctx.fillRect(origin - radius, 0, 2 * radius, canvas.height);
      ctx.globalCompositeOperation = "source-over";
      frame = requestAnimationFrame(wipe);
    }
    wipe(start);
  }
  // Interpolate fast swipes: the finger can pass right over the whole line
  // between two pointer events.
  function swipe(from, to) {
    if (cleared || !scale) return;
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 8);
    if (!steps) return;
    for (let i = 0; i <= steps; i++) {
      const px = from.x + (to.x - from.x) * i / steps;
      const py = from.y + (to.y - from.y) * i / steps;
      const x = (px - canvas.clientWidth / 2) / scale;
      const line = canvas.clientHeight / 2 + scale * center(x);
      if (Math.abs(x) < 386 && Math.abs(py - line) <= Math.max(26, 42 * scale)) {
        vanish(px);
        return;
      }
    }
  }
  return { restore, swipe, toggle: () => cleared ? restore() : vanish(canvas.clientWidth / 2) };
}
