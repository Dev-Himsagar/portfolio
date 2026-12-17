/* ==========================================================================
   main.js — site settings, layout behaviour and interactions.
   Motion lives in animations.js; project data lives in projects.js.
   ========================================================================== */

/* --------------------------------------------------------------------------
   SITE SETTINGS — edit these and every link on the page updates.
   -------------------------------------------------------------------------- */
const CONFIG = {
  // Your real email address. While it contains "example.com" the site shows
  // a "Placeholder" tag and the contact form points visitors to LinkedIn.
  email: 'himsagarbhandari3@gmail.com',

  linkedin: 'https://www.linkedin.com/in/h1msagar/',

  // Your GitHub profile URL. While it contains "your-username" it is tagged
  // as a placeholder.
  github: 'https://github.com/your-username',

  // Path to your portrait, e.g. 'assets/images/portrait.jpg' (4:5 crop works best).
  // Leave empty to show the illustrated placeholder.
  portrait: 'assets/images/portrait.jpg'
};

(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const root = document.documentElement;
  const reduced = root.classList.contains('reduced-motion');
  const motion = !reduced && !!window.gsap && !!window.ScrollTrigger;

  const isEmailPlaceholder = () => !CONFIG.email || /example\.com$/i.test(CONFIG.email);
  const isGithubPlaceholder = () => !CONFIG.github || /your-username/i.test(CONFIG.github);
  const prettyUrl = url => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

  /* ------------------------------------------------------------------------
     Settings → page
     ------------------------------------------------------------------------ */
  function applyConfig() {
    $$('[data-config="email"]').forEach(a => {
      a.href = `mailto:${CONFIG.email}`;
      if (a.closest('.contact-email')) a.textContent = CONFIG.email;
    });
    $$('[data-config="linkedin"]').forEach(a => { a.href = CONFIG.linkedin; });
    $$('[data-config="github"]').forEach(a => {
      a.href = CONFIG.github;
      // Update the visible text in the contact list, keep the icon + sr text
      const textNode = [...a.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (textNode && a.closest('.contact-links')) textNode.textContent = `\n${prettyUrl(CONFIG.github)}\n`;
    });
    $$('[data-email-placeholder]').forEach(t => { t.hidden = !isEmailPlaceholder(); });
    $$('[data-github-placeholder]').forEach(t => { t.hidden = !isGithubPlaceholder(); });

    // Portrait photo (falls back to the illustration if it fails to load)
    const figure = $('[data-portrait]');
    const photo = figure && $('.portrait-photo', figure);
    if (photo && CONFIG.portrait) {
      photo.addEventListener('load', () => { photo.hidden = false; figure.classList.add('has-photo'); }, { once: true });
      photo.addEventListener('error', () => { photo.hidden = true; figure.classList.remove('has-photo'); }, { once: true });
      photo.src = CONFIG.portrait;
    }
  }

  /* Institution logos: set data-logo="path" on .edu-logo. Initials stay if the image fails. */
  function eduLogos() {
    $$('.edu-logo[data-logo]').forEach(box => {
      const src = box.dataset.logo.trim();
      if (!src) return;
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.loading = 'lazy';
      img.onload = () => box.replaceChildren(img);
      img.src = src;
    });
  }

  /* ------------------------------------------------------------------------
     Dates: experience duration + education bars on the year axis
     ------------------------------------------------------------------------ */
  const monthIndex = (ym) => {
    const [y, m] = ym.split('-').map(Number);
    return y * 12 + (m - 1);
  };
  const today = new Date(); // local date
  const nowIndex = today.getFullYear() * 12 + today.getMonth();

  function durations() {
    $$('[data-since]').forEach(node => {
      const months = Math.max(1, nowIndex - monthIndex(node.dataset.since) + 1);
      const years = Math.floor(months / 12);
      const rest = months % 12;
      const parts = [];
      if (years) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
      if (rest) parts.push(`${rest} ${rest === 1 ? 'month' : 'months'}`);
      node.textContent = `${parts.join(' ')} so far`;
    });
  }

  function educationBars() {
    const edu = $('[data-edu]');
    if (!edu) return;
    const axisStart = monthIndex(edu.dataset.axisStart);
    const axisEnd = monthIndex(edu.dataset.axisEnd) + 1;
    const total = axisEnd - axisStart;
    $$('.edu-row', edu).forEach(row => {
      const start = monthIndex(row.dataset.start);
      const end = row.dataset.end ? monthIndex(row.dataset.end) + 1 : Math.min(nowIndex + 1, axisEnd);
      const bar = $('.edu-bar', row);
      if (!bar) return;
      const left = ((start - axisStart) / total) * 100;
      const width = Math.max(1.5, ((end - start) / total) * 100);
      bar.style.setProperty('--start', `${left.toFixed(2)}%`);
      bar.style.setProperty('--span', `${width.toFixed(2)}%`);
    });
  }

  /* Timeline: add the progress line + live node to each entry */
  function timeline() {
    $$('.role-body').forEach(body => {
      const line = document.createElement('span');
      line.className = 'timeline-progress';
      line.setAttribute('aria-hidden', 'true');
      const node = document.createElement('span');
      node.className = 'timeline-node';
      node.setAttribute('aria-hidden', 'true');
      body.prepend(line, node);
    });
  }

  /* ------------------------------------------------------------------------
     Hero: fit the name to its column + rotate the role line
     ------------------------------------------------------------------------ */
  function fitName() {
    const name = $('.name');
    const column = $('.hero-main');
    if (!name || !column) return;
    const lines = $$('.name-line', name);
    // Measure at the base axes (the intro and the cursor change them inline)
    const chars = $$('.ch', name);
    const saved = chars.map(c => c.style.fontVariationSettings);
    chars.forEach(c => { c.style.fontVariationSettings = ''; });
    name.style.setProperty('--name-size', '100px');
    const widest = Math.max(...lines.map(l => l.scrollWidth));
    chars.forEach((c, i) => { c.style.fontVariationSettings = saved[i]; });
    if (!widest) return;
    const available = column.clientWidth;
    // Leave ~6% headroom: letters widen under the cursor
    let size = (available * 0.94 / widest) * 100;
    size = Math.min(size, window.innerHeight * 0.21, 200);
    size = Math.max(size, 40);
    name.style.setProperty('--name-size', `${size.toFixed(1)}px`);
  }

  function roleTicker() {
    const roles = $$('.role-ticker .role');
    if (roles.length < 2 || reduced) return;
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      const current = roles[i];
      i = (i + 1) % roles.length;
      current.classList.remove('is-active');
      current.classList.add('is-leaving');
      roles[i].classList.remove('is-leaving');
      roles[i].classList.add('is-active');
      setTimeout(() => current.classList.remove('is-leaving'), 600);
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     Smooth scrolling (Lenis) + anchor links
     ------------------------------------------------------------------------ */
  let lenis = null;

  function smoothScroll() {
    if (!motion || typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToTarget(hash) {
    const target = hash === '#top' ? 0 : $(hash);
    if (target === null) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: 0, duration: 1.2, easing: t => 1 - Math.pow(1 - t, 4) });
    } else {
      const top = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function anchors() {
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (hash.length < 2) return;
      if (hash !== '#top' && !$(hash)) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(hash);
      // Move keyboard focus for screen-reader and keyboard users
      const target = hash === '#top' ? $('#main') : $(hash);
      if (target) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Navigation: solid after the hero, hides on scroll down, active indicator
     ------------------------------------------------------------------------ */
  const nav = $('[data-nav]');
  const navLinks = $$('[data-nav-link]');
  const indicator = $('.nav-indicator');

  function moveIndicator(link) {
    if (!indicator) return;
    if (!link) { indicator.classList.remove('is-visible'); return; }
    const x = link.offsetLeft + link.offsetWidth / 2 - indicator.offsetWidth / 2;
    indicator.style.transform = `translateX(${x}px)`;
    indicator.classList.add('is-visible');
  }

  function setActive(id) {
    let activeLink = null;
    navLinks.forEach(a => {
      const on = a.dataset.navLink === id;
      if (on) { a.setAttribute('aria-current', 'true'); activeLink = a; }
      else a.removeAttribute('aria-current');
    });
    moveIndicator(activeLink);
  }

  function navigation() {
    // Sections map onto nav items (education → experience, tools → skills)
    const map = { about: 'about', experience: 'experience', education: 'experience', work: 'work', skills: 'skills', tools: 'skills', contact: 'contact' };
    const sections = Object.keys(map).map(id => document.getElementById(id)).filter(Boolean);
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) setActive(map[entry.target.id]); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => navObserver.observe(s));

    const hero = $('.hero');
    const heroObserver = new IntersectionObserver(([entry]) => {
      nav.classList.toggle('is-solid', !entry.isIntersecting);
      if (entry.isIntersecting) setActive(null);
    }, { rootMargin: `-${parseInt(getComputedStyle(root).getPropertyValue('--nav-h'), 10) || 72}px 0px 0px 0px` });
    if (hero) heroObserver.observe(hero);

    // Hide on scroll down, reveal on scroll up; also drives the back-to-top ring
    const toTop = $('[data-to-top]');
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (!root.classList.contains('menu-is-open')) {
        nav.classList.toggle('is-hidden', y > lastY && y > 480);
      }
      if (toTop) toTop.style.setProperty('--scroll', max > 0 ? (y / max).toFixed(3) : 0);
      lastY = y;
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });
    window.addEventListener('resize', () => moveIndicator($('[data-nav-link][aria-current]')));
    onScroll();
  }

  /* Mobile menu */
  const menu = $('#menu');
  const toggle = $('.nav-toggle');

  function openMenu() {
    if (!menu) return;
    menu.hidden = false;
    root.classList.add('menu-is-open');
    nav.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.querySelector('.sr-only').textContent = 'Close menu';
    toggle.querySelector('use').setAttribute('href', '#i-x');
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
    if (motion) {
      gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.7, ease: 'power4.inOut' });
      gsap.fromTo($$('a', menu), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.25 });
    }
    const first = $('a', menu);
    if (first) first.focus({ preventScroll: true });
  }

  function closeMenu() {
    if (!menu || menu.hidden) return;
    const done = () => {
      menu.hidden = true;
      root.classList.remove('menu-is-open');
      nav.classList.remove('menu-open');
    };
    toggle.setAttribute('aria-expanded', 'false');
    toggle.querySelector('.sr-only').textContent = 'Open menu';
    toggle.querySelector('use').setAttribute('href', '#i-menu');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
    if (motion) gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: 0.5, ease: 'power3.inOut', onComplete: done });
    else done();
  }

  function mobileMenu() {
    if (!toggle || !menu) return;
    toggle.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !menu.hidden) { closeMenu(); toggle.focus(); }
    });
    window.matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) closeMenu(); });
  }

  /* ------------------------------------------------------------------------
     Tools marquee: seamless loop, pause on hover/focus, tooltips
     ------------------------------------------------------------------------ */
  function marquees() {
    const rows = $$('[data-marquee]');
    const tip = $('.tool-tip');
    const container = $('.marquees');

    rows.forEach(row => {
      const list = $('.marquee-list', row);
      const track = document.createElement('div');
      track.className = 'marquee-track';
      row.insertBefore(track, list);
      track.appendChild(list);
      row._list = list;
      row._track = track;
    });

    const build = () => {
      if (reduced) return;
      rows.forEach(row => {
        const { _list: list, _track: track } = row;
        $$('.marquee-list[aria-hidden]', track).forEach(c => c.remove());
        const listWidth = list.getBoundingClientRect().width;
        if (!listWidth) return;
        // One "half" must be wider than the row so the loop never shows a gap
        const copiesPerHalf = Math.max(1, Math.ceil(row.clientWidth / listWidth) + 1);
        const total = copiesPerHalf * 2;
        for (let i = 1; i < total; i++) {
          const clone = list.cloneNode(true);
          clone.setAttribute('aria-hidden', 'true');
          $$('[tabindex]', clone).forEach(n => n.setAttribute('tabindex', '-1'));
          track.appendChild(clone);
        }
        const speed = Number(row.dataset.speed) || 40; // px per second
        track.style.setProperty('--dur', `${((listWidth * copiesPerHalf) / speed).toFixed(2)}s`);
      });
    };
    build();
    let lastWidth = window.innerWidth;
    let resizeTimer;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(build, 200);
    });

    // Tooltip
    if (!tip || !container) return;
    const show = tool => {
      const c = container.getBoundingClientRect();
      const r = tool.getBoundingClientRect();
      $('strong', tip).textContent = tool.dataset.name;
      $('span', tip).textContent = tool.dataset.cat || '';
      const half = tip.offsetWidth / 2 + 8;
      const x = Math.min(Math.max(r.left - c.left + r.width / 2, half), c.width - half);
      tip.style.left = `${x}px`;
      tip.style.top = `${r.top - c.top}px`;
      tip.classList.add('is-visible');
    };
    const hide = () => tip.classList.remove('is-visible');

    container.addEventListener('pointerover', e => {
      const tool = e.target.closest('.tool');
      if (tool && e.pointerType !== 'touch') show(tool);
    });
    container.addEventListener('pointerout', e => {
      if (e.target.closest('.tool') && !e.relatedTarget?.closest?.('.tool')) hide();
    });
    container.addEventListener('focusin', e => { const t = e.target.closest('.tool'); if (t) show(t); });
    container.addEventListener('focusout', hide);

    // Touch: tap a logo to see its name; the row pauses briefly
    let tapTimer;
    container.addEventListener('click', e => {
      const tool = e.target.closest('.tool');
      if (!tool) return;
      $$('.tool.is-tapped', container).forEach(t => t.classList.remove('is-tapped'));
      $$('.marquee.is-paused', container).forEach(m => m.classList.remove('is-paused'));
      tool.classList.add('is-tapped');
      tool.closest('.marquee').classList.add('is-paused');
      show(tool);
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => {
        tool.classList.remove('is-tapped');
        tool.closest('.marquee').classList.remove('is-paused');
        hide();
      }, 2200);
    });
  }

  /* ------------------------------------------------------------------------
     Skills filter
     ------------------------------------------------------------------------ */
  function skillsFilter() {
    const group = $('[data-skill-filter]');
    const target = $('.skill-groups');
    if (!group || !target) return;
    group.addEventListener('click', e => {
      const btn = e.target.closest('button[data-level]');
      if (!btn) return;
      $$('button', group).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      if (btn.dataset.level === 'all') target.removeAttribute('data-show');
      else target.dataset.show = btn.dataset.level;
    });
  }

  /* ------------------------------------------------------------------------
     Contact: composer builds a mailto link; copy email button
     ------------------------------------------------------------------------ */
  function contact() {
    const form = $('[data-composer]');
    const status = form && $('.composer-status', form);
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        const subject = $('#c-subject', form).value.trim();
        const message = $('#c-message', form).value.trim();
        if (!message) {
          status.textContent = 'Write a message first, then start the conversation.';
          $('#c-message', form).focus();
          return;
        }
        if (isEmailPlaceholder()) {
          status.replaceChildren(
            document.createTextNode('Email isn’t connected yet. Please reach out on '),
            Object.assign(document.createElement('a'), { href: CONFIG.linkedin, target: '_blank', rel: 'noopener', textContent: 'LinkedIn' }),
            document.createTextNode(' for now.')
          );
          return;
        }
        const params = new URLSearchParams();
        params.set('subject', subject || 'Hello from your portfolio');
        params.set('body', message);
        const href = `mailto:${CONFIG.email}?${params.toString().replace(/\+/g, '%20')}`;
        window.location.href = href;
        status.textContent = `Your email app should open with this message. If it doesn’t, write to ${CONFIG.email}.`;
      });
    }

    const copyBtn = $('[data-copy-email]');
    if (copyBtn) {
      const label = $('span', copyBtn);
      const icon = $('use', copyBtn);
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(CONFIG.email);
          label.textContent = 'Copied';
          icon.setAttribute('href', '#i-check');
        } catch (err) {
          label.textContent = 'Select the address to copy it';
        }
        setTimeout(() => { label.textContent = 'Copy'; icon.setAttribute('href', '#i-copy'); }, 2200);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function boot() {
    fitName();
    applyConfig();
    eduLogos();
    durations();
    educationBars();
    timeline();
    $$('[data-year]').forEach(n => { n.textContent = String(today.getFullYear()); });

    smoothScroll();
    anchors();
    navigation();
    mobileMenu();
    skillsFilter();
    contact();

    if (window.Projects) window.Projects.init({ motion, lenis });

    if (window.Animations) {
      window.Animations.init({
        lenis,
        motion,
        onIntro: phase => {
          if (phase === 'fonts') { fitName(); marquees(); }
          if (phase === 'complete') roleTicker();
        }
      });
    } else {
      fitName(); marquees(); roleTicker();
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { fitName(); if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 150);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
