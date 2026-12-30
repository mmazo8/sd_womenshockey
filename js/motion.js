/* ============================================================
   MOTION — background lettering, smooth scroll, scroll animations
   Uses GSAP + ScrollTrigger and Lenis (local copies in js/vendor/).
   The page is complete without this file: it only adds movement.
   Visitors who ask their device for reduced motion get none of it.
   ============================================================ */

/* ---- Giant background text: every line is stretched to the full
        width, and the lines together fill the section's height ---- */
(function () {
  const LINES = ['San Diego', 'Women’s', 'Hockey'];
  const CAP = 0.69;        // cap height of the heading font, in em
  const marks = document.querySelectorAll('[data-watermark]');

  function build(el) {
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (!W || !H) return;
    // tall, narrow sections (phones) repeat the phrase
    const repeats = Math.max(1, Math.round(H / W));
    const total = repeats * LINES.length;

    if (el.children.length !== total) {
      el.textContent = '';
      for (let i = 0; i < total; i++) {
        const row = document.createElement('span');
        row.className = 'watermark__row';
        const text = document.createElement('span');
        text.className = 'watermark__text';
        text.textContent = LINES[i % LINES.length];
        row.appendChild(text);
        el.appendChild(row);
      }
      el.classList.add('is-fitted');
      el.dispatchEvent(new CustomEvent('watermark:built'));
    }

    const rowH = H / total;
    el.style.setProperty('--row-h', rowH + 'px');
    el.style.setProperty('--row-fs', (rowH * 0.9) / CAP + 'px');
    const texts = [...el.querySelectorAll('.watermark__text')];
    texts.map((t) => t.offsetWidth).forEach((w, i) => {
      texts[i].style.transform = 'scaleX(' + (W * 0.985) / w + ')';
    });
  }

  marks.forEach((el) => {
    build(el);
    new ResizeObserver(() => build(el)).observe(el);
  });
  // measure again once the heading font has loaded
  if (document.fonts) {
    document.fonts.load('italic 900 20px Archivo').then(() => marks.forEach(build));
  }
})();

