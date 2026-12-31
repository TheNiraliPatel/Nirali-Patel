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
