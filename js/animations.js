/* ==========================================================================
   animations.js — all GSAP / ScrollTrigger motion.

   Motion language
   - One orchestrated load sequence: curtain lifts, name settles, the portrait
     is revealed square by square like a chessboard, then the details arrive.
   - Scroll motion only where it explains something: headings reveal by word,
     the About statement lights up as you read, the timeline draws with your
     progress, education bars grow along their years, project images unveil.
   - Pointer motion: the hero name responds to the cursor (width + weight),
     the portrait layers drift in parallax, primary buttons are magnetic and a
     small badge labels project cards.
   - Easing: expo.out for arrivals, power4.inOut for the curtain.
   Everything here is skipped when the visitor prefers reduced motion.
   ========================================================================== */

(function () {
  'use strict';

  const EASE = 'expo.out';
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* Base + hover axes for the hero name (Mona Sans: wdth 75–125, wght 200–900) */
  const NAME = { wdth: 116, wght: 760, hoverWdth: 125, hoverWght: 900, scrollWdth: 82, scrollWght: 520 };

  const Animations = {
    lenis: null,
    introDone: false,

    /* ----------------------------------------------------------------------
       Text splitting helpers (aria handled by the caller: originals stay
       readable because headings keep their text; hero name has an sr-only copy)
       ---------------------------------------------------------------------- */
    splitChars(line) {
      const text = line.textContent;
      line.textContent = '';
      [...text].forEach(char => {
        const span = document.createElement('span');
        span.className = 'ch';
        span.textContent = char;
        line.appendChild(span);
      });
      return [...line.children];
    },

    splitWords(node, wrapClass) {
      const words = node.textContent.trim().split(/\s+/);
      node.textContent = '';
      const inners = [];
      words.forEach((word, i) => {
        if (wrapClass === 'w') {
          const span = document.createElement('span');
          span.className = 'w';
          span.textContent = word;
          node.appendChild(span);
          inners.push(span);
        } else {
          const outer = document.createElement('span');
          outer.className = 'word';
          const inner = document.createElement('span');
          inner.className = 'word-inner';
          inner.textContent = word;
          outer.appendChild(inner);
          node.appendChild(outer);
          inners.push(inner);
        }
        if (i < words.length - 1) node.appendChild(document.createTextNode(' '));
      });
      return inners;
    },

    /* ----------------------------------------------------------------------
       Intro sequence (loader → hero)
       ---------------------------------------------------------------------- */
    intro(onDone) {
      const loader = document.querySelector('.loader');
      const bar = document.querySelector('.loader-bar span');
      const mark = document.querySelector('.loader-mark');
      const chars = document.querySelectorAll('.name .ch');
      const tiles = document.querySelectorAll('.portrait-tiles span');
      const nav = document.querySelector('[data-nav]');
      const details = document.querySelectorAll('.hero-role, .hero-intro > *, .hero-actions, .hero-foot');

      let seen = false;
      try { seen = sessionStorage.getItem('hb-intro') === '1'; sessionStorage.setItem('hb-intro', '1'); } catch (e) { /* storage unavailable */ }

      // Initial states (only ever set here, so no-JS visitors see everything)
      gsap.set(chars, { yPercent: 105, opacity: 0, fontVariationSettings: `'wdth' 75, 'wght' 300` });
      gsap.set(details, { opacity: 0, y: 18 });
      gsap.set(nav, { yPercent: -100 });

      // Wait for the font (so the name is measured correctly), but never too long
      const minWait = new Promise(r => setTimeout(r, seen ? 80 : 520));
      const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      const ready = Promise.race([Promise.all([fonts, minWait]), new Promise(r => setTimeout(r, 2600))]);

      const pre = gsap.timeline();
      if (!seen) {
        pre.to(bar, { scaleX: 0.85, duration: 0.8, ease: 'power2.out' }, 0)
           .fromTo(mark, { fontVariationSettings: `'wdth' 75, 'wght' 300` },
                         { fontVariationSettings: `'wdth' 125, 'wght' 700`, duration: 0.9, ease: 'power3.inOut' }, 0);
      }

      ready.then(() => {
        if (typeof onDone === 'function') onDone('fonts');
        pre.kill();

        const tl = gsap.timeline({
          defaults: { ease: EASE },
          onComplete: () => {
            loader && loader.classList.add('is-done');
            gsap.set(chars, { clearProps: 'transform,opacity' });
            Animations.introDone = true;
            document.querySelector('.portrait-tiles')?.remove();
            if (typeof onDone === 'function') onDone('complete');
          }
        });

        tl.to(bar, { scaleX: 1, duration: seen ? 0.01 : 0.2, ease: 'power2.out' })
          .to(loader, { yPercent: -100, duration: seen ? 0.6 : 0.9, ease: 'power4.inOut' })
          .to(chars, {
            yPercent: 0, opacity: 1,
            fontVariationSettings: `'wdth' ${NAME.wdth}, 'wght' ${NAME.wght}`,
            duration: 1.1, stagger: 0.03
          }, '-=0.5');

        // Chessboard reveal: dark squares clear first, then light squares
        if (tiles.length) {
          const dark = [], light = [];
          tiles.forEach((t, i) => ((Math.floor(i / 8) + (i % 8)) % 2 === 0 ? dark : light).push(t));
          tl.to(dark, { scale: 0, duration: 0.5, ease: 'power3.inOut', stagger: { each: 0.008, from: 'start' } }, '-=1.15')
            .to(light, { scale: 0, duration: 0.5, ease: 'power3.inOut', stagger: { each: 0.008, from: 'end' } }, '-=0.45');
        }

        tl.to(nav, { yPercent: 0, duration: 0.8, clearProps: 'transform' }, '-=0.8')
          .to(details, { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, clearProps: 'transform' }, '-=0.85');
      });
    },

    /* ----------------------------------------------------------------------
       Kinetic hero name: proximity to the cursor widens + thickens letters;
       scrolling the hero away condenses the whole name.
       ---------------------------------------------------------------------- */
    kineticName() {
      const name = document.querySelector('[data-kinetic]');
      if (!name) return;
      const chars = [...name.querySelectorAll('.ch')];
      const hero = document.querySelector('.hero');
      const influence = chars.map(() => 0);
      const target = chars.map(() => 0);
      let centers = [];
      let condense = 0; // 0..1 from scroll
      let raf = null;

      const measure = () => {
        centers = chars.map(c => {
          const r = c.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        });
      };

      const render = () => {
        let moving = false;
        const baseW = NAME.wdth + (NAME.scrollWdth - NAME.wdth) * condense;
        const baseG = NAME.wght + (NAME.scrollWght - NAME.wght) * condense;
        chars.forEach((c, i) => {
          influence[i] += (target[i] - influence[i]) * 0.14;
          if (Math.abs(target[i] - influence[i]) > 0.002) moving = true;
          const w = baseW + (NAME.hoverWdth - baseW) * influence[i];
          const g = baseG + (NAME.hoverWght - baseG) * influence[i];
          c.style.fontVariationSettings = `'wdth' ${w.toFixed(1)}, 'wght' ${g.toFixed(0)}`;
        });
        raf = moving ? requestAnimationFrame(render) : null;
      };
      const kick = () => { if (Animations.introDone && !raf) raf = requestAnimationFrame(render); };

      if (finePointer.matches) {
        hero.addEventListener('pointerenter', measure);
        hero.addEventListener('pointermove', e => {
          if (!centers.length) measure();
          const radius = parseFloat(getComputedStyle(name).fontSize) * 1.5;
          centers.forEach((p, i) => {
            const d = Math.hypot(e.clientX - p.x, (e.clientY - p.y) * 1.4);
            target[i] = Math.max(0, 1 - d / radius) ** 1.6;
          });
          kick();
        });
        hero.addEventListener('pointerleave', () => { target.fill(0); kick(); });
        window.addEventListener('resize', () => { centers = []; });
      }

      ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        onUpdate: self => { condense = self.progress; centers = []; kick(); }
      });

      gsap.to(name, {
        yPercent: 18, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
    },

    /* Portrait: pointer parallax on the art layers + gentle scroll drift */
    portrait() {
      const frame = document.querySelector('.portrait-frame');
      if (!frame) return;
      const layers = [...frame.querySelectorAll('.art-layer')].map(layer => ({
        depth: Number(layer.dataset.depth) || 10,
        x: gsap.quickTo(layer, 'x', { duration: 1.2, ease: 'power3.out' }),
        y: gsap.quickTo(layer, 'y', { duration: 1.2, ease: 'power3.out' })
      }));

      if (finePointer.matches && layers.length) {
        const hero = document.querySelector('.hero');
        hero.addEventListener('pointermove', e => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          layers.forEach(l => { l.x(-nx * l.depth); l.y(-ny * l.depth * 0.6); });
        });
        hero.addEventListener('pointerleave', () => layers.forEach(l => { l.x(0); l.y(0); }));
      }

      gsap.to('.portrait', {
        yPercent: -8, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    },

    /* ----------------------------------------------------------------------
       Scroll reveals
       ---------------------------------------------------------------------- */
    headings() {
      document.querySelectorAll('[data-reveal-lines]').forEach(title => {
        const words = this.splitWords(title);
        const head = title.closest('.section-head, .contact-copy');
        const lede = head && head.querySelector('.section-lede, .contact-lede');
        const tl = gsap.timeline({ scrollTrigger: { trigger: title, start: 'top 88%', once: true } });
        tl.from(words, { yPercent: 110, duration: 1.1, ease: EASE, stagger: 0.07 });
        if (lede) tl.from(lede, { opacity: 0, duration: 1, ease: 'power2.out' }, 0.2);
      });
    },

    statement() {
      const node = document.querySelector('[data-highlight]');
      if (!node) return;
      const words = this.splitWords(node, 'w');
      gsap.set(words, { opacity: 0.2 });
      gsap.to(words, {
        opacity: 1,
        ease: 'none',
        stagger: 0.1,
        scrollTrigger: { trigger: node, start: 'top 78%', end: 'bottom 50%', scrub: 0.6 }
      });
    },

    timeline() {
      document.querySelectorAll('.timeline-progress').forEach(line => {
        gsap.fromTo(line, { scaleY: 0 }, {
          scaleY: 1, ease: 'none',
          scrollTrigger: { trigger: line.parentElement, start: 'top 72%', end: 'bottom 60%', scrub: 0.5 }
        });
      });
    },

    education() {
      const bars = document.querySelectorAll('.edu-bar');
      if (!bars.length) return;
      gsap.from(bars, {
        scaleX: 0, duration: 1.4, ease: EASE, stagger: 0.18,
        scrollTrigger: { trigger: '.edu', start: 'top 75%', once: true }
      });
    },

    workImages() {
      document.querySelectorAll('.project-media').forEach(media => {
        const img = media.querySelector('img');
        const tl = gsap.timeline({ scrollTrigger: { trigger: media, start: 'top 90%', once: true } });
        tl.fromTo(media, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power4.out' });
        if (img) tl.from(img, { scale: 1.25, duration: 1.6, ease: EASE, clearProps: 'transform' }, 0);
      });
    },

    /* ----------------------------------------------------------------------
       Pointer interactions
       ---------------------------------------------------------------------- */
    magnetic() {
      if (!finePointer.matches) return;
      document.querySelectorAll('[data-magnetic]').forEach(btn => {
        const label = btn.querySelector('span');
        const bx = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3.out' });
        const by = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3.out' });
        const lx = label ? gsap.quickTo(label, 'x', { duration: 0.6, ease: 'power3.out' }) : null;
        const ly = label ? gsap.quickTo(label, 'y', { duration: 0.6, ease: 'power3.out' }) : null;
        btn.addEventListener('pointermove', e => {
          const r = btn.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          bx(dx * 0.28); by(dy * 0.38);
          if (lx) { lx(dx * 0.12); ly(dy * 0.16); }
        });
        btn.addEventListener('pointerleave', () => {
          gsap.to(btn, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
          if (label) gsap.to(label, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
        });
      });
    },

    cursor() {
      const badge = document.querySelector('.cursor');
      if (!badge || !finePointer.matches) return;
      document.documentElement.classList.add('has-cursor');
      const x = gsap.quickTo(badge, 'x', { duration: 0.45, ease: 'power3.out' });
      const y = gsap.quickTo(badge, 'y', { duration: 0.45, ease: 'power3.out' });
      let placed = false;
      window.addEventListener('pointermove', e => {
        if (!placed) { gsap.set(badge, { x: e.clientX, y: e.clientY }); placed = true; }
        x(e.clientX); y(e.clientY);
      }, { passive: true });

      const grid = document.querySelector('[data-work-grid]');
      if (!grid) return;
      grid.addEventListener('pointerover', e => {
        badge.classList.toggle('is-active', !!e.target.closest('.project-open'));
      });
      grid.addEventListener('pointerleave', () => badge.classList.remove('is-active'));
      // Hide the badge while the case study is open
      document.getElementById('case-study')?.addEventListener('close', () => badge.classList.remove('is-active'));
      grid.addEventListener('click', () => badge.classList.remove('is-active'));
    },

    /* ----------------------------------------------------------------------
       Entry point (called by main.js)
       ---------------------------------------------------------------------- */
    init({ lenis, motion, onIntro }) {
      const name = document.querySelector('[data-kinetic]');
      if (name) name.querySelectorAll('.name-line').forEach(line => this.splitChars(line));

      // Tiles for the chessboard reveal
      const tileWrap = document.querySelector('.portrait-tiles');
      if (tileWrap && motion) tileWrap.replaceChildren(...Array.from({ length: 64 }, () => document.createElement('span')));

      if (!motion || !window.gsap || !window.ScrollTrigger) {
        // No motion: still wait for the webfont so the name is sized correctly
        const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
        fonts.then(() => { if (typeof onIntro === 'function') { onIntro('fonts'); onIntro('complete'); } });
        return;
      }

      gsap.registerPlugin(ScrollTrigger);
      if (window.Flip) gsap.registerPlugin(Flip);
      this.lenis = lenis;

      this.intro(onIntro);
      this.kineticName();
      this.portrait();
      this.headings();
      this.statement();
      this.timeline();
      this.education();
      this.workImages();
      this.magnetic();
      this.cursor();

      // Recalculate trigger positions once fonts and images settle
      window.addEventListener('load', () => ScrollTrigger.refresh());
    }
  };

  window.Animations = Animations;
})();
