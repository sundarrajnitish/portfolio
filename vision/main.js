/* Page behaviour: language, lazy demos, foundation tabs, section links. */
{
  const root = document.documentElement;
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setLang(l) {
    root.dataset.lang = root.lang = l;
    try { localStorage.setItem('lang', l); } catch (e) { /* private window */ }
    $$('[data-set-lang]').forEach((b) => { b.classList.toggle('on', b.dataset.setLang === l); b.setAttribute('aria-pressed', String(b.dataset.setLang === l)); });
    $$('[data-label-fr]').forEach((e) => e.setAttribute('aria-label', l === 'fr' ? e.dataset.labelFr : e.dataset.labelEn));
    document.dispatchEvent(new CustomEvent('langchange', { detail: l }));
  }
  $$('[data-set-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.setLang)));

  /* demos mount shortly before they scroll into view; certificate demos mount when opened (js/certs.js) */
  const near = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { window.Demos.mount(e.target); near.unobserve(e.target); }
  }), { rootMargin: '700px 0px' });
  $$('[data-demo]').forEach((el) => { if (!el.closest('.cert, [hidden]')) near.observe(el); });

  const tabs = $$('[data-fnd-tab]');
  function selectFoundation(id) {
    tabs.forEach((b) => { const on = b.dataset.fndTab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $$('.fnd-panel').forEach((p) => { p.hidden = p.id !== id; if (!p.hidden) $$('[data-demo]', p).forEach(window.Demos.mount); });
  }
  tabs.forEach((b) => b.addEventListener('click', () => selectFoundation(b.dataset.fndTab)));
  tabs.forEach((b, i) => b.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; selectFoundation(n.dataset.fndTab); n.focus(); }
  }));
  function goToProject(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.classList.contains('fnd-panel')) selectFoundation(id);
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  window.PortfolioNav = { goToProject, selectFoundation };

  /* in-page links scroll by script, so they also work where the page is embedded */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const el = document.getElementById(a.getAttribute('href').slice(1));
    if (!el) return;
    e.preventDefault();
    if (el.classList.contains('fnd-panel')) selectFoundation(el.id);
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    try { history.replaceState(null, '', a.getAttribute('href')); } catch (err) { /* embedded */ }
  });

  /* each skill sign strikes when it comes into view */
  const signs = $$('.sign');
  if (!calm) {
    const strike = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.replace('cold', 'lit'); strike.unobserve(e.target); } }), { rootMargin: '0px 0px -22% 0px' });
    signs.forEach((s) => { s.classList.add('cold'); strike.observe(s); });
  }

  const nav = document.getElementById('nav'), menu = document.getElementById('menu');
  const setMenu = (o) => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', String(o)); };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('.nav-links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  const here = new IntersectionObserver((es) => es.forEach((e) => {
    const a = nav.querySelector(`a[href="#${e.target.id}"]`);
    if (a) a.classList.toggle('on', e.isIntersecting);
  }), { rootMargin: '-40% 0px -59% 0px' });
  $$('main > section[id]').forEach((s) => here.observe(s));

  setLang(root.dataset.lang || 'en');
}
