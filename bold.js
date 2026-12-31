// Bold homepage only: loose documents gather into the dossier while scrolling.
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

  let pinned, fit, width, height, shown = -1, frame;

  function measure() {
    pinned = innerWidth > 960 && innerHeight >= 640;
    // Smaller laptops start with a smaller spread, so no paper is cut off
    fit = pinned ? Math.min(1, innerHeight / 900, innerWidth / 1440) : 1;
    root.classList.add('gather');
    root.classList.toggle('pinned', pinned);
    width = dossier.offsetWidth;
    height = dossier.offsetHeight;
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
    dossier.style.transform = settle < 0.001 ? '' :
      `perspective(1600px) rotateX(${22 * settle}deg) rotateZ(${-5 * settle}deg) scale(${1 - (1 - 0.68 * fit) * settle})`;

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
  }

  // Follow the scroll position with a little weight, then stop
  function update() {
    cancelAnimationFrame(frame);
    const target = progress();
    if (shown < 0) shown = target;
    shown += (target - shown) * 0.16;
    if (Math.abs(target - shown) < 0.001) shown = target;
    draw(shown);
    if (shown !== target) frame = requestAnimationFrame(update);
  }

  measure();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', measure);
})();
