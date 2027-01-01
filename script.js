// Dossier tabs
const tabs = [...document.querySelectorAll('.tab')];

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));
let endTurn;

// Turn the page over the binding: away when moving forward, back in when moving backward
function turnPage(from, to, forward) {
  endTurn?.();
  const page = forward ? from : to;
  const frames = [{ transform: 'perspective(1600px) rotateY(0deg)' }, { transform: 'perspective(1600px) rotateY(-90deg)' }];
  page.classList.add('turning');
  from.classList.add('under');
  const turn = page.animate(forward ? frames : frames.reverse(), { duration: 420, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' });
  endTurn = () => {
    turn.onfinish = null;
    turn.cancel();
    page.classList.remove('turning');
    from.classList.remove('under');
    endTurn = null;
  };
  turn.onfinish = endTurn;
}

function selectTab(tab) {
  const old = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  if (tab === old) return;
  if (!calm) turnPage(panelOf(old), panelOf(tab), tabs.indexOf(tab) > tabs.indexOf(old));
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    panelOf(t).classList.toggle('active', on);
  }
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (e) => {
    const next = {
      ArrowDown: i + 1, ArrowRight: i + 1,
      ArrowUp: i - 1, ArrowLeft: i - 1,
      Home: 0, End: tabs.length - 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const target = tabs[(next + tabs.length) % tabs.length];
    selectTab(target);
    target.focus();
  });
});

// Mobile menu
const menuButton = document.querySelector('.menu-button');
const nav = document.getElementById('site-nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', open);
  menuButton.textContent = open ? 'Close' : 'Menu';
}

menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});

// Header: out of the way when reading down, back when scrolling up
const bar = document.querySelector('.header-bar');
let lastY = scrollY;

addEventListener('scroll', () => {
  if (Math.abs(scrollY - lastY) < 8) return;
  bar.classList.toggle('away', scrollY > lastY && scrollY > 160 && !nav.classList.contains('open'));
  lastY = scrollY;
}, { passive: true });

// Content below the first screen rises in once, in small steps
if (!calm) {
  const watcher = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty('--wait', `${Math.min(i, 5) * 60}ms`);
      e.target.classList.add('in');
      watcher.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('.service, .steps li, .lists > div, .sample .doc, .timeline article, .projects article').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('reveal');
    watcher.observe(el);
  });
}

// Pictures: each one turns like a card while the page scrolls, and tilts toward the pointer
if (!calm) {
  const shots = [...document.querySelectorAll('.shot')].map((el, i) => ({ el, img: el.firstElementChild, side: i % 2 ? -1 : 1, aim: [0, 0], now: null }));
  let frame = 0;

  function turnShots() {
    frame = 0;
    let moving = false;
    for (const shot of shots) {
      if (shot.el.classList.contains('live')) continue; // a 3D scene moves by itself
      const box = shot.el.getBoundingClientRect();
      if (box.bottom < -200 || box.top > innerHeight + 200) { shot.now = null; continue; }
      // -1 leaving at the top, 0 in the middle of the screen, 1 arriving at the bottom
      const pass = Math.max(-1, Math.min(1, (box.top + box.bottom - innerHeight) / (innerHeight + box.height)));
      const far = Math.max(0, Math.abs(pass) - 0.2) / 0.8;
      const goal = [Math.sign(pass) * far * 34 + shot.aim[0], shot.side * pass * 20 + shot.aim[1], 1 - far * 0.1, 50 + pass * 50];
      shot.now = shot.now ? shot.now.map((n, i) => n + (goal[i] - n) * 0.16) : goal;
      if (shot.now.some((n, i) => Math.abs(goal[i] - n) > (i === 2 ? 0.001 : 0.05))) moving = true;
      const [x, y, size, pan] = shot.now;
      shot.el.style.transform = `perspective(900px) rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg) scale(${size.toFixed(3)})`;
      shot.img.style.objectPosition = `50% ${pan.toFixed(1)}%`;
    }
    if (moving) frame = requestAnimationFrame(turnShots);
  }
  const turn = () => { frame ||= requestAnimationFrame(turnShots); };

  if (shots.length) {
    turn();
    addEventListener('scroll', turn, { passive: true });
    addEventListener('resize', turn);
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      for (const shot of shots) {
        const area = shot.el.closest('.service') || shot.el;
        area.addEventListener('pointermove', (e) => {
          const box = area.getBoundingClientRect();
          shot.aim = [(0.5 - (e.clientY - box.top) / box.height) * 16, ((e.clientX - box.left) / box.width - 0.5) * 24];
          turn();
        });
        area.addEventListener('pointerleave', () => { shot.aim = [0, 0]; turn(); });
      }
    }
  }
}

