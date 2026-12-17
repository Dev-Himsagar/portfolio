/* ==========================================================================
   projects.js — project data + the Selected work grid and case-study panel.

   HOW TO ADD A PROJECT
   1. Put a cover image in assets/images/projects/ (16:10 works best, ~1600×1000).
   2. Copy one object in PROJECTS below, give it a unique id and fill it in.
   3. Set placeholder: false so the "Placeholder" tag disappears.
   Projects show in the order they appear here. Categories come from CATEGORIES.
   ========================================================================== */

(function () {
  'use strict';

  /** Filter order. Add a category here if you add a new kind of project. */
  const CATEGORIES = ['UI/UX Design', 'Website Design', 'Email Design', 'Experiments'];

  /**
   * Every field is plain text (it is inserted with textContent, never as HTML).
   * Empty year / role / tools show "To be added" in the case-study panel.
   */
  const PROJECTS = [
    {
      id: 'uiux-case-study',
      placeholder: true,
      title: 'UI/UX case study',
      category: 'UI/UX Design',
      summary: 'Add a one-line summary here: what the product is, the problem you worked on and your part in it.',
      year: '',
      role: '',
      tools: [],
      cover: 'assets/images/projects/placeholder-uiux.svg',
      coverAlt: 'Placeholder illustration of two app screens connected by a user flow',
      sections: [
        { heading: 'Overview', body: 'What was the product, who was it for and what needed to change?' },
        { heading: 'My role', body: 'What you were responsible for, and who you worked with.' },
        { heading: 'Process', body: 'Research, wireframes, iterations and the decisions that shaped the design.' },
        { heading: 'Outcome', body: 'What shipped and what you learned. Only include results you can stand behind.' }
      ],
      link: { label: '', url: '' }
    },
    {
      id: 'website-design',
      placeholder: true,
      title: 'Website design',
      category: 'Website Design',
      summary: 'Add a one-line summary here: the site, who it serves and what the design needed to do.',
      year: '',
      role: '',
      tools: [],
      cover: 'assets/images/projects/placeholder-website.svg',
      coverAlt: 'Placeholder illustration of a website layout in a browser window',
      sections: [
        { heading: 'Overview', body: 'The site, its audience and its main goal.' },
        { heading: 'My role', body: 'Which parts of the design or build you handled.' },
        { heading: 'Process', body: 'Structure, layout and visual decisions, with the reasons behind them.' },
        { heading: 'Outcome', body: 'Where it ended up, with a link if it is live.' }
      ],
      link: { label: '', url: '' }
    },
    {
      id: 'email-design',
      placeholder: true,
      title: 'Email design',
      category: 'Email Design',
      summary: 'Add a one-line summary here: the campaign or template, and what made it work in the inbox.',
      year: '',
      role: '',
      tools: [],
      cover: 'assets/images/projects/placeholder-email.svg',
      coverAlt: 'Placeholder illustration of an email layout with header, image, text and button',
      sections: [
        { heading: 'Overview', body: 'The email or template, and what it needed to achieve.' },
        { heading: 'My role', body: 'Design, production, testing or deliverability work you did.' },
        { heading: 'Process', body: 'Layout, client compatibility, accessibility and rendering checks.' },
        { heading: 'Outcome', body: 'What you learned about designing for the inbox.' }
      ],
      link: { label: '', url: '' }
    },
    {
      id: 'experiment',
      placeholder: true,
      title: 'Experiment',
      category: 'Experiments',
      summary: 'Add a one-line summary here: a side project, prototype or idea you explored and why.',
      year: '',
      role: '',
      tools: [],
      cover: 'assets/images/projects/placeholder-experiment.svg',
      coverAlt: 'Placeholder illustration of a grid with a path traced across it',
      sections: [
        { heading: 'The idea', body: 'What you wanted to try, test or understand.' },
        { heading: 'What I built', body: 'A short description of the prototype, script or design.' },
        { heading: 'What I learned', body: 'What worked, what did not and what you would try next.' }
      ],
      link: { label: '', url: '' }
    }
  ];

  /* ------------------------------------------------------------------------
     Rendering
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  let grid, filterBar, dialog, opener = null;
  let activeCategory = 'All';
  let currentIndex = 0;
  let hooks = { motion: false, lenis: null };

  function visibleProjects() {
    return PROJECTS.filter(p => activeCategory === 'All' || p.category === activeCategory);
  }

  function buildCard(project) {
    const article = el('article', 'project');
    article.dataset.category = project.category;
    article.dataset.id = project.id;

    const button = el('button', 'project-open');
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');

    const media = el('div', 'project-media');
    const img = el('img');
    img.src = project.cover;
    img.alt = project.coverAlt || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 1600;
    img.height = 1000;
    // Graceful fallback if a cover image is missing
    img.addEventListener('error', () => { img.remove(); media.classList.add('is-missing'); }, { once: true });
    media.appendChild(img);

    const meta = el('p', 'project-meta');
    meta.appendChild(el('span', null, project.category));
    if (project.year) meta.appendChild(el('span', null, project.year));
    if (project.placeholder) meta.appendChild(el('span', 'tag', 'Placeholder'));

    const titleWrap = el('h3', 'project-title-wrap');
    titleWrap.appendChild(el('span', 'project-title', project.title));
    titleWrap.appendChild(el('span', 'sr-only', ', open case study'));

    const summary = el('p', 'project-summary', project.summary);

    button.append(media, meta, titleWrap, summary);
    button.addEventListener('click', () => {
      const list = visibleProjects();
      open(list.findIndex(p => p.id === project.id), button);
    });

    article.appendChild(button);
    return article;
  }

  function buildFilters() {
    const counts = PROJECTS.reduce((acc, p) => { acc[p.category] = (acc[p.category] || 0) + 1; return acc; }, {});
    const all = ['All', ...CATEGORIES];
    all.forEach(cat => {
      const count = cat === 'All' ? PROJECTS.length : (counts[cat] || 0);
      const btn = el('button');
      btn.type = 'button';
      btn.dataset.category = cat;
      btn.setAttribute('aria-pressed', String(cat === activeCategory));
      btn.append(el('span', null, cat === 'All' ? 'All work' : cat), el('span', 'count', String(count)));
      btn.addEventListener('click', () => setFilter(cat));
      filterBar.appendChild(btn);
    });
  }

  /** Editorial rhythm: wide / narrow pairs that zig-zag down the page. */
  function applyLayout() {
    const cards = [...grid.querySelectorAll('.project')].filter(c => c.style.display !== 'none');
    cards.forEach((card, i) => {
      const slot = i % 4;
      card.classList.toggle('is-wide', slot === 0 || slot === 3 || cards.length === 1);
      card.classList.toggle('is-narrow', (slot === 1 || slot === 2) && cards.length > 1);
      card.classList.toggle('is-offset', slot === 1 || slot === 3);
    });
  }

  function setFilter(category) {
    if (category === activeCategory) return;
    activeCategory = category;
    filterBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.category === category)));

    const cards = [...grid.querySelectorAll('.project')];
    const canFlip = hooks.motion && window.Flip && window.gsap;
    const state = canFlip ? Flip.getState(cards) : null;

    cards.forEach(card => {
      const show = category === 'All' || card.dataset.category === category;
      card.style.display = show ? '' : 'none';
    });
    applyLayout();

    if (canFlip) {
      Flip.from(state, {
        duration: 0.8,
        ease: 'expo.out',
        absolute: true,
        scale: false,
        onEnter: els => gsap.fromTo(els, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' }),
        onLeave: els => gsap.to(els, { opacity: 0, y: 12, duration: 0.35, ease: 'power2.in' }),
        onComplete: () => window.ScrollTrigger && ScrollTrigger.refresh()
      });
    } else if (window.ScrollTrigger) {
      ScrollTrigger.refresh();
    }
  }

  /* ------------------------------------------------------------------------
     Case-study dialog
     ------------------------------------------------------------------------ */
  function fill(project) {
    $('[data-case="category"]', dialog).textContent = project.placeholder ? `${project.category} (placeholder)` : project.category;
    $('[data-case="title"]', dialog).textContent = project.title;
    $('[data-case="summary"]', dialog).textContent = project.summary;

    const facts = $('[data-case="facts"]', dialog);
    facts.replaceChildren();
    [['Role', project.role], ['Year', project.year], ['Tools', (project.tools || []).join(', ')]].forEach(([k, v]) => {
      const wrap = el('div');
      wrap.append(el('dt', null, k), el('dd', null, v || 'To be added'));
      facts.appendChild(wrap);
    });

    const cover = $('[data-case="cover"]', dialog);
    cover.src = project.cover;
    cover.alt = project.coverAlt || '';

    const body = $('[data-case="sections"]', dialog);
    body.replaceChildren();
    (project.sections || []).forEach(s => {
      const sec = el('section');
      sec.append(el('h3', null, s.heading), el('p', null, s.body));
      body.appendChild(sec);
    });

    const link = $('[data-case="link"]', dialog);
    link.replaceChildren();
    if (project.link && project.link.url) {
      const a = el('a', 'text-link', project.link.label || 'View project');
      a.href = project.link.url;
      a.target = '_blank';
      a.rel = 'noopener';
      link.appendChild(a);
    }
    $('.case-scroll', dialog).scrollTop = 0;
  }

  function open(index, from) {
    const list = visibleProjects();
    if (!list.length || index < 0) return;
    currentIndex = index;
    opener = from || opener;
    fill(list[index]);

    const multiple = list.length > 1;
    dialog.querySelectorAll('[data-case-step]').forEach(b => { b.hidden = !multiple; });

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      if (hooks.lenis) hooks.lenis.stop();
      document.documentElement.style.overflow = 'hidden';
    }
    $('[data-case-close]', dialog).focus();
  }

  function close() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    const finish = () => {
      dialog.classList.remove('is-closing');
      if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open');
      document.documentElement.style.overflow = '';
      if (hooks.lenis) hooks.lenis.start();
      if (opener) opener.focus({ preventScroll: true });
    };
    if (hooks.motion) {
      dialog.classList.add('is-closing');
      dialog.addEventListener('animationend', finish, { once: true });
      setTimeout(() => dialog.classList.contains('is-closing') && finish(), 500); // safety net
    } else {
      finish();
    }
  }

  function step(dir) {
    const list = visibleProjects();
    open((currentIndex + dir + list.length) % list.length);
  }

  function initDialog() {
    dialog = document.getElementById('case-study');
    if (!dialog) return;
    $('[data-case-close]', dialog).addEventListener('click', close);
    dialog.querySelectorAll('[data-case-step]').forEach(b => b.addEventListener('click', () => step(Number(b.dataset.caseStep))));
    // Esc: run the animated close instead of the instant native one
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    // Click on the backdrop closes
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
  }

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */
  window.Projects = {
    data: PROJECTS,
    categories: CATEGORIES,
    init(options = {}) {
      hooks = Object.assign(hooks, options);
      grid = document.querySelector('[data-work-grid]');
      filterBar = document.querySelector('[data-filters]');
      if (!grid || !filterBar) return;

      grid.replaceChildren(...PROJECTS.map(buildCard));
      buildFilters();
      applyLayout();
      initDialog();
    }
  };
})();
