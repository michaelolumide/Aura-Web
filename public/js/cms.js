/* =============================================================================
   AURA BOUTIQUE — CMS HYDRATION
   Pulls editable content from the backend and drops it into the existing
   page markup. Every function fails silently (keeps the hardcoded fallback
   already in the HTML/JS) if the API is unreachable, so the site never
   breaks even if the backend is down.
   ============================================================================= */

function escapeCmsHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function hydrateContent() {
  let content = {};
  try {
    const res = await fetch('/api/content');
    const json = await res.json();
    content = json.data || {};
  } catch { return; }

  document.querySelectorAll('[data-cms-key]').forEach((el) => {
    const key = el.dataset.cmsKey;
    if (content[key] !== undefined && content[key] !== '') el.textContent = content[key];
  });

  document.querySelectorAll('[data-cms-href-key]').forEach((el) => {
    const key = el.dataset.cmsHrefKey;
    if (content[key]) el.setAttribute('href', content[key]);
  });

  document.querySelectorAll('[data-cms-mailto-key]').forEach((el) => {
    const key = el.dataset.cmsMailtoKey;
    if (content[key]) el.setAttribute('href', 'mailto:' + content[key]);
  });

  // Sale countdown: only override the default rolling countdown if the
  // admin has actually set a real end date/time. `cdEnd` is declared with
  // `let` in the page's own inline script — classic (non-module) scripts
  // on the same page share one global scope, so a bare assignment here
  // (no var/let/const) updates the exact variable updateCountdown() reads,
  // unlike `window.cdEnd = ...`, which would create an unrelated property.
  if (content['sale.end_datetime']) {
    const end = new Date(content['sale.end_datetime']).getTime();
    if (!isNaN(end) && typeof cdEnd !== 'undefined') {
      cdEnd = end;
      window.__cmsSaleEnd = true;
    }
  }
}

async function hydrateProducts() {
  try {
    const res = await fetch('/api/products');
    const json = await res.json();
    const items = json.data || [];
    if (items.length === 0 || typeof PRODUCTS === 'undefined') return; // keep the hardcoded fallback catalogue

    // PRODUCTS is declared with `const` in the page's own script, so it
    // can't be reassigned — mutate it in place instead, which every
    // existing render/filter/cart function already reads from correctly.
    PRODUCTS.length = 0;
    items.forEach((p) => PRODUCTS.push(p));
    if (typeof renderProducts === 'function') renderProducts('all');
  } catch { /* keep static fallback */ }
}

async function hydrateTestimonials() {
  const track = document.getElementById('testimonialsTrack');
  if (!track) return;
  try {
    const res = await fetch('/api/testimonials');
    const json = await res.json();
    const items = json.data || [];
    if (items.length === 0) return;

    track.innerHTML = items.map((t) => {
      const initials = (t.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      return `
        <div class="testi-card reveal">
          <div class="testi-stars">${'<span>★</span>'.repeat(t.rating || 5)}</div>
          <p class="testi-text">"${escapeCmsHtml(t.quote)}"</p>
          <div class="testi-author">
            ${t.photo
              ? `<img class="testi-avatar" src="${t.photo.startsWith('http') ? t.photo : '/' + t.photo.replace(/^\//, '')}" alt="${escapeCmsHtml(t.name)}"/>`
              : `<div class="testi-avatar" style="display:flex;align-items:center;justify-content:center;background:var(--grad-hero);color:#fff;font-weight:700;font-size:0.85rem;">${escapeCmsHtml(initials)}</div>`}
            <div><div class="testi-name">${escapeCmsHtml(t.name)}</div><div class="testi-handle">${escapeCmsHtml(t.handle || '')}</div></div>
            ${t.verified ? '<div class="testi-verified">✓</div>' : ''}
          </div>
        </div>`;
    }).join('');

    track.querySelectorAll('.reveal').forEach((el) => { if (typeof revealObserver !== 'undefined' && revealObserver) revealObserver.observe(el); else el.classList.add('visible'); });
  } catch { /* keep static fallback */ }
}

async function hydrateLookbook() {
  const grid = document.getElementById('lookbookGrid');
  if (!grid) return;
  try {
    const res = await fetch('/api/lookbook');
    const json = await res.json();
    const items = json.data || [];
    if (items.length === 0) return;

    grid.innerHTML = items.map((it) => `
      <div class="lb-item reveal">
        <img class="lb-img" src="${it.image.startsWith('http') ? it.image : '/' + it.image.replace(/^\//, '')}" alt="${escapeCmsHtml(it.title || '')}"/>
        <div class="lb-overlay"><div class="lb-info"><div class="lb-title">${escapeCmsHtml(it.title || '')}</div><div class="lb-subtitle">${escapeCmsHtml(it.subtitle || '')}</div></div></div>
      </div>`).join('');

    grid.querySelectorAll('.reveal').forEach((el) => { if (typeof revealObserver !== 'undefined' && revealObserver) revealObserver.observe(el); else el.classList.add('visible'); });
  } catch { /* keep static fallback */ }
}

document.addEventListener('DOMContentLoaded', () => {
  hydrateContent();
  hydrateProducts();
  hydrateTestimonials();
  hydrateLookbook();
});
