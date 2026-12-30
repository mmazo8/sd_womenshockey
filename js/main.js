/* Page addresses have no .html on the live and staging sites (see the script in each page's head).
   Live Server and other local previews only know the .html names. */
if (!/(^|\.)(sdwomenshockey\.com|pages\.dev)$/.test(location.hostname)) {
  document.querySelectorAll('a[href^="/"]').forEach((a) => {
    a.setAttribute('href', a.getAttribute('href').replace(/^\/([a-z]+)(?=[?#]|$)/, '/$1.html'));
  });
}

/* Offers with a last day: <section data-until="2027-06-30"> disappears after it */
(function () {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  document.querySelectorAll('[data-until]').forEach((el) => { if (el.dataset.until < today) el.remove(); });

  document.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = 'Copied';
    } catch (err) {
      btn.textContent = btn.dataset.copy;   // copying isn't allowed here
    }
    btn.setAttribute('aria-label', btn.textContent);
    setTimeout(() => { btn.textContent = 'Copy'; btn.setAttribute('aria-label', 'Copy code ' + btn.dataset.copy); }, 2500);
  }));
})();

/* Mobile navigation toggle */
(function () {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.dataset.open = open;
    toggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  toggle.addEventListener('click', () => {
    setOpen(nav.dataset.open !== 'true');
  });

  // the full-screen menu only exists on phones
  window.matchMedia('(min-width: 1080px)').addEventListener('change', () => setOpen(false));

  // Close on link click or Escape
  nav.querySelectorAll('.nav__link, .nav__sublink').forEach((link) =>
    link.addEventListener('click', () => setOpen(false))
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.dataset.open === 'true') { setOpen(false); toggle.focus(); }
  });
})();

/* Leagues dropdown: hover opens it (css); the arrow button does for touch and keyboard */
(function () {
  const item = document.querySelector('.nav__item');
  if (!item) return;
  const more = item.querySelector('.nav__more');
  const setOpen = (open) => more.setAttribute('aria-expanded', String(open));

  more.addEventListener('click', () => setOpen(more.getAttribute('aria-expanded') !== 'true'));
  // choosing a league closes the list, even while the mouse is still over it
  item.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { setOpen(false); item.classList.add('is-shut'); }));
  item.addEventListener('mouseleave', () => item.classList.remove('is-shut'));
  item.addEventListener('focusout', (e) => { if (!item.contains(e.relatedTarget)) setOpen(false); });
  document.addEventListener('click', (e) => { if (!item.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (more.getAttribute('aria-expanded') === 'true') { setOpen(false); more.focus(); }
    item.classList.add('is-shut');
  });
})();

/* ============================================================
   GALLERY — photos + videos, grid build + lightbox
   ============================================================
   To add or remove media: edit the GALLERY_ITEMS list below.
   - Put files in: assets/gallery/  (resize to ~1600px wide and save as .webp so the page stays fast)
   - Images: give "src". Videos: give "src" + "poster" (a thumbnail image).
   - "alt" is used for the thumbnail label and the lightbox caption.
   File type is detected from the extension (.mp4/.webm/.ogg/.mov = video).
*/
const GALLERY_ITEMS = [
  { src: 'assets/gallery/photo-1.webp',  alt: 'A team in yellow jerseys posing for a photo on the ice.' },
  { src: 'assets/gallery/photo-2.webp',  alt: 'Two teams in green and yellow jerseys posing together on the ice with a dog.' },
  { src: 'assets/gallery/photo-3.webp',  alt: 'Two teams in green and blue jerseys posing together on the ice.' },
  { src: 'assets/gallery/photo-14.webp', alt: 'Goalden Girls players in chef, hot dog, shark and banana costumes goofing around on the ice at Poway.', tall: true },
  { src: 'assets/gallery/photo-11.webp',   alt: 'Teammates in green jerseys posing with their goalie.', poster: 'assets/gallery/clip-1.jpg' },
  { src: 'assets/gallery/photo-4.webp',  alt: 'Players in green and blue jerseys gathered for a group photo.' },
  { src: 'assets/gallery/photo-5.webp',  alt: 'Players skating up the ice during a game.', tall: true },
  { src: 'assets/gallery/photo-15.webp', alt: 'Teammates smiling around a long table at dinner.' },
  { src: 'assets/gallery/photo-6.webp',  alt: 'Two goalies hugging on the ice after a game.' },
  { src: 'assets/gallery/photo-12.webp',   alt: 'Two teams in green and yellow jerseys together for a group photo.', poster: 'assets/gallery/clip-2.jpg' },
  { src: 'assets/gallery/photo-7.webp',  alt: 'A goalie dropping to block the puck in front of the net.' },
  { src: 'assets/gallery/photo-13.webp', alt: 'Players in costume, including a banana, a witch and a ghost, posing at the UTC ice rink.', tall: true },
  { src: 'assets/gallery/photo-8.webp',  alt: 'The team posing for a group photo on the ice in festive jerseys.' },
  { src: 'assets/gallery/photo-9.webp',  alt: 'Players battling for the puck along the boards as a referee looks on.' },
  { src: 'assets/gallery/photo-10.webp', alt: 'Players from both teams bumping gloves on the ice after a game.' },
];

