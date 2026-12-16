(() => {
  "use strict";
  const arena = document.querySelector('.social-arena');
  const stack = document.querySelector('.page-stack');
  const track = document.querySelector('.ticker-track');
  if (!arena || !stack || !track) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const links = [...arena.querySelectorAll('.contact-socials a')];
  const balls = links.map((el, i) => ({ el, x: 0, y: 0, vx: i ? -30 : 35, vy: 0, angle: 0, spin: 0, r: 28, drag: null, blockClick: 0 }));
  let width = 0, height = 0, cycle = 1, mask = null, maskWidth = 0, maskHeight = 0;
  let textY = 0, started = false, frame = null, last = 0, offset = 0;
  const tickerSpeed = 38;
  const epoch = performance.now();
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const active = () => !document.hidden && stack.dataset.active === 'contact' && !document.body.classList.contains('is-reader-transitioning');

  // Rasterize the actual ticker font once after fonts/layout change. Transparent
  // pixels and word spaces are empty; there is deliberately no top collision rail.
  function measure() {
    const oldW = width, oldH = height;
    width = arena.clientWidth; height = arena.clientHeight;
    const span = track.firstElementChild;
    cycle = span.getBoundingClientRect().width;
    const style = getComputedStyle(span);
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(cycle); canvas.height = Math.ceil(span.clientHeight);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.textBaseline = 'alphabetic';
    const metrics = ctx.measureText(span.textContent);
    const ascent = metrics.fontBoundingBoxAscent ?? parseFloat(style.fontSize) * .8;
    const descent = metrics.fontBoundingBoxDescent ?? parseFloat(style.fontSize) * .2;
    const baseline = (parseFloat(style.lineHeight) - ascent - descent) / 2 + ascent;
    // Range positions include the browser's kerning and letter spacing, even
    // on WebKit versions without CanvasRenderingContext2D.letterSpacing.
    const text = span.firstChild;
    const spanLeft = span.getBoundingClientRect().left;
    const range = document.createRange();
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text.textContent[i])) continue;
      range.setStart(text, i); range.setEnd(text, i + 1);
      ctx.fillText(text.textContent[i], range.getBoundingClientRect().left - spanLeft, baseline);
    }
    mask = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    maskWidth = canvas.width; maskHeight = canvas.height;
    textY = height - 10 - span.clientHeight;
    balls.forEach((b, i) => {
      b.r = b.el.offsetWidth / 2;
      if (!started) { b.x = width * (i ? .62 : .38); b.y = b.r + i * 8; }
      else if (oldW && oldH) { b.x *= width / oldW; b.y *= height / oldH; }
      b.x = clamp(b.x, b.r, width - b.r); b.y = clamp(b.y, b.r, height - b.r);
      if (b.drag) {
        const rect = arena.getBoundingClientRect();
        b.drag.ox = b.drag.lastX - rect.left - b.x;
        b.drag.oy = b.drag.lastY - rect.top - b.y;
        b.drag.tx = b.x; b.drag.ty = b.y;
      }
    });
    paint(); wake();
  }

  function paint() {
    balls.forEach(b => { b.el.style.transform = `translate3d(${b.x - b.r}px,${b.y - b.r}px,0) rotate(${b.angle}rad)`; });
  }

  function walls(b) {
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .6; b.spin += b.vy / 300; }
    if (b.x > width - b.r) { b.x = width - b.r; b.vx = -Math.abs(b.vx) * .6; b.spin -= b.vy / 300; }
    if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * .45; }
    if (b.y > height - b.r) {
      b.y = height - b.r;
      b.vy = b.vy > 60 ? -b.vy * .4 : 0;
      b.vx *= .985;
      b.spin += (b.vx / b.r - b.spin) * .2;
    }
  }

  function letters(b) {
    if (!mask || b.y + b.r < textY || b.y - b.r > textY + maskHeight) return;
    let best = null, deepest = 0;
    const x0 = Math.floor(b.x - b.r), x1 = Math.ceil(b.x + b.r);
    for (let x = x0; x <= x1; x += 2) {
      const mx = Math.floor(((x + offset) % cycle + cycle) % cycle);
      for (let y = 0; y < maskHeight; y += 2) {
        if (mask[(y * maskWidth + mx) * 4 + 3] < 100) continue;
        const dx = b.x - x, dy = b.y - (textY + y);
        const d = Math.hypot(dx, dy);
        const penetration = b.r - d;
        if (penetration > deepest && d > .01) { deepest = penetration; best = { x: dx / d, y: dy / d }; }
      }
    }
    if (!best) return;
    b.x += best.x * deepest; b.y += best.y * deepest;
    const velocity = (b.vx + tickerSpeed) * best.x + b.vy * best.y;
    if (velocity < 0) {
      const impulse = -(1.35) * velocity;
      b.vx += impulse * best.x; b.vy += impulse * best.y;
      b.spin += clamp((b.vx + tickerSpeed) / b.r - b.spin, -2, 2) * .08;
      // A letter arriving from the side scoops a floor-level ball upward.
      if (Math.abs(best.x) > .25 && b.y + b.r > height - 16) b.vy = Math.min(b.vy, -85);
    }
  }

  function pair() {
    const [a, b] = balls;
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const radius = a.r + b.r;
    if (d >= radius) return;
    if (d < .01) { dx = 1; dy = 0; d = 1; }
    const nx = dx / d, ny = dy / d, depth = radius - d;
    const aShare = a.drag ? 0 : b.drag ? 1 : .5;
    const bShare = 1 - aShare;
    a.x -= nx * depth * aShare; a.y -= ny * depth * aShare;
    b.x += nx * depth * bShare; b.y += ny * depth * bShare;
    const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (relative < 0) {
      const impulse = -relative * 1.5;
      if (!a.drag) { a.vx -= impulse * nx * aShare; a.vy -= impulse * ny * aShare; a.spin -= ny * .6; }
      if (!b.drag) { b.vx += impulse * nx * bShare; b.vy += impulse * ny * bShare; b.spin += ny * .6; }
    }
  }

  function tick(now) {
    frame = null;
    if (!active()) { last = 0; return; }
    if (!started) { started = true; if (reduce.matches) balls.forEach(b => { b.y = height - b.r - 18; }); }
    const dt = Math.min(.04, last ? (now - last) / 1000 : 0);
    last = now;
    offset = reduce.matches ? 0 : ((now - epoch) / 1000 * tickerSpeed) % cycle;
    track.style.transform = `translate3d(${-offset}px,0,0)`;
    const steps = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      balls.forEach(b => {
        if (b.drag) {
          const dx = b.drag.tx - b.x, dy = b.drag.ty - b.y;
          const distance = Math.hypot(dx, dy);
          // Sweep held bodies in small simulation steps too, so a fast finger
          // cannot teleport one icon through its neighbor.
          const travel = Math.min(distance * (1 - Math.exp(-38 * h)), 900 * h);
          if (distance > .001) { b.x += dx / distance * travel; b.y += dy / distance * travel; }
          walls(b); letters(b);
          return;
        }
        if (reduce.matches) return;
        b.vy = clamp(b.vy + 720 * h, -900, 900);
        b.vx = clamp(b.vx * Math.exp(-.3 * h), -900, 900);
        b.x += b.vx * h; b.y += b.vy * h;
        b.spin = clamp(b.spin * Math.exp(-.8 * h), -14, 14);
        b.angle = (b.angle + b.spin * h) % (Math.PI * 2);
        walls(b); letters(b);
      });
      // A small iterative solve prevents a dragged ball pinning its neighbor
      // through a wall. The held ball yields position when space runs out.
      for (let n = 0; n < 3; n++) { pair(); balls.forEach(walls); }
      const [a, b] = balls;
      if ((a.drag || b.drag) && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - .5) {
        const held = a.drag ? a : b, other = a.drag ? b : a;
        const d = Math.hypot(held.x - other.x, held.y - other.y) || 1;
        held.x = other.x + (held.x - other.x) / d * (held.r + other.r);
        held.y = other.y + (held.y - other.y) / d * (held.r + other.r);
        walls(held);
      }
    }
    paint();
    if (!reduce.matches || balls.some(b => b.drag)) frame = requestAnimationFrame(tick);
  }
  function wake() { if (frame === null && active()) { last = 0; frame = requestAnimationFrame(tick); } }

  balls.forEach(b => {
    b.el.addEventListener('dragstart', e => e.preventDefault());
    b.el.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      e.stopPropagation();
      const box = arena.getBoundingClientRect();
      b.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX - box.left - b.x, oy: e.clientY - box.top - b.y,
        tx: b.x, ty: b.y, lastX: e.clientX, lastY: e.clientY, last: performance.now(), moved: false };
      b.vx = b.vy = b.spin = 0;
      b.el.setPointerCapture(e.pointerId); wake();
    });
    b.el.addEventListener('pointermove', e => {
      const d = b.drag;
      if (!d || d.id !== e.pointerId) return;
      const box = arena.getBoundingClientRect(), now = performance.now();
      const elapsed = Math.max(.008, (now - d.last) / 1000);
      d.moved ||= Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6;
      if (!d.moved) return;
      d.tx = clamp(e.clientX - box.left - d.ox, b.r, width - b.r);
      d.ty = clamp(e.clientY - box.top - d.oy, b.r, height - b.r);
      b.vx = clamp((e.clientX - d.lastX) / elapsed, -900, 900);
      b.vy = clamp((e.clientY - d.lastY) / elapsed, -900, 900);
      b.spin = clamp(b.vx / b.r, -10, 10);
      d.lastX = e.clientX; d.lastY = e.clientY; d.last = now;
      b.blockClick = now + 600;
      paint();
    });
    function release(e) {
      const d = b.drag;
      if (!d || d.id !== e.pointerId) return;
      if (d.moved) b.blockClick = performance.now() + 500;
      if (e.type !== 'pointerup' || performance.now() - d.last > 100) b.vx = b.vy = 0;
      b.drag = null;
      if (b.el.hasPointerCapture(e.pointerId)) b.el.releasePointerCapture(e.pointerId);
      wake();
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => b.el.addEventListener(type, release));
    b.el.addEventListener('click', e => { if (performance.now() < b.blockClick) { e.preventDefault(); e.stopPropagation(); } });
  });
  new ResizeObserver(measure).observe(arena);
  new MutationObserver(wake).observe(stack, { attributes: true, attributeFilter: ['data-active'] });
  document.addEventListener('visibilitychange', wake);
  reduce.addEventListener('change', () => { measure(); wake(); });
  document.fonts.ready.then(measure);
  arena.classList.add('ticker-physics');
  measure();
})();
