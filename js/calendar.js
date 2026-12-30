/* ============================================================
   CALENDAR — draws the events sheet (see js/events.js) as a month grid and a list.
   Used in full on calendar.html, and as "Coming up" on the home page.
   Dates are plain San Diego dates, so they never shift by time zone.
   ============================================================ */
(async function () {
  const TYPES = {
    poway:     { name: 'Poway League',   empty: 'The Poway League plays Tuesdays at 9:15pm, 15 games per season. Dates for the next season are coming.' },
    pickup:    { name: 'UTC Pickup',     empty: 'No pickup dates this month.' },
    clinic:    { name: 'Skills Clinic',  empty: 'The skills clinic is paused for now. The next dates are TBD.' },
    valkyries: { name: 'Valkyries',      empty: 'The Valkyries season starts in late January at Poway: 15 games in 15 weeks, on weekends. Exact dates are coming.' },
    community: { name: 'Women’s Hockey', empty: 'No other women’s hockey events this month.' },
  };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* ---- dates, as 'YYYY-MM-DD' text ---- */
  const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const toText = (d) => d.toISOString().slice(0, 10);
  const addDays = (s, n) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return toText(d); };
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const niceDate = (s) => { const d = toDate(s); return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const niceTime = (t) => {
    const [h, m] = t.split(':').map(Number);
    return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
  };

  /* ---- the Google Sheet ---- */
  function parseCsv(text) {
    const rows = [[]];
    let cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ',') { rows[rows.length - 1].push(cell); cell = ''; }
      else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
      else if (c !== '\r') cell += c;
    }
    rows[rows.length - 1].push(cell);
    return rows;
  }
  /* "Jan 7, 2027", "1/7/2027" or "2027-01-07" to "2027-01-07"; '' if it isn't a date */
  function readDate(s) {
    s = (s || '').trim();
    let y, m, d, x;
    if ((x = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) [, y, m, d] = x;
    else if ((x = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) [, m, d, y] = x;
    else if ((x = s.match(/^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/i))) {
      [, m, d, y] = x;
      m = MONTHS.findIndex((n) => n.slice(0, 3).toLowerCase() === m.toLowerCase()) + 1;
    }
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return '';
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  /* "9:20 PM", "9pm" or "21:20" to "21:20"; '' if it isn't a time */
  function readTime(s) {
    const x = (s || '').trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap])?\.?m?\.?$/i);
    if (!x || (!x[2] && !x[3])) return '';
    let h = Number(x[1]);
    if (x[3]) h = (h % 12) + (x[3].toLowerCase() === 'p' ? 12 : 0);
    return h > 23 ? '' : String(h).padStart(2, '0') + ':' + (x[2] || '00');
  }
  async function readSheet() {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 6000);
    try {
      const res = await fetch('https://docs.google.com/spreadsheets/d/' + EVENTS_SHEET + '/gviz/tq?tqx=out:csv&headers=1&sheet=Events', { signal: stop.signal });
      const [head, ...rows] = parseCsv(await res.text());
      const at = (name) => head.findIndex((h) => h.trim().toLowerCase() === name);
      if (!res.ok || at('calendar') < 0 || at('event') < 0 || at('date') < 0) throw new Error('not the events sheet');
      const plain = (s) => s.trim().toLowerCase().replace(/’/g, "'");
      return rows.map((r) => {
        const get = (name) => (r[at(name)] || '').trim();
        const link = get('link');
        return {
          type: Object.keys(TYPES).find((k) => plain(TYPES[k].name) === plain(get('calendar'))),
          title: get('event'),
          date: readDate(get('date')),
          time: readTime(get('start time')),
          repeat: /week/i.test(get('repeats')) ? 'weekly' : '',
          until: readDate(get('repeat until')),
          skip: get('dates off').split(/[;\n]/).map(readDate).filter(Boolean),
          end: readDate(get('last day')),
          place: get('place'),
          note: get('note'),
          link: /^https?:\/\//i.test(link) ? link : '',
        };
      }).filter((e) => e.type && e.title && e.date);
    } catch (err) {
      console.info('Events sheet not available, using the backup list.');
      return EVENTS;
    } finally {
      clearTimeout(timer);
    }
  }
  const events = await readSheet();

  /* every event that touches the days from..to; weekly ones are repeated */
  function between(from, to, type) {
    const out = [];
    events.forEach((e) => {
      if (!TYPES[e.type] || (type && type !== 'all' && e.type !== type)) return;
      if (e.repeat === 'weekly') {
        let day = e.date;
        if (day < from) day = addDays(day, Math.ceil((toDate(from) - toDate(day)) / 6048e5) * 7);
        for (; day <= to && (!e.until || day <= e.until); day = addDays(day, 7)) {
          if (!(e.skip || []).includes(day)) out.push(Object.assign({}, e, { start: day, finish: day }));
        }
      } else if (e.date <= to && (e.end || e.date) >= from) {
        out.push(Object.assign({}, e, { start: e.date, finish: e.end || e.date }));
      }
    });
    return out.sort((a, b) => (a.start + (a.time || '')).localeCompare(b.start + (b.time || '')));
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  /* one event in a list */
  function row(e) {
    const d = toDate(e.start);
    const li = el('li', 'event event--' + e.type);
    const when = el('p', 'event__date');
    when.append(el('span', 'event__month', MONTHS[d.getUTCMonth()].slice(0, 3)), ' ', el('span', 'event__day', String(d.getUTCDate())));
    const body = el('div', 'event__body');
    body.append(el('h3', 'event__title', e.title));
    const first = e.finish > e.start ? niceDate(e.start) + ' to ' + niceDate(e.finish) : DAYS[d.getUTCDay()];
    body.append(el('p', 'event__meta', [first + (e.time ? ' at ' + niceTime(e.time) : ''), e.place].filter(Boolean).join(' · ')));
    if (e.note) body.append(el('p', 'event__note', e.note));
    const side = el('div', 'event__side');
    side.append(el('span', 'event__type', TYPES[e.type].name));
    if (e.link) {
      const a = el('a', 'event__link', 'Details');
      a.href = e.link;
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', 'Details: ' + e.title + ', ' + niceDate(e.start));
      side.append(a);
    }
    li.append(when, body, side);
    return li;
  }

  const refresh = () => { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); };

  /* ---- Home page: next few events ---- */
  const upcoming = document.getElementById('upcoming-list');
  if (upcoming) {
    between(today, addDays(today, 365)).slice(0, 4).forEach((e) => upcoming.append(row(e)));
    if (!upcoming.children.length) upcoming.closest('section').hidden = true;
  }

  /* ---- Calendar page ---- */
  const grid = document.getElementById('cal-grid');
  if (!grid) return;
  const title = document.getElementById('cal-month');
  const list = document.getElementById('cal-list');
  const listTitle = document.getElementById('cal-list-title');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const asked = new URLSearchParams(location.search).get('show');

  let type = TYPES[asked] ? asked : 'all';
  let year = Number(today.slice(0, 4));
  let month = Number(today.slice(5, 7)) - 1;
  let picked = null;    // a day the visitor tapped

  function draw() {
    const first = toText(new Date(Date.UTC(year, month, 1)));
    const last = toText(new Date(Date.UTC(year, month + 1, 0)));
    const events = between(first, last, type);
    const on = (day) => events.filter((e) => e.start <= day && e.finish >= day);
    title.textContent = MONTHS[month] + ' ' + year;
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === type)));

    // grid, starting on the Sunday on or before the 1st
    grid.textContent = '';
    for (let i = 0; i < toDate(first).getUTCDay(); i++) grid.append(el('div', 'cal__blank'));
    for (let day = first; day <= last; day = addDays(day, 1)) {
      const todays = on(day);
      const cell = el(todays.length ? 'button' : 'div', 'cal__day');
      const num = el('span', 'cal__num', String(Number(day.slice(8))));
      cell.append(num);
      if (day === today) { cell.classList.add('is-today'); cell.setAttribute('aria-current', 'date'); }
      if (day < today) cell.classList.add('is-past');
      if (todays.length) {
        cell.type = 'button';
        cell.dataset.day = day;
        cell.setAttribute('aria-pressed', String(day === picked));
        cell.setAttribute('aria-label', niceDate(day) + ': ' + todays.map((e) => e.title).join(', '));
        todays.forEach((e) => cell.append(el('span', 'cal__event event--' + e.type, e.title)));
      }
      grid.append(cell);
    }

    // list: the tapped day, or what is still to come this month
    const past = last < today;
    const shown = picked ? on(picked) : events.filter((e) => past || e.finish >= today);
    listTitle.textContent = picked ? niceDate(picked) : 'In ' + MONTHS[month];
    list.textContent = '';
    shown.forEach((e) => list.append(row(e)));
    if (!shown.length) {
      const next = between(today > last ? today : addDays(last, 1), addDays(last, 400), type)[0];
      const li = el('li', 'cal__empty');
      li.append(el('p', '', type === 'all' ? 'Nothing else is planned this month.' : TYPES[type].empty));
      if (next) {
        const b = el('button', 'btn btn--primary', 'Next one: ' + niceDate(next.start));
        b.type = 'button';
        b.addEventListener('click', () => { year = Number(next.start.slice(0, 4)); month = Number(next.start.slice(5, 7)) - 1; draw(); title.focus(); });
        li.append(b);
      } else {
        const a = el('a', 'btn btn--primary', 'Ask us about dates');
        const contact = document.querySelector('.site-header__join');
        a.href = contact ? contact.getAttribute('href') : '/contact';
        li.append(a);
      }
      list.append(li);
    }
    refresh();
  }

  function move(n) {
    const d = new Date(Date.UTC(year, month + n, 1));
    year = d.getUTCFullYear();
    month = d.getUTCMonth();
    picked = null;
    draw();
  }

  filters.forEach((b) => b.addEventListener('click', () => {
    type = b.dataset.filter;
    picked = null;
    const url = new URL(location.href);
    if (type === 'all') url.searchParams.delete('show'); else url.searchParams.set('show', type);
    // called this way so Google Analytics doesn't count a filter as another page view
    History.prototype.replaceState.call(history, history.state, '', url);
    draw();
  }));
  document.getElementById('cal-prev').addEventListener('click', () => move(-1));
  document.getElementById('cal-next').addEventListener('click', () => move(1));
  grid.addEventListener('click', (ev) => {
    const cell = ev.target.closest('button[data-day]');
    if (!cell) return;
    picked = picked === cell.dataset.day ? null : cell.dataset.day;
    const day = cell.dataset.day;
    draw();
    grid.querySelector('[data-day="' + day + '"]').focus({ preventScroll: true });
    if (picked && window.innerWidth < 861) {
      const y = listTitle.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.45;
      if (window.lenis) window.lenis.scrollTo(y); else window.scrollTo(0, y);
    }
  });
  draw();
})();
