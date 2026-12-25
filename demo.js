// Hero demo: a made-up feed, covered by the extension's own rules (containsAIContent in detect.js),
// and a guided tour that runs until the visitor takes over.

// Only for the demos on this page. The extension does not say which words matched.
function matchedWord(text) {
  if (!containsAIContent(text)) return '';
  for (const p of AI_PATTERNS) { const m = text.match(p); if (m) return m[0]; }
  return text.match(STANDALONE_AI_PATTERN)[0];
}
const NO_ICON = '<svg class="no" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.8 5.8l12.4 12.4"/></svg>';

(() => {
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = $('#stage'), demo = $('#demo'), view = $('#feed-view'), feed = $('#feed'), input = $('#mute');
  const popup = $('#popup'), ext = $('#ext'), draft = $('#draft'), up = $('#feed-up'), down = $('#feed-down');
  const FIRST = 4; // posts in the feed before it "loads" more
  const shown = () => [...feed.querySelectorAll('.post:not([hidden])')];
  const textOf = (post) => post.querySelector('.post-text').textContent;
  let touring = false; // true while the tour itself is clicking

  // ---------------------------------------------------------------- covers
  function setCover(post, on) {
    const main = post.querySelector('.post-main'), old = main.querySelector('.cover');
    if (!!old === on) return;
    [...main.children].forEach((c) => { c.inert = on; });
    if (!on) { old.remove(); return; }
    const c = document.createElement('div');
    c.className = 'cover';
    c.innerHTML = `${NO_ICON}<strong>AI Content Detected</strong><button type="button">Show Post</button>`;
    c.querySelector('button').addEventListener('click', () => {
      setCover(post, false); tally();
      if (touring) return;
      const t = main.querySelector('.post-text'); t.tabIndex = -1; t.focus({ preventScroll: true });
    });
    main.append(c);
  }
  const scan = (post) => { setCover(post, input.checked && containsAIContent(textOf(post))); tally(); };

  let lastCount = -1;
  function tally() {
    const posts = shown(), covered = posts.filter((p) => p.querySelector('.cover'));
    if (covered.length !== lastCount || !input.checked) {
      $('#tally-n').innerHTML = input.checked ? `<em class="bump">${covered.length}</em> of ${posts.length} posts covered` : 'Mute AI is off';
    } else $('#tally-n').lastChild.textContent = ` of ${posts.length} posts covered`;
    lastCount = input.checked ? covered.length : -1;
    const words = [...new Set(covered.map((p) => matchedWord(textOf(p))))].reverse();
    $('#tally-w').textContent = words.length ? `Matched: ${words.join(', ')}` : input.checked ? 'Nothing covered right now' : 'Every post is showing';
    $('#popup-status').textContent = input.checked ? 'Mute AI is active' : 'Mute AI is inactive';
    stage.classList.toggle('is-on', input.checked);
    up.disabled = goal <= 0;
    down.disabled = goal >= maxTop() - 1 && !feed.querySelector('.post[hidden]');
  }
  // On: one after another, top to bottom. Off: all at once, as the extension does it.
  function scanAll() {
    const posts = shown(), top = goal, onScreen = posts.filter((p) => p.offsetTop + p.offsetHeight > top);
    posts.forEach((p) => {
      const n = onScreen.indexOf(p);
      if (!input.checked || reduced || n < 0) scan(p); else setTimeout(() => { if (input.checked) scan(p); }, 180 + n * 260);
    });
    tally();
  }

  // ---------------------------------------------------------------- the feed moves inside its frame
  let goal = 0, raf = 0;
  const maxTop = () => Math.max(0, feed.offsetHeight - view.clientHeight);
  function glide(to) {
    goal = Math.max(0, Math.min(to, maxTop()));
    cancelAnimationFrame(raf);
    const from = view.scrollTop, start = performance.now(), end = goal;
    if (reduced) view.scrollTop = end;
    else {
      const move = (now) => {
        const t = Math.min(1, (now - start) / 900), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
        view.scrollTop = from + (end - from) * e;
        if (t < 1) raf = requestAnimationFrame(move);
      };
      raf = requestAnimationFrame(move);
    }
    tally();
  }
  function load(n) {
    [...feed.querySelectorAll('.post[hidden]')].slice(0, n).forEach((p, k) => {
      p.hidden = false; p.classList.add('new');
      if (reduced) scan(p); else setTimeout(() => scan(p), 450 + k * 260);
    });
  }
  function showPost(n) {
    const posts = shown();
    load(Math.max(0, n + 3 - posts.length));
    const p = shown()[n];
    glide(p ? p.offsetTop : maxTop());
  }
  const current = () => shown().findIndex((p) => p.offsetTop + 8 >= goal);
  down.addEventListener('click', () => showPost((current() < 0 ? shown().length - 1 : current()) + 1));
  up.addEventListener('click', () => { const c = current(); showPost(Math.max(0, (c < 0 ? shown().length : c) - 1)); });
  // Tabbing to a covered post scrolls the frame by itself; keep the arrows in step with it.
  view.addEventListener('scroll', () => { if (!touring && view.contains(document.activeElement)) goal = view.scrollTop; });

  // ---------------------------------------------------------------- controls
  input.addEventListener('change', () => { if (!touring) stage.classList.add('picked'); scanAll(); });
  $('#composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = draft.value.trim();
    if (!text) return draft.focus();
    const post = feed.querySelector('.post').cloneNode(true);
    const main = post.querySelector('.post-main');
    main.querySelectorAll('.cover, .pic, .link').forEach((x) => x.remove());
    [...main.children].forEach((c) => { c.inert = false; });
    post.className = 'ncard post new mine';
    post.querySelector('.av').replaceWith($('.me .av').cloneNode(true));
    post.querySelector('.post-head strong').textContent = 'Sam';
    post.querySelector('.post-head div > span').textContent = 'Just now';
    const p = post.querySelector('.post-text');
    p.textContent = text; p.removeAttribute('tabindex');
    feed.prepend(post);
    draft.value = '';
    stage.classList.add('picked');
    glide(0);
    setTimeout(() => scan(post), reduced ? 0 : 500);
  });
  const showPopup = (on) => { popup.hidden = !on; ext.setAttribute('aria-expanded', on); };
  ext.addEventListener('click', (e) => { e.stopPropagation(); showPopup(popup.hidden); });
  document.addEventListener('click', () => showPopup(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') showPopup(false); });

  // Reduced motion: the finished picture, switch on, everything loaded.
  if (reduced) { scanAll(); return; }

  // ---------------------------------------------------------------- guided tour
  const trim = () => { feed.querySelectorAll('.mine').forEach((p) => p.remove()); [...feed.querySelectorAll('.post')].forEach((p, n) => { p.hidden = n >= FIRST; p.classList.remove('new'); setCover(p, false); }); };
  input.checked = false; trim(); tally();

  const you = $('#you');
  // Moved with transform, so its glide never re-lays out the page
  const moveYou = (x, y) => { you.style.transform = `translate(${x}px, ${y}px)`; };
  moveYou(stage.clientWidth * .3, stage.clientHeight * .6);
  const goTo = (el, fx = .5, fy = .55) => {
    const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    moveYou(r.left - s.left + r.width * fx, r.top - s.top + r.height * fy);
  };
  let run = 0, idle = null, onScreen = false; // run: 0 when stopped, else the id of the tour in charge
  let runs = 0;
  const STOP = Symbol('stop');
  const wait = (id, ms) => new Promise((ok, no) => setTimeout(() => (id === run ? ok() : no(STOP)), ms));
  const press = async (id, el, hover = el) => {
    goTo(el);
    await wait(id, 700); hover.classList.add('hov');
    await wait(id, 350);
    you.classList.add('clicking'); setTimeout(() => you.classList.remove('clicking'), 220);
    touring = true; el.click(); touring = false;
    await wait(id, 260); hover.classList.remove('hov');
  };
  const scrollTo = async (id, n) => { goTo(view, .8, .5); await wait(id, 250); showPost(n); await wait(id, 1900); };
  // A covered post whose button is inside the frame right now
  const openable = () => {
    const v = view.getBoundingClientRect();
    return [...feed.querySelectorAll('.cover button')].find((b) => { const r = b.getBoundingClientRect(); return r.top > v.top + 10 && r.bottom < v.bottom - 60; });
  };
  const tour = async (id) => {
    await wait(id, 500);
    for (;;) {
      if (!input.checked) { await press(id, input, input.parentElement); await wait(id, 1500); }
      await scrollTo(id, 2);
      const b = openable();
      if (b) { await press(id, b); await wait(id, 1500); }
      await scrollTo(id, 4); await scrollTo(id, 6); await scrollTo(id, 8);
      showPost(0); await wait(id, 1000);
      await press(id, ext); await wait(id, 1500); showPopup(false);
      await press(id, input, input.parentElement); await wait(id, 1300);
      trim(); tally();
      await wait(id, 500);
    }
  };
  // Where the real pointer is. A mouse that the page scrolls away from never fires pointerleave,
  // so "is it still over the demo?" is answered from its last position.
  let px = null, py = null;
  const inside = () => {
    if (px === null) return false;
    const r = stage.getBoundingClientRect();
    return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
  };
  const busy = () => inside() || (stage.contains(document.activeElement) && document.activeElement.matches(':focus-visible, input[type=text]')) || draft.value;
  const stop = () => {
    clearTimeout(idle); run = 0;
    stage.classList.remove('touring');
    demo.querySelectorAll('.hov').forEach((x) => x.classList.remove('hov'));
  };
  const start = () => {
    if (run || !onScreen || busy()) return;
    stage.classList.remove('user-in', 'picked'); stage.classList.add('touring');
    run = ++runs;
    tour(run).catch((e) => { if (e !== STOP) throw e; });
  };
  const soon = (ms) => { clearTimeout(idle); idle = setTimeout(start, ms); };
  document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; } }, { passive: true });
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { stop(); stage.classList.add('user-in'); } });
  stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { stage.classList.remove('user-in'); soon(1200); } });
  // A finger that only scrolls the page past the demo doesn't stop the tour; a tap does. A tap has no "leave", so wait longer.
  stage.addEventListener('click', () => { if (!touring) { stop(); if (!inside()) soon(8000); } }, true);
  stage.addEventListener('focusin', stop);
  stage.addEventListener('focusout', () => soon(1200));
  document.addEventListener('pointerleave', () => { px = null; stage.classList.remove('user-in'); soon(1200); });
  window.addEventListener('scroll', () => { if (!run && !inside() && !idle) { stage.classList.remove('user-in'); soon(1200); } }, { passive: true });
  new IntersectionObserver(([e]) => stage.classList.toggle('offscreen', !e.isIntersecting)).observe(stage);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) start(); else stop(); }, { threshold: .35 }).observe(demo);
})();