// 3D scenes that play with the scroll: large ones on the Services page, small ones in the homepage list.
// Where 3D cannot run, or motion is not wanted, the photo and the list stay as they are.
const loaders = []; // once one scene is ready the next one loads quietly, so it is there before the visitor is

// `box` is watched, `progress` gives 0 to 1, `slot` is the space to fill, `small` shows the whole scene in it
function playScene({ name, box, parent, slot, small, progress, show, ready, fail }) {
  let scene = null, near = false, started = false, shown = -1, frame = 0;

  const update = () => {
    frame = 0;
    const goal = Math.min(1, Math.max(0, progress()));
    if (goal === shown) return;
    shown = shown < 0 || Math.abs(goal - shown) < 0.0004 ? goal : shown + (goal - shown) * 0.16;
    const step = scene.draw(shown);
    show?.(step);
    if (shown !== goal && near) frame = requestAnimationFrame(update);
  };
  const ask = () => { if (scene && near) frame ||= requestAnimationFrame(update); };
  const measure = () => { if (scene && near) { scene.measure(); shown = -1; ask(); } };

  const load = async () => {
    if (started) return loaders.shift()?.();
    started = true;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    try {
      const { story } = await import('./scene.js');
      parent.append(canvas);
      scene = await story(canvas, slot, name, small);
      ready?.();
      measure();
      requestAnimationFrame(() => canvas.classList.add('ready'));
    } catch {
      canvas.remove();
      fail?.();
    }
    setTimeout(() => loaders.shift()?.(), 200);
  };
  loaders.push(load);
  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near && !started) load();
    else if (near) measure();
    else { cancelAnimationFrame(frame); frame = 0; scene?.rest(); }
  }, { rootMargin: '1400px' }).observe(box);
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', measure);
}

const stories = !calm && innerHeight >= 600 ? [...document.querySelectorAll('.story')] : [];
stories.forEach((section) => section.classList.add('story-on')); // all at once, so links to a section land in the right place
stories.forEach((section) => {
  const track = section.querySelector('.story-track');
  const stageBox = section.querySelector('.story-stage');
  const items = [...section.querySelectorAll('[data-page]')];
  playScene({
    name: section.id, box: track, parent: stageBox, slot: section.querySelector('.story-slot'),
    progress: () => { const at = track.getBoundingClientRect(); return -at.top / (at.height - stageBox.offsetHeight); },
    show: (step) => items.forEach((item) => item.classList.toggle('now', +item.dataset.page === step)),
    fail: () => section.classList.remove('story-on'),
  });
});

if (!calm) {
  document.querySelectorAll('.shot[data-scene]').forEach((shot) => playScene({
    name: shot.dataset.scene, box: shot, parent: shot, slot: shot, small: true,
    // starts low on the screen and is complete a little above the middle
    progress: () => { const at = shot.getBoundingClientRect(); return (0.86 - (at.top + at.height / 2) / innerHeight) / 0.52; },
    ready: () => { shot.classList.add('live'); shot.style.transform = ''; },
  }));
  // get them ready while the visitor reads the top of the page, not in the middle of scrolling
  addEventListener('load', () => setTimeout(() => loaders.shift()?.(), 1200));
}

