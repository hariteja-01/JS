let Lenis;
try {
  Lenis = (await import('lenis')).default;
} catch (error) {
  // Progressive enhancement: native scrolling, chapter progress and every interaction stay available offline.
  Lenis = class NativeScrollFallback {
    constructor() { this.velocity = 0; }
    raf() {}
    resize() {}
    start() {}
    stop() {}
    on() {}
    destroy() {}
    scrollTo(target, options = {}) {
      if (typeof target === 'number') { window.scrollTo({ top: target, behavior: options.immediate ? 'auto' : 'smooth' }); return; }
      const element = typeof target === 'string' ? document.querySelector(target) : target;
      if (!element) return;
      const top = element.getBoundingClientRect().top + window.scrollY - (options.offset || 0);
      window.scrollTo({ top, behavior: options.immediate ? 'auto' : 'smooth' });
    }
  };
  document.documentElement.classList.add('lenis-unavailable');
}

const root = document.documentElement;
const body = document.body;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const sections = [...document.querySelectorAll('main > section')];
const navLinks = [...document.querySelectorAll('.nav-dots a')];
const progressBar = document.querySelector('#progress');
const hero = document.querySelector('#hero');

const state = {
  progress: 0,
  velocity: 0,
  activeSection: 0,
  mouseX: 0,
  mouseY: 0
};

let targetProgress = 0;
let targetVelocity = 0;
let pointerX = 0;
let pointerY = 0;
let frameId = 0;
let lastFrameTime = 0;
let destroyed = false;

const lenis = new Lenis({
  lerp: 0.075,
  smoothWheel: !reducedMotion.matches,
  syncTouch: false,
  autoRaf: false
});

root.classList.add('lenis', 'lenis-smooth');

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function measureProgress() {
  const max = Math.max(1, root.scrollHeight - window.innerHeight);
  targetProgress = clamp(window.scrollY / max, 0, 1);
}

function updateActiveSection() {
  const marker = window.scrollY + window.innerHeight * 0.42;
  let active = 0;
  sections.forEach((section, index) => {
    if (section.offsetTop <= marker) active = index;
  });
  if (active === state.activeSection && navLinks[active]?.classList.contains('active')) return;
  state.activeSection = active;
  navLinks.forEach((link, index) => {
    const current = index === active;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  body.dataset.chapter = String(active + 1).padStart(2, '0');
}

function render(time) {
  if (destroyed) return;
  lenis.raf(time);
  measureProgress();

  const delta = Math.min(80, Math.max(8, time - (lastFrameTime || time - 16.67)));
  lastFrameTime = time;
  const smoothing = reducedMotion.matches ? 1 : 1 - Math.exp(-delta / 125);
  state.progress += (targetProgress - state.progress) * smoothing;
  targetVelocity = lenis.velocity || 0;
  state.velocity += (targetVelocity - state.velocity) * (1 - Math.exp(-delta / 90));
  state.mouseX += (pointerX - state.mouseX) * (1 - Math.exp(-delta / 105));
  state.mouseY += (pointerY - state.mouseY) * (1 - Math.exp(-delta / 105));

  progressBar.style.width = `${state.progress * 100}%`;
  root.style.setProperty('--playhead', state.progress.toFixed(5));
  root.style.setProperty('--pointer-x', `${(state.mouseX * 0.5 + 0.5) * 100}%`);
  root.style.setProperty('--pointer-y', `${(state.mouseY * 0.5 + 0.5) * 100}%`);
  body.style.setProperty('--parallax-x', `${state.mouseX * 5}px`);
  body.style.setProperty('--parallax-y', `${state.mouseY * 4}px`);
  body.style.setProperty('--scroll-shift', reducedMotion.matches ? '0px' : `${Math.min(window.scrollY * 0.025, 28)}px`);
  if (hero) {
    hero.style.setProperty('--pointer-x', `${(state.mouseX * 0.5 + 0.5) * 100}%`);
    hero.style.setProperty('--pointer-y', `${(state.mouseY * 0.5 + 0.5) * 100}%`);
  }

  updateActiveSection();
  window.dispatchEvent(new CustomEvent('playhead:update', { detail: state }));
  frameId = requestAnimationFrame(render);
}

function onPointerMove(event) {
  if (event.pointerType === 'touch') return;
  pointerX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
  pointerY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
}

function onResize() {
  lenis.resize();
  measureProgress();
}

function syncLock() {
  if (body.classList.contains('locked') || body.classList.contains('modal-open')) lenis.stop();
  else lenis.start();
}

function scrollTo(target, options = {}) {
  lenis.scrollTo(target, {
    offset: options.offset || 0,
    duration: reducedMotion.matches ? 0 : 1.25,
    easing: t => 1 - Math.pow(1 - t, 4),
    immediate: reducedMotion.matches
  });
}

lenis.on('scroll', () => {
  measureProgress();
  targetVelocity = lenis.velocity || 0;
});

navLinks.forEach(link => {
  link.addEventListener('click', event => {
    const target = link.getAttribute('href');
    if (!target?.startsWith('#')) return;
    event.preventDefault();
    if (window.location.hash !== target) window.history.pushState({ birthdayChapter: target }, '', target);
    scrollTo(target);
  });
});

window.addEventListener('popstate', () => {
  const target = window.location.hash;
  if (target && document.querySelector(target)) scrollTo(target);
  else scrollTo(0);
});

window.addEventListener('pointermove', onPointerMove, { passive: true });
window.addEventListener('resize', onResize, { passive: true });
new MutationObserver(syncLock).observe(body, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) lenis.stop();
  else syncLock();
});

window.Playhead = {
  state,
  lenis,
  scrollTo,
  destroy() {
    destroyed = true;
    cancelAnimationFrame(frameId);
    lenis.destroy();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
  }
};

syncLock();
measureProgress();
frameId = requestAnimationFrame(render);
window.addEventListener('pagehide', () => window.Playhead.destroy(), { once: true });
