// Everything below the hero: nav border, panels that play in turn, bento tiles, and the "try the rules" box.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];

  // Sticky nav border once the page scrolls.
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Bento tiles: a soft spotlight follows the pointer.
  $('.feats').addEventListener('pointermove', (e) => {
    const card = e.target.closest('.feat');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });

  if (!reduced) {
    // Tiles and cells play under a mouse. Without hover, the one crossing the middle of the screen plays.
    const lit = $$('.feat, .mode');
    lit.forEach((el) => {
      el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') el.classList.add('play'); });
      el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') el.classList.remove('play'); });
    });
    if (matchMedia('(hover: none)').matches) {
      const io = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.classList.toggle('play', isIntersecting)), { rootMargin: '-45% 0px -45% 0px' });
      lit.forEach((el) => io.observe(el));
    } else {
      // The first time "What it does" comes into view, its three cells play once, left to right.
      new IntersectionObserver(([e], io) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        $$('.mode').forEach((el, n) => setTimeout(() => { el.classList.add('play'); setTimeout(() => { if (!el.matches(':hover')) el.classList.remove('play'); }, 3500); }, n * 1500));
      }, { threshold: .5 }).observe($('.modes'));
    }

    // Steps play by themselves, one after another, while they're on screen.
    // Side by side they take turns; stacked on a phone, the one in view plays.
    const stepsEl = $('.steps'), steps = $$('.step'), stacked = matchMedia('(max-width: 900px)');
    let turn = 0, timer = null;
    const play = (s) => {
      steps.forEach((el) => el.classList.remove('play'));
      void s.offsetWidth; // restart the animation even if it's the same card
      s.classList.add('play');
    };
    const next = () => { play(steps[turn]); turn = (turn + 1) % steps.length; timer = setTimeout(next, 3600); };
    const stop = () => { clearTimeout(timer); timer = null; steps.forEach((el) => el.classList.remove('play')); };
    new IntersectionObserver(([e]) => {
      if (stacked.matches) return;
      if (e.isIntersecting) { if (!timer) next(); } else stop();
    }, { threshold: .4 }).observe(stepsEl);
    const stepIo = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
      if (!stacked.matches) return;
      if (isIntersecting) play(target); else target.classList.remove('play');
    }), { threshold: .6 });
    steps.forEach((el) => stepIo.observe(el));
    stacked.addEventListener('change', () => { stop(); turn = 0; });

    // The matching diagram loops while on screen.
    const match = $('#match-panel');
    new IntersectionObserver(([e]) => match.classList.toggle('play', e.isIntersecting), { threshold: .3 }).observe(match.querySelector('.panel-art'));
  }

  // ---------------------------------------------------------------- try the rules
  const box = $('#t-in'), out = $('#t-out'), body = out.parentElement, verdict = $('#t-verdict'), chips = $$('.t-ex button');
  const check = () => {
    const text = box.value.trim(), word = matchedWord(text), old = body.querySelector('.cover');
    out.textContent = text || 'Your post shows up here.';
    if (word && !old) body.insertAdjacentHTML('beforeend', `<div class="cover">${NO_ICON}<strong>AI Content Detected</strong><u>Show Post</u></div>`);
    if (!word && old) old.remove();
    verdict.classList.toggle('hit-on', !!word);
    verdict.querySelector('b').textContent = word ? 'Covered' : 'Stays in your feed';
    verdict.querySelector('span').textContent = word ? `matched "${word}"` : 'no match';
  };
  const mark = (chip) => chips.forEach((c) => c.setAttribute('aria-pressed', c === chip));
  check();

  // It types through the examples by itself until the visitor touches it.
  let typing = null, mine = false;
  const type = (chip, then) => {
    clearTimeout(typing);
    mark(chip);
    const text = chip.dataset.t;
    if (reduced) { box.value = text; check(); return; }
    let n = 0;
    const beat = () => {
      box.value = text.slice(0, ++n); check();
      typing = n < text.length ? setTimeout(beat, 38) : then ? setTimeout(then, 2600) : null;
    };
    beat();
  };
  const takeOver = () => { mine = true; clearTimeout(typing); verdict.setAttribute('role', 'status'); };
  box.addEventListener('focus', takeOver);
  box.addEventListener('input', () => { mark(null); check(); });
  chips.forEach((c) => c.addEventListener('click', () => { takeOver(); type(c); }));
  if (!reduced) {
    let at = 0;
    const cycle = () => { at = (at + 1) % chips.length; type(chips[at], cycle); };
    new IntersectionObserver(([e]) => {
      clearTimeout(typing);
      if (e.isIntersecting && !mine) typing = setTimeout(cycle, 1200);
    }, { threshold: .4 }).observe($('#tester'));
  }
})();