// Services page: count ticked documents and carry them to the enquiry form
document.querySelectorAll('.detail .ticks').forEach((list) => {
  const section = list.closest('.detail');
  const boxes = [...list.querySelectorAll('input')];
  const names = (ticked) => boxes.filter((b) => b.checked === ticked).map((b) => b.nextElementSibling.textContent);

  list.addEventListener('change', () => {
    const ready = names(true).length;
    section.querySelector('.tally').textContent = ready ? `${ready} of ${boxes.length} ready` : '';
  });
  section.querySelector('.ask').addEventListener('click', () => {
    if (names(true).length) sessionStorage.setItem('documents', JSON.stringify({ id: section.id, ready: names(true), missing: names(false) }));
    else sessionStorage.removeItem('documents');
  });
});

// Enquiry form: opens the visitor's own email or WhatsApp with the message filled in
const form = document.getElementById('enquiry');

if (form) {
  form.noValidate = true;
  const required = [...form.querySelectorAll('[required]')];
  const messages = { Name: 'Please enter your name', Product: 'Please enter the product', Country: 'Please enter the country' };

  const check = (input) => {
    const bad = !input.value.trim();
    let error = input.parentElement.querySelector('.error');
    if (bad && !error) {
      error = document.createElement('span');
      error.className = 'error';
      error.id = `error-${input.name}`;
      error.textContent = messages[input.name];
      input.after(error);
      input.setAttribute('aria-describedby', error.id);
    } else if (!bad) {
      error?.remove();
      input.removeAttribute('aria-describedby');
    }
    input.setAttribute('aria-invalid', bad);
    return !bad;
  };
  required.forEach((input) => input.addEventListener('input', () => input.hasAttribute('aria-invalid') && check(input)));

  // Arriving from a service: choose it, and list the documents ticked there
  const id = new URLSearchParams(location.search).get('service');
  const option = [...form.elements.Service.options].find((o) => o.dataset.id === id);
  if (option) {
    option.selected = true;
    const saved = JSON.parse(sessionStorage.getItem('documents') || 'null');
    if (saved?.id === id) {
      form.elements.Details.value = `Ready: ${saved.ready.join('; ')}${saved.missing.length ? `\nNot ready yet: ${saved.missing.join('; ')}` : ''}`;
      form.elements.Details.rows = 8;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const wrong = required.filter((input) => !check(input));
    if (wrong.length) return wrong[0].focus();

    const lines = [...new FormData(form)]
      .filter(([, value]) => value.trim())
      .map(([name, value]) => `${name}: ${value.trim()}`);
    const text = encodeURIComponent(lines.join('\r\n'));

    if (e.submitter?.value === 'whatsapp') {
      window.open(`https://wa.me/919979450588?text=${text}`, '_blank', 'noopener');
    } else {
      window.location.href = `mailto:patelniraliofficial@gmail.com?subject=${encodeURIComponent('Regulatory support enquiry')}&body=${text}`;
    }
    const note = document.getElementById('form-note');
    note.classList.add('done');
    note.textContent = 'Your message should now be open in your email or WhatsApp. Press send there to finish. If nothing opened, write to patelniraliofficial@gmail.com.';
  });
}

// Markets: one binder is turned to show its cover, the rest show their spines
const binders = [...document.querySelectorAll('.binder')];
binders.forEach((binder) => binder.querySelector('.spine').addEventListener('click', () => {
  binders.forEach((b) => {
    b.classList.toggle('open', b === binder);
    b.querySelector('.spine').setAttribute('aria-expanded', b === binder);
  });
}));

// The 3D molecule loads when it is about to be seen
const moleculeCanvas = document.querySelector('.molecule canvas');
if (moleculeCanvas) {
  const near = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    try {
      const { molecule } = await import('./scene.js');
      molecule(moleculeCanvas);
    } catch {
      moleculeCanvas.closest('figure').remove();
    }
  }, { rootMargin: '400px' });
  near.observe(moleculeCanvas);
}
