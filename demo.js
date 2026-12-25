// Hero demo: a made-up feed, covered by the extension's own rules (containsAIContent in detect.js).
(() => {
  const $ = (s) => document.querySelector(s);
  const feed = $('#feed'), input = $('#mute'), popup = $('#popup'), ext = $('#ext');
  const NO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.8 5.8l12.400 12.400"/></svg>';

  // Only for the line under the window. The extension does not say which words matched.
  function matched(text) {
    for (const p of AI_PATTERNS) { const m = text.match(p); if (m) return m[0]; }
    return text.match(STANDALONE_AI_PATTERN)?.[0];
  }

  function setCover(post, on) {
    const body = post.querySelector('.post-body');
    body.querySelector('.cover')?.remove();
    [...body.children].forEach((c) => { c.inert = on; });
    if (!on) return;
    const c = document.createElement('div');
    c.className = 'cover';
    c.innerHTML = `${NO}<strong>AI Content Detected</strong><button type="button">Show Post</button>`;
    c.querySelector('button').addEventListener('click', () => {
      setCover(post, false); tally();
      const t = body.querySelector('.post-text'); t.tabIndex = -1; t.focus({ preventScroll: true });
    });
    body.append(c);
  }
  function scan(post) { setCover(post, input.checked && containsAIContent(post.querySelector('.post-text').textContent)); }
  function tally() {
    const posts = [...feed.querySelectorAll('.post')], covered = posts.filter((p) => p.querySelector('.cover'));
    $('#tally-n').textContent = input.checked ? `${covered.length} of ${posts.length} posts covered` : 'Mute AI is off';
    $('#tally-w').textContent = covered.length ? 'Matched: ' + [...new Set(covered.map((p) => matched(p.querySelector('.post-text').textContent)))].join(', ') : input.checked ? 'Nothing covered right now' : 'Every post is showing';
    $('#popup-status').textContent = input.checked ? 'Mute AI is active' : 'Mute AI is inactive';
  }
  function scanAll() { feed.querySelectorAll('.post').forEach(scan); tally(); }

  input.addEventListener('change', scanAll);
  $('#composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('#draft').value.trim();
    if (!text) return $('#draft').focus();
    const post = feed.querySelector('.post').cloneNode(true);
    post.classList.add('new');
    post.querySelector('.av').replaceWith($('.me .av').cloneNode(true));
    post.querySelector('.post-head strong').textContent = 'Sam';
    post.querySelector('.post-head span:not(.av)').textContent = 'Just now';
    post.querySelectorAll('.pic, .link').forEach((x) => x.remove());
    const p = post.querySelector('.post-text');
    p.textContent = text; p.removeAttribute('tabindex');
    $('#composer').after(post);
    $('#draft').value = '';
    scan(post); tally();
  });

  const showPopup = (on) => { popup.hidden = !on; ext.setAttribute('aria-expanded', on); };
  ext.addEventListener('click', (e) => { e.stopPropagation(); showPopup(popup.hidden); });
  document.addEventListener('click', () => showPopup(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') showPopup(false); });
  scanAll();
})();
