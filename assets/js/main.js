const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nav: hairline appears once content scrolls beneath the material
const nav = document.getElementById('nav');
const navLinks = document.querySelectorAll('.nav-link');
const heroInner = document.getElementById('heroInner');

let ticking = false;
function onScroll() {
  const y = window.scrollY;
  nav.classList.toggle('scrolled', y > 8);
  // Hero recedes as you scroll: transform + opacity only
  if (!reduceMotion && heroInner && y < window.innerHeight * 1.2) {
    const p = Math.min(1, y / (window.innerHeight * 0.8));
    heroInner.style.transform = `translateY(${y * 0.18}px) scale(${1 - p * 0.08})`;
    heroInner.style.opacity = String(1 - p * 0.9);
  }
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
}, { passive: true });
onScroll();

// Active section tracking
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${entry.target.id}`));
  });
}, { rootMargin: '-40% 0px -55% 0px' });
document.querySelectorAll('main section[id]').forEach(s => sectionObserver.observe(s));

// Scroll reveal
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in-view');
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// Stat count-up (ease-out, respects reduced motion)
const fmt = (n, suffix) => Math.round(n) + suffix;
const countObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    countObserver.unobserve(el);
    if (reduceMotion) return;
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const dur = 1400;
    const t0 = performance.now();
    (function tick(now) {
      const t = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = fmt(target * eased, suffix);
      if (t < 1) requestAnimationFrame(tick);
    })(t0);
  });
}, { threshold: 0.6 });
document.querySelectorAll('[data-count]').forEach(el => countObserver.observe(el));

// Mobile menu
const hamburger = document.getElementById('hamburger');
const mobileOverlay = document.getElementById('mobileOverlay');

function setMenu(open) {
  mobileOverlay.classList.toggle('open', open);
  hamburger.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
  mobileOverlay.setAttribute('aria-hidden', String(!open));
  document.body.style.overflow = open ? 'hidden' : '';
}
hamburger.addEventListener('click', () => setMenu(!mobileOverlay.classList.contains('open')));
mobileOverlay.querySelectorAll('.mobile-link').forEach(l => l.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
window.matchMedia('(min-width: 861px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

// Engineering Insights — Medium RSS via rss2json
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function loadBlog() {
  const grid = document.getElementById('blog-grid');
  const empty = document.getElementById('blog-empty');
  if (!grid) return;

  const showEmpty = () => { grid.hidden = true; grid.style.display = 'none'; empty.hidden = false; };

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(
      'https://api.rss2json.com/v1/api.json?rss_url=' +
      encodeURIComponent('https://medium.com/feed/@yeshwanthvshenoy') + '&count=6',
      { signal: controller.signal }
    );
    clearTimeout(tid);
    const data = await res.json();
    if (data.status !== 'ok' || !Array.isArray(data.items) || data.items.length === 0) return showEmpty();

    grid.innerHTML = data.items.map((item, i) => {
      const date = new Date(item.pubDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
      const words = (item.content || '').replace(/<[^>]+>/g, '').split(/\s+/).length;
      const readTime = Math.max(1, Math.round(words / 200));
      const excerpt = (item.description || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 140) + '…';
      const tags = (item.categories || []).slice(0, 2);
      const thumb = item.thumbnail ? `<img src="${esc(item.thumbnail)}" alt="" loading="lazy">` : '';
      const tagsHtml = tags.length ? `<div class="article-tags">${tags.map(t => `<span class="article-tag">${esc(t)}</span>`).join('')}</div>` : '';
      return `
        <a href="${esc(item.link)}" target="_blank" rel="noopener noreferrer" class="article-card" style="--i:${i}">
          <div class="article-thumb">${thumb}</div>
          <div class="article-body">
            ${tagsHtml}
            <h3 class="article-title">${esc(item.title)}</h3>
            <p class="article-excerpt">${esc(excerpt)}</p>
            <div class="article-footer"><span>${date}</span><span>${readTime} min read</span></div>
          </div>
        </a>`;
    }).join('');
  } catch (_) {
    showEmpty();
  }
}
loadBlog();