/* ---- Smooth scroll + animations ---- */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  // phones resize the page when the address bar hides; don't jump when they do
  ScrollTrigger.config({ ignoreMobileResize: true });
  // switches on the pinned layouts in landing.css
  document.documentElement.classList.add('has-motion');

  if (window.Lenis) {
    const lenis = new Lenis();   // touch screens keep their own native scrolling
    window.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    // the phone menu and photo viewer lock the page with overflow: hidden
    new MutationObserver(() => {
      if (document.body.style.overflow === 'hidden') lenis.stop();
      else lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['style'] });
    // links to a section on this page (Lenis leaves room for the header: scroll-padding-top in base.css)
    document.querySelectorAll('a[href*="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const url = new URL(a.href);
      const target = url.hash.length > 1 && document.getElementById(url.hash.slice(1));
      if (url.pathname !== location.pathname || !target || a.classList.contains('skip-link')) return;
      e.preventDefault();
      history.pushState(null, '', url.hash);
      requestAnimationFrame(() => {
        lenis.start();
        lenis.scrollTo(target, { duration: 1.4 });
      });
    }));
  }

  const has = (sel) => document.querySelector(sel);
  const $ = (sel) => gsap.utils.toArray(sel).filter((el) => el.getClientRects().length);
  const mm = gsap.matchMedia();

  // Slide elements in as they enter the screen.
  // Only opacity is used to hide them, so the Tab key still reaches everything.
  function reveal(sel, from, stagger) {
    const els = $(sel);
    if (!els.length) return;
    gsap.set(els, Object.assign({ opacity: 0 }, from));
    ScrollTrigger.batch(els, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        opacity: 1, x: 0, y: 0, scale: 1,
        duration: 0.9, ease: 'power3.out', stagger: stagger || 0.1,
        clearProps: 'transform,opacity',
      }),
    });
  }

  // Photos are always visible: they only float up a little as the page scrolls.
  function drift(sel, from, to) {
    $(sel).forEach((el) => {
      const size = window.innerWidth > 860 ? 1 : 0.4;   // phones have less room around photos
      gsap.fromTo(el, { y: from * size }, {
        y: to * size, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      });
    });
  }

  /* Hero: headline skates in line by line, photo wipes open, then drifts */
  if (has('.hero')) {
    gsap.timeline({ defaults: { ease: 'power4.out' } })
      .from('.hero__photo', { clipPath: 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)', duration: 1.2, ease: 'power4.inOut', clearProps: 'clipPath' }, 0)
      .from('.hero__img', { scale: 1.25, duration: 1.8 }, 0.1)
      .from('.hero__title .line > span', { yPercent: 115, duration: 1, stagger: 0.1 }, 0.25)
      .from('.hero__lead', { autoAlpha: 0, x: -40, duration: 0.8 }, 0.75);
    gsap.to('.hero__img', {
      yPercent: 12, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
  }

  /* On the ice: words change at center ice, photos pass */
  if (has('.ice')) {
    const words = gsap.utils.toArray('.ice__word');
    const photos = gsap.utils.toArray('.ice__photo');
    gsap.set(words, { xPercent: -50, yPercent: -50 });

    const scene = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.ice', start: 'top top', end: 'bottom bottom', scrub: 0.5 },
    });
    words.forEach((word, i) => {
      if (i) scene.fromTo(word, { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 0.5 }, i * 2 - 0.1);
      if (i < words.length - 1) scene.to(word, { autoAlpha: 0, y: -90, duration: 0.5 }, i * 2 + 1.4);
    });
    scene.to({}, { duration: 0.8 });

    // have the photos ready before they are needed, so none stalls the scroll
    ScrollTrigger.create({
      trigger: '.ice', start: 'top 250%', once: true,
      onEnter: () => document.querySelectorAll('.ice img').forEach((img) => { img.loading = 'eager'; img.decode().catch(() => {}); }),
    });

    // the camera settles onto center ice, then keeps drifting in
    gsap.fromTo('.ice__surface', { scale: 1.18 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.ice', start: 'top bottom', end: 'bottom bottom', scrub: 0.5 },
    });

    // desktop: photos float up at different speeds
    mm.add('(min-width: 861px)', () => {
      const starts = [0, 0.09, 0.2, 0.27, 0.4, 0.47, 0.56, 0.64];
      const span = [0.42, 0.34, 0.46, 0.38, 0.44, 0.34, 0.44, 0.36];
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '.ice', start: 'top 60%', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
      });
      photos.forEach((p, i) => tl.fromTo(p,
        { y: () => window.innerHeight * 1.05 },
        { y: () => -p.offsetHeight - 20, duration: span[i] }, starts[i]));
    });
    // phones: top row slides left, bottom row slides right
    mm.add('(max-width: 860px)', () => {
      photos.forEach((p, i) => {
        const lane = Math.floor(i / 2);
        const step = window.innerWidth * 0.68;
        const from = i % 2 ? (lane - 3) * step + window.innerWidth * 0.3 : lane * step + window.innerWidth * 0.2;
        gsap.fromTo(p, { x: from }, {
          x: from + (i % 2 ? 1 : -1) * step * 2, ease: 'none',
          scrollTrigger: { trigger: '.ice', start: 'top bottom', end: 'bottom top', scrub: 0.4 },
        });
      });
    });
  }

  /* Teams: a covered card sinks back as the next one slides over it */
  const teams = gsap.utils.toArray('.team');
  teams.slice(0, -1).forEach((card, i) => {
    gsap.to(card, {
      scale: 0.93 + i * 0.03, transformOrigin: 'center top', ease: 'none',
      scrollTrigger: { trigger: teams[i + 1], start: 'top bottom', end: 'top 15%', scrub: true },
    });
  });

  /* New players: the photo opens from the middle until it fills the screen */
  if (has('.hobby')) {
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.hobby', start: 'top 60%', end: 'bottom bottom', scrub: 0.4 },
    })
      .fromTo('.hobby__media', { clipPath: 'polygon(28% 30%, 78% 30%, 72% 70%, 22% 70%)' },
        { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 1, ease: 'power1.inOut' }, 0)
      .fromTo('.hobby__media img', { scale: 1.3 }, { scale: 1, duration: 1.1 }, 0)
      .fromTo('.hobby__media', { '--shade': 0 }, { '--shade': 1, duration: 0.3 }, 0.75)
      .fromTo('.hobby__content > *', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.05 }, 0.8);
  }

  /* Background lettering drifts a little as its section scrolls in */
  document.querySelectorAll('[data-watermark]').forEach((mark) => {
    let anim;
    function slide() {
      if (anim) { anim.scrollTrigger.kill(); anim.kill(); }
      anim = gsap.from(mark.children, {
        xPercent: (i) => (i % 2 ? 3 : -3), ease: 'none',
        scrollTrigger: { trigger: mark.parentElement.closest('section'), start: 'top bottom', end: 'top 30%', scrub: 0.6 },
      });
    }
    if (mark.classList.contains('is-fitted')) slide();
    mark.addEventListener('watermark:built', slide);
  });

  reveal('.tile__label', { y: 50, scale: 0.8 }, 0.12);
  reveal('.teams__title, .upcoming__title, .gear__title, .cal-head__title, .faq__title, .league-detail__title, .options__title, .tiles__title', { x: -70 });
  reveal('.league-detail__content > :not(.league-detail__title):not(.facts), .fact', { y: 36 }, 0.07);
  reveal('.option', { y: 50 });
  reveal('.upcoming .event', { y: 40 }, 0.08);
  drift('.gear__media', 40, -40);
  if (document.querySelector('.valk-hero')) {
    gsap.from('.valk-hero__title', { yPercent: 40, opacity: 0, duration: 0.9, ease: 'power3.out' });
    gsap.from('.valk-hero .jersey', { yPercent: 110, duration: 1.1, stagger: 0.15, delay: 0.15, ease: 'power3.out' });
    gsap.fromTo('.valk-team__photo', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.valk-team', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }
  drift('.league-detail__media img:not(.league-detail__photo)', 20, -20);
  drift('.league-detail__photo', 60, -20);
  reveal('.valk-about__title', { x: -70 });
  reveal('.photos__item', { y: 60 }, 0.06);
  reveal('.faq__item', { y: 30 }, 0.06);
  reveal('.contact__title', { x: -70 });
  reveal('.contact__directors', { x: 50 });

  // open/close of a question, or late images, change the page height
  document.querySelectorAll('details').forEach((d) => d.addEventListener('toggle', () => ScrollTrigger.refresh()));
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
