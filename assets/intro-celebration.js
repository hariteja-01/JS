(() => {
  'use strict';

  const overlay = document.getElementById('birthdayIntro');
  const canvas = document.getElementById('birthdayIntroConfetti');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const palette = ['#f4d58d', '#e8a0ae', '#fff8ee', '#c49a55', '#f3b8c4'];
  let frame = 0;
  let pieces = [];
  let startedAt = 0;
  let context = null;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let hideTimer = 0;

  function resize() {
    if (!canvas || !context) return;
    width = window.innerWidth;
    height = window.innerHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function animate(now) {
    if (!overlay || overlay.hidden || !context) return;
    const elapsed = now - startedAt;
    context.clearRect(0, 0, width, height);
    for (const piece of pieces) {
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.vy += 0.075;
      piece.rotation += piece.spin;
      const fade = elapsed > 2050 ? Math.max(0, (2550 - elapsed) / 500) : 1;
      context.save();
      context.globalAlpha = fade;
      context.translate(piece.x, piece.y);
      context.rotate(piece.rotation);
      context.fillStyle = piece.color;
      context.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
      context.restore();
    }
    if (elapsed < 2550) frame = requestAnimationFrame(animate);
    else context.clearRect(0, 0, width, height);
  }

  function startConfetti() {
    if (!canvas || reducedMotion.matches) return;
    context = canvas.getContext('2d');
    if (!context) return;
    resize();
    pieces = Array.from({ length: Math.min(150, Math.max(90, Math.round(width / 4))) }, () => ({
      x: Math.random() * width,
      y: -Math.random() * height * 0.45,
      vx: (Math.random() - 0.5) * 3.2,
      vy: 2.3 + Math.random() * 5.2,
      w: 4 + Math.random() * 6,
      h: 6 + Math.random() * 9,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.22,
      color: palette[Math.floor(Math.random() * palette.length)]
    }));
    startedAt = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function show() {
    if (!overlay) return Promise.resolve();
    clearTimeout(hideTimer);
    cancelAnimationFrame(frame);
    overlay.hidden = false;
    overlay.classList.remove('is-visible');
    // Commit the hidden-to-visible transition before applying the entrance state.
    void overlay.offsetWidth;
    overlay.classList.add('is-visible');
    startConfetti();

    return new Promise(resolve => {
      hideTimer = window.setTimeout(() => {
        overlay.classList.remove('is-visible');
        window.setTimeout(() => {
          overlay.hidden = true;
          if (context) context.clearRect(0, 0, width, height);
          cancelAnimationFrame(frame);
          frame = 0;
          pieces = [];
          resolve();
        }, 220);
      }, 2550);
    });
  }

  window.addEventListener('resize', resize, { passive: true });
  window.BirthdayIntro = { show };
})();
