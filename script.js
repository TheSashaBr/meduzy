'use strict';

// Один объект на концерт. date — дата в формате ГГГГ-ММ-ДД,
// city — город, venue — площадка, ticketUrl — адрес билетов или ссылка #ticketscloud:.
const shows = [
  {
    date: '2027-02-07',
    city: 'Волгоград',
    venue: 'Феррум',
    ticketUrl: '#ticketscloud:event=6b2139a95afe408c1f5353f9&token=eyJhbGciOiJIUzI1NiIsImlzcyI6InRpY2tldHNjbG91ZC5ydSIsInR5cCI6IkpXVCJ9.eyJwIjoiNjljMTRiN2NkYjk0OTE5MDEyNjJiZGVmIn0.Vjjc7p13xVgONUwbHpTmN4Fxb4Om2uL0eIIr2S7MsqY&lang=ru'
  }
];

function renderShows(entries) {
  const list = document.createElement('ul');
  list.className = 'shows';
  const dateFormat = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });

  for (const show of entries) {
    if (!show || !show.city || !show.venue || !/^\d{4}-\d{2}-\d{2}$/.test(show.date)) continue;
    const date = new Date(show.date + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== show.date) continue;

    const item = document.createElement('li');
    item.className = 'show';
    const time = document.createElement('time');
    time.dateTime = show.date;
    time.textContent = dateFormat.formatToParts(date)
      .filter(part => part.type !== 'literal')
      .map(part => part.value)
      .join(' ');

    const place = document.createElement('div');
    const city = document.createElement('strong');
    city.textContent = show.city;
    const venue = document.createElement('p');
    venue.textContent = show.venue;
    place.append(city, venue);
    item.append(time, place);

    const url = show.ticketUrl;
    if (typeof url === 'string' && /^(https?:\/\/|#ticketscloud:)/i.test(url)) {
      const tickets = document.createElement('a');
      tickets.className = 'ticket-button';
      tickets.textContent = 'Купить билет';
      tickets.setAttribute('href', url);
      if (url.startsWith('#ticketscloud:')) {
        const params = new URLSearchParams(url.slice('#ticketscloud:'.length));
        tickets.dataset.tcEvent = params.get('event');
        tickets.dataset.tcToken = params.get('token');
        tickets.dataset.tcLang = params.get('lang') || 'ru';
        tickets.addEventListener('click', event => {
          if (window.ticketsCloudWidget) return;
          event.preventDefault();
          location.assign('https://ticketscloud.com/v1/widgets/common?' + params);
        });
      } else {
        tickets.target = '_blank';
        tickets.rel = 'noopener';
      }
      item.append(tickets);
    }
    list.append(item);
  }

  const content = document.getElementById('show-content');
  if (list.childElementCount) {
    content.replaceChildren(list);
  } else {
    const message = document.createElement('p');
    message.className = 'empty-message';
    message.textContent = 'Пока концертов нет.';
    content.replaceChildren(message);
  }
}

renderShows(shows);

if (document.querySelector('[data-tc-event]')) {
  const widget = document.createElement('script');
  widget.src = 'https://ticketscloud.com/static/scripts/widget/tcwidget.js';
  document.head.append(widget);
}

const header = document.querySelector('.masthead');
const burger = document.querySelector('.burger');
const nav = document.getElementById('navigation');
const links = Array.from(nav.querySelectorAll('a'));
const sections = links.map(link => document.querySelector(link.hash));
const hero = document.querySelector('.hero');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  header.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
burger.addEventListener('click', () => setMenu(!header.classList.contains('open')));
header.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || !header.classList.contains('open')) return;
  setMenu(false);
  if (link.hash) {
    const target = document.querySelector(link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({preventScroll: true});
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    burger.focus();
  }
});
document.addEventListener('pointerdown', event => {
  if (!header.contains(event.target) && header.classList.contains('open')) setMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(min-width: 860px)').addEventListener('change', () => setMenu(false));

let frame = 0;
let active = -1;
function updateScroll() {
  frame = 0;
  const y = window.scrollY;
  const offset = header.offsetHeight + 20;
  header.classList.toggle('scrolled', y > 12);
  if (y < hero.offsetHeight || reducedMotion.matches) {
    const shift = reducedMotion.matches ? 0 : Math.max(0, y) * .1;
    hero.style.setProperty('--shift', shift + 'px');
  }
  let index = -1;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= offset) index = i;
  });
  if (y + window.innerHeight >= document.documentElement.scrollHeight - 2) index = sections.length - 1;
  if (index !== active) {
    if (active >= 0) links[active].removeAttribute('aria-current');
    if (index >= 0) links[index].setAttribute('aria-current', 'location');
    active = index;
  }
}
function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(updateScroll);
}
window.addEventListener('scroll', scheduleScroll, {passive: true});
window.addEventListener('resize', scheduleScroll);
reducedMotion.addEventListener('change', scheduleScroll);
updateScroll();

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('arriving');
      revealObserver.unobserve(entry.target);
    }
  }, {threshold: .08});
  document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));
}
