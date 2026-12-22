(function () {
  'use strict';

  const canvas = document.getElementById('celebrationCanvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // The visitor explicitly starts this celebration, so honor that choice even
  // when the operating system requests reduced motion. Other page motion stays reduced.
  const palette = {
    gold: ['#ffe6a3', '#f4c95d', '#fff4c9', '#d9a83e'],
    pink: ['#ffb3c7', '#ffd9e3', '#f58fae', '#ffe9ef'],
    rose: ['#e8a18e', '#f7c7b7', '#c96f7d', '#ffd9ce']
  };

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = 1;
  let particles = [];
  let stars = [];
  let events = [];
  let eventIndex = 0;
  let running = false;
  let paused = false;
  let mode = 'grand';
  let startedAt = 0;
  let lastFrame = 0;
  let animationFrame = 0;
  let duration = 14000;
  let mobile = width < 650;
  let explicitMotionOptIn = false;

  const random = (min, max) => min + Math.random() * (max - min);
  const pick = values => values[Math.floor(Math.random() * values.length)];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    mobile = width < 650;
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function emit(stage) {
    window.dispatchEvent(new CustomEvent('birthday:celebration-stage', { detail: { stage, mode } }));
  }

  function clear() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    reducedMotion.removeEventListener('change', onMotionPreference);
    particles = [];
    events = [];
    eventIndex = 0;
    running = false;
    paused = false;
    ctx.clearRect(0, 0, width, height);
  }

  function makeStars() {
    const count = mobile ? 46 : 76;
    stars = Array.from({ length: count }, () => ({
      x: random(0, width),
      y: random(0, height),
      radius: random(0.35, 1.25),
      alpha: random(0.18, 0.72),
      phase: random(0, Math.PI * 2),
      speed: random(0.0006, 0.0018)
    }));
  }

  function drawStars(now) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    stars.forEach(star => {
      const twinkle = 0.55 + Math.sin(now * star.speed + star.phase) * 0.45;
      ctx.globalAlpha = star.alpha * twinkle;
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function heartPoint(angle, scale, centerX, centerY) {
    const x = 16 * Math.sin(angle) ** 3;
    const y = 13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle);
    return { x: centerX + x * scale, y: centerY - y * scale };
  }

  function createHeartParticles(count) {
    let centerX = width / 2;
    let centerY = height * (mobile ? 0.36 : 0.4);
    let heartWidth = Math.min(width * (mobile ? 0.72 : 0.48), 470);

    // On phones the finale photo is portrait-oriented and sits below the chapter
    // heading. Anchor the particle heart to that photo's layout position (relative
    // to the finale section), not a fixed viewport percentage that crosses faces.
    if (mobile) {
      const finale = document.getElementById('finale');
      const photo = finale?.querySelector('.final-photo');
      const photoRect = photo?.getBoundingClientRect();
      const finaleRect = finale?.getBoundingClientRect();
      if (photoRect?.width && photoRect.height && finaleRect) {
        centerX = clamp(photoRect.left - finaleRect.left + photoRect.width / 2, width * 0.3, width * 0.7);
        centerY = clamp(photoRect.top - finaleRect.top + photoRect.height / 2, height * 0.18, height * 0.78);
        // Heart height is approximately 1.06x its width; size it around the
        // portrait frame with a little breathing room while keeping it on-screen.
        heartWidth = Math.min(width * 0.9, Math.max(photoRect.width * 1.35, (photoRect.height + 24) / 1.06));
      }
    }

    const scale = heartWidth / 32;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + random(-0.025, 0.025);
      const target = heartPoint(angle, scale, centerX, centerY);
      const edge = Math.floor(random(0, 4));
      let startX;
      let startY;
      if (edge === 0) { startX = random(-40, width + 40); startY = -30; }
      else if (edge === 1) { startX = width + 30; startY = random(0, height); }
      else if (edge === 2) { startX = random(-40, width + 40); startY = height + 30; }
      else { startX = -30; startY = random(0, height); }
      particles.push({
        type: 'heart-particle',
        startX,
        startY,
        targetX: target.x,
        targetY: target.y,
        centerX,
        centerY,
        x: startX,
        y: startY,
        size: random(1.1, mobile ? 2.5 : 3.1),
        color: pick([...palette.gold, ...palette.pink, ...palette.rose]),
        delay: random(0, 950),
        duration: random(1250, 2050),
        age: 0,
        life: 9000,
        phase: random(0, Math.PI * 2)
      });
    }
  }

  function createAmbientMotes(count) {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        type: 'mote',
        x: random(0, width),
        y: random(height * 0.15, height),
        vx: random(-0.08, 0.08),
        vy: random(-0.22, -0.06),
        size: random(0.7, 2.1),
        color: pick([...palette.gold, ...palette.pink]),
        alpha: random(0.2, 0.7),
        phase: random(0, Math.PI * 2),
        age: 0,
        life: random(6000, 11000)
      });
    }
  }

  function launchFirework(x, y, options = {}) {
    const colors = options.colors || palette.gold;
    const count = Math.round((options.count || (mobile ? 58 : 88)) * (options.power || 1));
    const baseSpeed = options.speed || random(2.2, 4.1);
    const willow = Boolean(options.willow);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + random(-0.045, 0.045);
      const speed = baseSpeed * random(0.42, 1.18) * (willow ? 0.92 : 1);
      particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: willow ? random(0.035, 0.065) : random(0.018, 0.042),
        drag: willow ? 0.988 : 0.977,
        size: random(0.8, 2.2),
        color: pick(colors),
        age: 0,
        life: willow ? random(1500, 2450) : random(950, 1750),
        trail: [],
        sparkle: Math.random() > 0.78
      });
    }
    particles.push({
      type: 'flash',
      x,
      y,
      size: options.flashSize || random(50, 95),
      color: colors[0],
      age: 0,
      life: 420
    });
  }

  function createPetals(count) {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        type: 'petal',
        x: random(-20, width + 20),
        y: random(-height * 0.25, -20),
        vx: random(-0.22, 0.22),
        vy: random(0.35, 0.85),
        size: random(mobile ? 5 : 7, mobile ? 10 : 15),
        rotation: random(0, Math.PI * 2),
        spin: random(-0.018, 0.018),
        sway: random(0.25, 0.8),
        phase: random(0, Math.PI * 2),
        color: pick(palette.pink),
        age: 0,
        life: random(8000, 12500)
      });
    }
  }

  function createFloatingHearts(count) {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        type: 'floating-heart',
        x: random(width * 0.08, width * 0.92),
        y: random(height * 0.55, height + 30),
        vx: random(-0.16, 0.16),
        vy: random(-0.38, -0.16),
        size: random(mobile ? 6 : 8, mobile ? 13 : 19),
        rotation: random(-0.25, 0.25),
        color: pick([...palette.pink, ...palette.rose]),
        alpha: random(0.35, 0.8),
        phase: random(0, Math.PI * 2),
        age: 0,
        life: random(5500, 8500)
      });
    }
  }

  function createConfetti(count) {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        type: 'confetti',
        x: random(0, width),
        y: random(-height * 0.2, -10),
        vx: random(-0.35, 0.35),
        vy: random(0.45, 1.1),
        size: random(3, 7),
        length: random(6, 13),
        rotation: random(0, Math.PI * 2),
        spin: random(-0.04, 0.04),
        color: pick([...palette.gold, ...palette.rose]),
        age: 0,
        life: random(6500, 10000)
      });
    }
  }

  function buildEvents(selectedMode) {
    if (selectedMode === 'finale') {
      return [
        { at: 0, run: () => { emit('night'); createAmbientMotes(mobile ? 18 : 30); } },
        { at: 250, run: () => createHeartParticles(mobile ? 120 : 190) },
        { at: 900, run: () => emit('heart') },
        { at: 1350, run: () => launchFirework(width * 0.22, height * 0.28, { colors: palette.gold, speed: 4.2, count: mobile ? 70 : 110 }) },
        { at: 1750, run: () => launchFirework(width * 0.78, height * 0.24, { colors: palette.pink, speed: 3.8, count: mobile ? 64 : 100 }) },
        { at: 2300, run: () => { createPetals(mobile ? 16 : 28); createFloatingHearts(mobile ? 10 : 18); } },
        { at: 2900, run: () => launchFirework(width * 0.5, height * 0.2, { colors: palette.rose, willow: true, speed: 3.4, count: mobile ? 76 : 120 }) },
        { at: 3500, run: () => { emit('message'); createConfetti(mobile ? 22 : 40); } },
        { at: 4300, run: () => launchFirework(width * 0.14, height * 0.42, { colors: palette.pink, speed: 3.2 }) },
        { at: 4900, run: () => launchFirework(width * 0.86, height * 0.4, { colors: palette.gold, speed: 3.5 }) },
        { at: 5600, run: () => { emit('finale'); createFloatingHearts(mobile ? 14 : 24); launchFirework(width * 0.5, height * 0.3, { colors: [...palette.gold, ...palette.pink], speed: 4.4, count: mobile ? 82 : 130 }); } }
      ];
    }
    return [
      { at: 0, run: () => { emit('night'); createAmbientMotes(mobile ? 22 : 38); } },
      { at: 850, run: () => { emit('heart'); createHeartParticles(mobile ? 135 : 215); } },
      { at: 2850, run: () => launchFirework(width * 0.2, height * 0.27, { colors: palette.gold, speed: 3.5 }) },
      { at: 3550, run: () => launchFirework(width * 0.8, height * 0.22, { colors: palette.pink, speed: 3.8, count: mobile ? 66 : 96 }) },
      { at: 4300, run: () => { emit('fireworks'); createPetals(mobile ? 15 : 26); } },
      { at: 4850, run: () => launchFirework(width * 0.52, height * 0.18, { colors: palette.rose, willow: true, speed: 3.25, count: mobile ? 72 : 108 }) },
      { at: 5600, run: () => { emit('romance'); createFloatingHearts(mobile ? 9 : 16); createConfetti(mobile ? 20 : 36); } },
      { at: 6200, run: () => emit('message') },
      { at: 6800, run: () => launchFirework(width * 0.12, height * 0.4, { colors: palette.pink, speed: 3.1 }) },
      { at: 7600, run: () => launchFirework(width * 0.88, height * 0.36, { colors: palette.gold, speed: 3.4 }) },
      { at: 8400, run: () => launchFirework(width * 0.34, height * 0.2, { colors: [...palette.gold, ...palette.rose], speed: 3.7 }) },
      { at: 9100, run: () => { emit('finale'); createFloatingHearts(mobile ? 13 : 22); launchFirework(width * 0.68, height * 0.19, { colors: [...palette.pink, ...palette.gold], speed: 4, count: mobile ? 78 : 118 }); } },
      { at: 10200, run: () => { createPetals(mobile ? 12 : 22); createConfetti(mobile ? 16 : 28); } },
      { at: 12000, run: () => launchFirework(width * 0.86, height * 0.18, { colors: [...palette.pink, ...palette.rose], speed: 4.1, count: mobile ? 70 : 105 }) }
    ];
  }

  function updateParticle(particle, delta, now) {
    particle.age += delta * 16.6667;
    if (particle.age >= particle.life || particle.y > height + 90) return false;

    if (particle.type === 'heart-particle') {
      if (particle.age < particle.delay) return true;
      const progress = clamp((particle.age - particle.delay) / particle.duration, 0, 1);
      const eased = 1 - (1 - progress) ** 3;
      const pulse = progress >= 1 ? 1 + Math.sin((particle.age - particle.delay) * 0.008) * 0.028 : 1;
      particle.x = particle.startX + (particle.targetX - particle.startX) * eased;
      particle.y = particle.startY + (particle.targetY - particle.startY) * eased;
      particle.x = particle.centerX + (particle.x - particle.centerX) * pulse;
      particle.y = particle.centerY + (particle.y - particle.centerY) * pulse;
    } else if (particle.type === 'spark') {
      particle.trail.push({ x: particle.x, y: particle.y });
      if (particle.trail.length > 5) particle.trail.shift();
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += particle.gravity * delta;
      particle.vx *= particle.drag ** delta;
      particle.vy *= particle.drag ** delta;
    } else if (particle.type === 'petal') {
      particle.y += particle.vy * delta;
      particle.x += (particle.vx + Math.sin(particle.age * 0.0018 + particle.phase) * particle.sway) * delta;
      particle.rotation += particle.spin * delta;
    } else if (particle.type === 'floating-heart') {
      particle.y += particle.vy * delta;
      particle.x += (particle.vx + Math.sin(particle.age * 0.0014 + particle.phase) * 0.12) * delta;
    } else if (particle.type === 'confetti') {
      particle.y += particle.vy * delta;
      particle.x += (particle.vx + Math.sin(particle.age * 0.002 + particle.phase) * 0.16) * delta;
      particle.rotation += particle.spin * delta;
    } else if (particle.type === 'mote') {
      particle.y += particle.vy * delta;
      particle.x += (particle.vx + Math.sin(particle.age * 0.001 + particle.phase) * 0.05) * delta;
    }
    return true;
  }

  function drawHeartShape(x, y, size, color, alpha, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(size / 16, size / 16);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-12, -3, -8, -12, 0, -7);
    ctx.bezierCurveTo(8, -12, 12, -3, 0, 5);
    ctx.fill();
    ctx.restore();
  }

  function drawParticle(particle) {
    const progress = particle.age / particle.life;
    const alpha = clamp(1 - progress, 0, 1);
    if (particle.type === 'heart-particle') {
      if (particle.age < particle.delay) return;
      const glow = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, particle.size * 5);
      glow.addColorStop(0, particle.color);
      glow.addColorStop(0.25, particle.color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = alpha * 0.7;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.type === 'spark') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = particle.size * 0.72;
      ctx.globalAlpha = alpha * 0.42;
      ctx.beginPath();
      particle.trail.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
      if (particle.sparkle) {
        ctx.globalAlpha = alpha * 0.75;
        ctx.fillStyle = '#fff9e8';
        ctx.fillRect(particle.x - particle.size * 2, particle.y - 0.35, particle.size * 4, 0.7);
        ctx.fillRect(particle.x - 0.35, particle.y - particle.size * 2, 0.7, particle.size * 4);
      }
      ctx.globalCompositeOperation = 'source-over';
    } else if (particle.type === 'flash') {
      const glow = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, particle.size);
      glow.addColorStop(0, 'rgba(255,248,220,.8)');
      glow.addColorStop(0.2, particle.color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = alpha * 0.65;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.type === 'petal') {
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.globalAlpha = alpha * 0.82;
      const gradient = ctx.createLinearGradient(-particle.size, 0, particle.size, 0);
      gradient.addColorStop(0, particle.color);
      gradient.addColorStop(1, '#fff0f3');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(0, -particle.size);
      ctx.bezierCurveTo(particle.size, -particle.size * 0.55, particle.size * 0.75, particle.size * 0.7, 0, particle.size);
      ctx.bezierCurveTo(-particle.size * 0.75, particle.size * 0.7, -particle.size, -particle.size * 0.55, 0, -particle.size);
      ctx.fill();
      ctx.restore();
    } else if (particle.type === 'floating-heart') {
      drawHeartShape(particle.x, particle.y, particle.size, particle.color, alpha * particle.alpha, particle.rotation);
    } else if (particle.type === 'confetti') {
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = particle.color;
      ctx.fillRect(-particle.size / 2, -particle.length / 2, particle.size, particle.length);
      ctx.restore();
    } else if (particle.type === 'mote') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * particle.alpha * (0.65 + Math.sin(particle.age * 0.003 + particle.phase) * 0.35);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (!running || paused) return;
    const elapsed = now - startedAt;
    const delta = clamp((now - lastFrame) / 16.6667, 0.2, 2.4);
    lastFrame = now;

    while (eventIndex < events.length && elapsed >= events[eventIndex].at) {
      events[eventIndex].run();
      eventIndex += 1;
    }

    ctx.clearRect(0, 0, width, height);
    drawStars(now);
    particles = particles.filter(particle => updateParticle(particle, delta, now));
    if (particles.length > 1200) particles.splice(0, particles.length - 1200);
    particles.forEach(drawParticle);

    if (elapsed >= duration + 4500 || (elapsed >= duration && particles.length === 0)) {
      running = false;
      reducedMotion.removeEventListener('change', onMotionPreference);
      particles = [];
      ctx.clearRect(0, 0, width, height);
      emit('complete');
      return;
    }
    animationFrame = requestAnimationFrame(frame);
  }

  function drawReducedHeart() {
    clear();
    makeStars();
    drawStars(performance.now());
    const centerX = width / 2;
    const centerY = height * 0.38;
    const scale = Math.min(width * 0.018, 13);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 150; i += 1) {
      const point = heartPoint((i / 150) * Math.PI * 2, scale, centerX, centerY);
      ctx.globalAlpha = 0.45 + (i % 5) * 0.1;
      ctx.fillStyle = pick([...palette.gold, ...palette.pink, ...palette.rose]);
      ctx.beginPath();
      ctx.arc(point.x, point.y, i % 4 === 0 ? 2.2 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function start(selectedMode = 'grand', { allowMotion = false } = {}) {
    clear();
    resize();
    mode = selectedMode;
    explicitMotionOptIn = allowMotion;
    duration = selectedMode === 'finale' ? 9000 : 14000;
    reducedMotion.removeEventListener('change', onMotionPreference);
    reducedMotion.addEventListener('change', onMotionPreference);
    emit('night');
    if (reducedMotion.matches && !allowMotion) {
      reducedMotion.removeEventListener('change', onMotionPreference);
      drawReducedHeart();
      emit('message');
      emit('complete');
      return;
    }
    makeStars();
    events = buildEvents(selectedMode);
    running = true;
    paused = false;
    startedAt = performance.now();
    lastFrame = startedAt;
    animationFrame = requestAnimationFrame(frame);
  }

  function stop() {
    const wasRunning = running;
    clear();
    if (wasRunning) emit('complete');
  }

  function onMotionPreference() {
    if (!running || explicitMotionOptIn) return;
    if (reducedMotion.matches) {
      drawReducedHeart();
      emit('message');
      emit('complete');
      reducedMotion.removeEventListener('change', onMotionPreference);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) stop();
  });
  window.addEventListener('pagehide', stop);

  window.BirthdayCelebration = {
    start,
    stop,
    getStats: () => ({ running, paused, mode, particles: particles.length, elapsed: running ? performance.now() - startedAt : 0 })
  };
})();
