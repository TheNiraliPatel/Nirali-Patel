// Homepage hero: loose documents and products gather into the dossier while scrolling.
// Without this script, or with reduced motion, the normal homepage is shown.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const root = document.documentElement;
  const ground = document.querySelector('.hero-ground');
  const dossier = document.querySelector('.dossier');
  const papers = [...document.querySelectorAll('.paper')];
  const moduleTabs = [...document.querySelectorAll('.tab')];
  const caption = document.querySelector('.gathered');

  // Where each paper starts, as a share of the dossier's size, with its turn in degrees
  const starts = [
    { x: -0.38, y: -0.80, z: -14, tilt: 18, size: 1.02 },
    { x: 0.05, y: -0.94, z: 6, tilt: -14, size: 0.92 },
    { x: 0.47, y: -0.76, z: 15, tilt: -22, size: 1.08 },
    { x: 0.76, y: -0.04, z: -9, tilt: 20, size: 1 },
    { x: 0.56, y: 0.80, z: -11, tilt: 16, size: 1.04 },
    { x: 0.07, y: 0.92, z: 5, tilt: -12, size: 0.94 },
    { x: -0.42, y: 0.89, z: 10, tilt: -18, size: 0.96 },
  ];

  const clamp = (n) => Math.min(1, Math.max(0, n));
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

  let pinned, fit, width, height, shown = -1, frame, scene;
  const tilt = { x: 0, y: 0, toX: 0, toY: 0 }; // follows the pointer, in degrees

  function measure() {
    pinned = innerWidth > 960 && innerHeight >= 640;
    // Smaller laptops start with a smaller spread, so no paper is cut off
    fit = pinned ? Math.min(1, innerHeight / 900, innerWidth / 1440) : 1;
    root.classList.add('gather');
    root.classList.toggle('pinned', pinned);
    width = dossier.offsetWidth;
    height = dossier.offsetHeight;
    scene?.measure(pinned, fit);
    shown = -1;
    update();
  }

  function progress() {
    if (pinned) return clamp((scrollY - ground.offsetTop + 80) / ((ground.offsetHeight - innerHeight) * 0.9));
    // Stacked layout: starts when the dossier comes into view, never before the first scroll
    const hero = dossier.parentElement;
    const top = hero.getBoundingClientRect().top + scrollY + dossier.offsetTop - hero.offsetTop;
    const start = Math.max(0, top - innerHeight * 0.8);
    const end = Math.max(start + 320, top - innerHeight * 0.2);
    return clamp((scrollY - start) / (end - start));
  }

  function draw(p) {
    const settle = 1 - ease(clamp(p / 0.9));
    const still = settle < 0.001 && !tilt.x && !tilt.y;
    dossier.style.transform = still ? '' :
      `perspective(1600px) rotateX(${22 * settle + tilt.x}deg) rotateY(${tilt.y}deg) rotateZ(${-5 * settle}deg) scale(${1 - (1 - 0.68 * fit) * settle})`;

    const spreadX = pinned ? 1 : 0.6;
    const spreadY = pinned ? 1 : 0.56;
    papers.forEach((paper, i) => {
      const s = starts[i];
      const away = 1 - ease(clamp((p - i * 0.07) / 0.5));
      paper.style.visibility = away < 0.001 ? 'hidden' : 'visible';
      paper.style.transform = `translate(${s.x * spreadX * width * away}px, ${s.y * spreadY * height * away}px) perspective(900px) rotateY(${s.tilt * away}deg) rotateZ(${s.z * away}deg) scale(${1 + (s.size - 1) * away})`;
    });
    moduleTabs.forEach((tab, i) => tab.style.setProperty('--tuck', 1 - ease(clamp((p - 0.3 - i * 0.1) / 0.25))));
    caption.style.opacity = clamp((p - 0.88) / 0.12);
    scene?.draw(p, (tilt.x * Math.PI) / 180, (tilt.y * Math.PI) / 180);
  }

  // Follow the scroll position and the pointer with a little weight, then stop
  const follow = (from, to, rate, near) => (Math.abs(to - from) < near ? to : from + (to - from) * rate);
  function update() {
    cancelAnimationFrame(frame);
    const target = progress();
    shown = shown < 0 ? target : follow(shown, target, 0.16, 0.001);
    tilt.x = follow(tilt.x, tilt.toX, 0.1, 0.01);
    tilt.y = follow(tilt.y, tilt.toY, 0.1, 0.01);
    draw(shown);
    if (shown !== target || tilt.x !== tilt.toX || tilt.y !== tilt.toY) frame = requestAnimationFrame(update);
  }

  measure();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', measure);

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const aim = (x, y) => { tilt.toX = x; tilt.toY = y; cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    ground.addEventListener('pointermove', (e) => pinned && aim((0.5 - e.clientY / innerHeight) * 5, (e.clientX / innerWidth - 0.5) * 8));
    ground.addEventListener('pointerleave', () => aim(0, 0));
  }

  // The 3D products load after the page is ready. If they cannot, the papers still work.
  const load = async () => {
    const canvas = document.createElement('canvas');
    canvas.className = 'products';
    canvas.setAttribute('aria-hidden', 'true');
    try {
      const { hero } = await import('./scene.js');
      dossier.after(canvas);
      scene = hero(canvas, dossier);
      measure();
      requestAnimationFrame(() => canvas.classList.add('ready'));
    } catch {
      scene = null;
      canvas.remove();
    }
  };
  if (document.readyState === 'complete') load();
  else addEventListener('load', load, { once: true });
})();
