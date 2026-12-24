/**
 * A burst of light for real accomplishments (December 2026): sparks thrown up from the middle of
 * the screen that fade within a second and a half, drawn on one canvas above everything and
 * removed afterwards. It never catches a tap, and does nothing when motion is reduced.
 */
export function burst(colors: string[] = ['#00e5ff', '#39ff7a', '#ffe14a', '#ffffff']) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('.burst')) return;
  const cv = document.createElement('canvas');
  const c = cv.getContext('2d');
  if (!c) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const k = Math.min(2, window.devicePixelRatio || 1);
  cv.className = 'burst';
  cv.width = w * k;
  cv.height = h * k;
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  c.scale(k, k);
  c.lineCap = 'round';
  c.globalCompositeOperation = 'lighter';
  const bits = Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * Math.PI * 2 + Math.random() * 0.2;
    const v = 190 + Math.random() * 430;
    return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 170, r: 1.2 + Math.random() * 2.4, col: colors[i % colors.length], life: 0.8 + Math.random() * 0.6 };
  });
  const t0 = performance.now();
  // Where a spark is after t seconds: thrown, slowed by the air, then falling.
  const at = (b: (typeof bits)[number], t: number): [number, number] => {
    const s = (1 - Math.exp(-3 * t)) / 3;
    return [w / 2 + b.vx * s, h * 0.42 + b.vy * s + 210 * t * t];
  };
  const draw = (now: number) => {
    const t = Math.max(0, (now - t0) / 1000);
    c.clearRect(0, 0, w, h);
    if (t > 1.5) { cv.remove(); return; }
    for (const b of bits) {
      const left = 1 - t / b.life;
      if (left <= 0) continue;
      const [x, y] = at(b, t);
      const [px, py] = at(b, Math.max(0, t - 0.035));
      c.globalAlpha = Math.min(1, left * 1.6);
      c.strokeStyle = b.col;
      c.lineWidth = b.r * 2 * (0.4 + left * 0.6);
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(x, y);
      c.stroke();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
