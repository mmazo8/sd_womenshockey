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
  const CAP = 0.69;        // cap height of Archivo Black, in em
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
    document.fonts.load('20px "Archivo Black"').then(() => marks.forEach(build));
  }
})();

/* ---- Smooth scroll + animations ---- */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis) {
    const lenis = new Lenis({ anchors: true });
    window.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    // the mobile menu and photo viewer lock the page with overflow: hidden
    new MutationObserver(() => {
      if (document.body.style.overflow === 'hidden') lenis.stop();
      else lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['style'] });
  }

  const $ = (sel) => gsap.utils.toArray(sel).filter((el) => el.getClientRects().length);

  // Fade/slide elements in as they enter the screen
  function reveal(sel, from, stagger) {
    const els = $(sel);
    if (!els.length) return;
    gsap.set(els, Object.assign({ autoAlpha: 0 }, from));
    ScrollTrigger.batch(els, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0,
        duration: 0.9, ease: 'power3.out', stagger: stagger || 0.12,
        clearProps: 'transform,opacity,visibility',
      }),
    });
  }

  /* Hero: headline rises line by line, photo settles, then drifts on scroll */
  if (document.querySelector('.hero')) {
    gsap.timeline({ defaults: { ease: 'power4.out' } })
      .from('.hero__img', { scale: 1.15, duration: 1.8 }, 0)
      .from('.hero__line > span', { yPercent: 110, duration: 1.1, stagger: 0.12 }, 0.1)
      .from('.hero__lead', { autoAlpha: 0, x: -40, duration: 0.9 }, 0.6);
    gsap.to('.hero__img', {
      yPercent: 14, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
    gsap.from('.gallery', {
      x: 160, ease: 'none',
      scrollTrigger: { trigger: '.gallery', start: 'top bottom', end: 'top 45%', scrub: 0.6 },
    });
    gsap.from('.sticker', {
      scale: 0, rotation: -14, duration: 0.8, ease: 'back.out(2)', clearProps: 'transform',
      scrollTrigger: { trigger: '.sticker', start: 'top 92%', once: true },
    });
  }

  /* Background lettering slides in from alternating sides and locks into place */
  document.querySelectorAll('[data-watermark]').forEach((mark) => {
    let anim;
    function slide() {
      if (anim) { anim.scrollTrigger.kill(); anim.kill(); }
      anim = gsap.from(mark.children, {
        xPercent: (i) => (i % 2 ? 45 : -45), ease: 'none', stagger: 0.06,
        scrollTrigger: { trigger: mark, start: 'top bottom', end: 'top 35%', scrub: 0.8 },
      });
    }
    if (mark.classList.contains('is-fitted')) slide();
    mark.addEventListener('watermark:built', slide);
  });

  reveal('.leagues__head h2, .faq__title', { x: -60 });
  reveal('.card', { y: 80 }, 0.15);
  reveal('.hobby__media, .league-hero__media', { x: -80 });
  reveal('.hobby__content > *, .league-hero__content > *, .league-detail__content > *', { y: 36 }, 0.08);
  reveal('.league-detail__media img', { scale: 0.7, rotation: -10 });
  reveal('.photos__item', { y: 60, scale: 0.94 }, 0.07);
  reveal('.faq__item', { y: 40 }, 0.08);
  reveal('.contact__title, .contact-form > *', { y: 24 }, 0.05);
  reveal('.contact__director-group, .contact__instagram', { x: 50 }, 0.12);

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