(function () {
  const grid = document.getElementById('gallery-grid');
  const lightbox = document.getElementById('lightbox');
  if (!grid || !lightbox) return;

  const VIDEO_RE = /\.(mp4|webm|ogg|mov)$/i;
  const isVideo = (item) => VIDEO_RE.test(item.src);

  const imgEl = lightbox.querySelector('.lightbox__img');
  const videoEl = lightbox.querySelector('.lightbox__video');
  const captionEl = lightbox.querySelector('.lightbox__caption');
  const closeBtn = lightbox.querySelector('.lightbox__close');
  const prevBtn = lightbox.querySelector('.lightbox__nav--prev');
  const nextBtn = lightbox.querySelector('.lightbox__nav--next');

  // ---- Build the grid from GALLERY_ITEMS ----
  GALLERY_ITEMS.forEach((item, i) => {
    const li = document.createElement('li');
    li.className = item.tall ? 'photos__item photos__item--tall' : 'photos__item';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'photos__btn';
    const video = isVideo(item);
    btn.setAttribute('aria-label', (video ? 'Play video: ' : 'View photo: ') + item.alt);

    const thumb = document.createElement('img');
    thumb.loading = 'lazy';
    thumb.src = video ? (item.poster || '') : item.src;
    thumb.alt = item.alt;
    btn.appendChild(thumb);

    if (video) {
      btn.classList.add('photos__btn--video');
      const badge = document.createElement('span');
      badge.className = 'photos__play';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = '▶';
      btn.appendChild(badge);
    }

    btn.addEventListener('click', () => open(i));
    li.appendChild(btn);
    grid.appendChild(li);
  });

  // ---- Lightbox ----
  let current = 0;
  let lastFocused = null;

  function show(i) {
    current = (i + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[current];
    videoEl.pause();
    if (isVideo(item)) {
      imgEl.hidden = true;
      imgEl.removeAttribute('src');
      videoEl.hidden = false;
      videoEl.src = item.src;
      if (item.poster) videoEl.poster = item.poster;
    } else {
      videoEl.hidden = true;
      videoEl.removeAttribute('src');
      videoEl.load();
      imgEl.hidden = false;
      imgEl.src = item.src;
      imgEl.alt = item.alt;
    }
    captionEl.textContent = item.alt;
  }

  function open(i) {
    lastFocused = document.activeElement;
    show(i);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function close() {
    videoEl.pause();
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => show(current - 1));
  nextBtn.addEventListener('click', () => show(current + 1));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) close(); });

  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'ArrowRight') show(current + 1);
  });
})();

/* Contact form: links such as /contact?for=poway tick the matching boxes */
const JOIN_FOR = (function () {
  const boxes = { poway: 'Poway League', utc: 'UTC Pick Up Hockey', skills: 'Learn to Play & Skills', learn: 'Learn to Play & Skills' };
  const asked = new URLSearchParams(location.search).get('for');
  if (asked !== 'valkyries' && !Object.hasOwn(boxes, asked || '')) return 'general';
  document.querySelectorAll('.contact-form input').forEach((input) => {
    if (input.name === 'interests[]' && input.value === boxes[asked]) input.checked = true;
    if (asked === 'valkyries' && input.name === 'interested_in_valkyries' && input.value === 'Yes') input.checked = true;
  });
  return asked;
})();

/* ============================================================
   GOOGLE ANALYTICS EVENTS
   Page views, scrolling and clicks to other sites are recorded by Google already.
   Never send names, email addresses or form answers from here.

   generate_lead    contact form sent         league: page the visitor came from
   join_click       a link to the form        league, placement: header, footer or page
   email_click      an email link             placement
   calendar_filter  a calendar filter         league
   copy_code        rental code copied
   faq_open         a question opened         question
   ============================================================ */
(function () {
  const track = (name, details) => { if (typeof gtag === 'function') gtag('event', name, details || {}); };
  const placeOf = (el) => (el.closest('.site-header') ? 'header' : el.closest('.site-footer') ? 'footer' : 'page');

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (link && link.protocol === 'mailto:') track('email_click', { placement: placeOf(link) });
    else if (link && /^\/contact(\.html)?$/.test(link.pathname) && link.host === location.host) {
      track('join_click', { league: new URLSearchParams(link.search).get('for') || 'general', placement: placeOf(link) });
    }
    const filter = e.target.closest('[data-filter]');
    if (filter) track('calendar_filter', { league: filter.dataset.filter });
    if (e.target.closest('[data-copy]')) track('copy_code');
    const question = e.target.closest('.faq__question');
    if (question && !question.parentElement.open) track('faq_open', { question: question.textContent.trim().slice(0, 100) });
  });
  document.querySelectorAll('.contact-form').forEach((form) => form.addEventListener('submit', () => track('generate_lead', { league: JOIN_FOR })));
})();

/* Footer year */
(function () {
  const el = document.getElementById('year');
  if (el) el.textContent = new Date().getFullYear();
})();
