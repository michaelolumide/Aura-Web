/* =============================================================================
   AURA BOUTIQUE ADMIN DASHBOARD — APP
============================================================================= */

function toast(message, type = 'info') {
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}
function confirmDialog(message) { return window.confirm(message); }

const NAV_SECTIONS = [
  { group: 'Overview', items: [
    { key: 'overview', label: 'Dashboard Overview', icon: '📊' },
    { key: 'orders', label: 'Orders', icon: '🛍️' },
    { key: 'messages', label: 'Customer Messages', icon: '✉️' },
  ]},
  { group: 'Catalogue', items: [
    { key: 'products', label: 'Products', icon: '👗' },
    { key: 'categories', label: 'Categories', icon: '🗂️' },
    { key: 'lookbook', label: 'Lookbook', icon: '📸' },
  ]},
  { group: 'Marketing', items: [
    { key: 'testimonials', label: 'Testimonials', icon: '⭐' },
    { key: 'newsletter', label: 'Newsletter Subscribers', icon: '📧' },
    { key: 'social', label: 'Social Links', icon: '🔗' },
  ]},
  { group: 'Content', items: [
    { key: 'homepage', label: 'Homepage Content', icon: '🏠' },
    { key: 'contact', label: 'Contact Information', icon: '📍' },
  ]},
  { group: 'System', items: [
    { key: 'media', label: 'Media Library', icon: '📁' },
    { key: 'settings', label: 'Site Settings', icon: '⚙️' },
    { key: 'profile', label: 'Administrator Profile', icon: '👤' },
  ]},
];

const PAGE_META = {};
NAV_SECTIONS.forEach((s) => s.items.forEach((i) => { PAGE_META[i.key] = { title: i.label }; }));

let badgeCounts = { unreadMessages: 0, pendingOrders: 0 };

async function bootstrap() {
  try {
    const me = await api.get('/auth/me');
    api.setCsrfToken(me.data.csrfToken);
    document.getElementById('adminName').textContent = me.data.admin.name || me.data.admin.username;
  } catch {
    window.location.href = '/admin/login.html';
    return;
  }
  try {
    const overview = await api.get('/admin/dashboard/overview');
    badgeCounts.unreadMessages = overview.data.stats.unreadMessages;
    badgeCounts.pendingOrders = overview.data.stats.pendingOrders;
  } catch {}

  renderSidebar();
  document.getElementById('logoutBtn').addEventListener('click', logout);
  window.addEventListener('hashchange', route);
  route();
}

function renderSidebar() {
  const nav = document.getElementById('sidebarNav');
  const badgeFor = (key) => ({ messages: badgeCounts.unreadMessages, orders: badgeCounts.pendingOrders }[key] || 0);
  nav.innerHTML = NAV_SECTIONS.map((section) => `
    <div class="sidebar-group-label">${section.group}</div>
    ${section.items.map((item) => `
      <a href="#${item.key}" class="sidebar-link" data-key="${item.key}">
        <span>${item.icon}</span> ${item.label}
        ${badgeFor(item.key) > 0 ? `<span class="badge">${badgeFor(item.key)}</span>` : ''}
      </a>
    `).join('')}
  `).join('');
}

async function logout() {
  try { await api.post('/auth/logout'); } catch {}
  window.location.href = '/admin/login.html';
}

const ROUTES = {
  overview: renderOverviewPage,
  orders: renderOrdersPage,
  messages: renderMessagesPage,
  products: renderProductsPage,
  categories: (el) => renderCrud(el, CRUD_CONFIGS.categories),
  lookbook: (el) => renderCrud(el, CRUD_CONFIGS.lookbook),
  testimonials: (el) => renderCrud(el, CRUD_CONFIGS.testimonials),
  newsletter: renderNewsletterPage,
  social: (el) => renderCrud(el, CRUD_CONFIGS.social),
  homepage: renderHomepagePage,
  contact: renderContactPage,
  media: renderMediaPage,
  settings: renderSettingsPage,
  profile: renderProfilePage,
};

function route() {
  const key = (window.location.hash || '#overview').slice(1);
  const meta = PAGE_META[key] || { title: 'Dashboard' };
  document.querySelectorAll('.sidebar-link').forEach((a) => a.classList.toggle('active', a.dataset.key === key));
  document.getElementById('pageTitle').textContent = meta.title;
  document.getElementById('pageSubtitle').textContent = meta.subtitle || '';
  const content = document.getElementById('pageContent');
  content.innerHTML = '<div class="empty-state">Loading…</div>';
  const renderer = ROUTES[key] || ROUTES.overview;
  renderer(content).catch((err) => {
    content.innerHTML = `<div class="card"><p style="color:var(--danger)">${escapeHtml(err.message || 'Failed to load this page.')}</p></div>`;
  });
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
function money(n) { return '$' + Number(n || 0).toFixed(2); }

/* =============================================================================
   GENERIC CRUD ENGINE
============================================================================= */
const CRUD_CONFIGS = {
  categories: {
    endpoint: 'categories',
    title: 'Categories',
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'slug', label: 'Slug', render: (v) => `<span class="pill pill-pink">${escapeHtml(v)}</span>` },
    ],
    fields: [
      { name: 'name', label: 'Category Name', type: 'text', required: true },
      { name: 'slug', label: 'Slug (used internally, e.g. "women")', type: 'text', required: true },
      { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
    ],
  },
  lookbook: {
    endpoint: 'lookbook',
    title: 'Lookbook',
    columns: [
      { key: 'image', label: 'Image', render: (v) => v ? `<img class="table-thumb" src="${v.startsWith('http') ? v : '/' + v.replace(/^\//,'')}">` : '—' },
      { key: 'title', label: 'Title' },
      { key: 'subtitle', label: 'Subtitle' },
      { key: 'active', label: 'Status', render: (v) => v ? '<span class="pill pill-green">Active</span>' : '<span class="pill pill-grey">Hidden</span>' },
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'subtitle', label: 'Subtitle', type: 'text' },
      { name: 'image', label: 'Image', type: 'image', folder: 'lookbook', required: true },
      { name: 'active', label: 'Visible on site', type: 'checkbox', default: true },
      { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
    ],
  },
  testimonials: {
    endpoint: 'testimonials',
    title: 'Testimonials',
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'handle', label: 'Handle' },
      { key: 'rating', label: 'Rating', render: (v) => '★'.repeat(v || 5) },
      { key: 'active', label: 'Status', render: (v) => v ? '<span class="pill pill-green">Active</span>' : '<span class="pill pill-grey">Hidden</span>' },
    ],
    fields: [
      { name: 'name', label: 'Customer Name', type: 'text', required: true },
      { name: 'handle', label: 'Social Handle (e.g. @amara.styles)', type: 'text' },
      { name: 'quote', label: 'Testimonial', type: 'textarea', required: true },
      { name: 'rating', label: 'Rating (1-5)', type: 'number', default: 5 },
      { name: 'photo', label: 'Photo (optional)', type: 'image', folder: 'media' },
      { name: 'verified', label: 'Show "Verified Buyer" badge', type: 'checkbox', default: true },
      { name: 'active', label: 'Visible on site', type: 'checkbox', default: true },
      { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
    ],
  },
  social: {
    endpoint: 'social-links',
    title: 'Social Links',
    columns: [
      { key: 'icon', label: '', render: (v) => `<span style="font-size:18px">${escapeHtml(v || '🔗')}</span>` },
      { key: 'platform', label: 'Platform' },
      { key: 'url', label: 'URL' },
      { key: 'active', label: 'Status', render: (v) => v ? '<span class="pill pill-green">Active</span>' : '<span class="pill pill-grey">Hidden</span>' },
    ],
    fields: [
      { name: 'platform', label: 'Platform key (e.g. instagram, whatsapp)', type: 'text', required: true },
      { name: 'label', label: 'Display label', type: 'text' },
      { name: 'url', label: 'URL', type: 'text', required: true },
      { name: 'icon', label: 'Icon (emoji)', type: 'text' },
      { name: 'active', label: 'Visible on site', type: 'checkbox', default: true },
      { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
    ],
  },
};

async function renderCrud(container, config) {
  let items = [];
  async function load() { const res = await api.get(`/admin/${config.endpoint}`); items = res.data; draw(); }

  function draw() {
    container.innerHTML = `
      <div class="card">
        <div class="table-toolbar">
          <div><strong>${items.length}</strong> item${items.length === 1 ? '' : 's'}</div>
          <button class="btn btn-primary" id="addBtn">+ Add New</button>
        </div>
        ${items.length === 0 ? '<div class="empty-state">Nothing here yet. Click "Add New" to create the first one.</div>' : `
        <table>
          <thead><tr>${config.columns.map((c) => `<th>${c.label}</th>`).join('')}<th></th></tr></thead>
          <tbody>
            ${items.map((row) => `
              <tr data-id="${row.id}">
                ${config.columns.map((c) => `<td>${c.render ? c.render(row[c.key], row) : escapeHtml(row[c.key] ?? '—')}</td>`).join('')}
                <td class="row-actions">
                  <button class="btn btn-outline btn-sm edit-btn">Edit</button>
                  <button class="btn btn-danger btn-sm del-btn">Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>`}
      </div>`;

    container.querySelector('#addBtn').addEventListener('click', () => openForm(null));
    container.querySelectorAll('.edit-btn').forEach((btn) => btn.addEventListener('click', (e) => openForm(items.find((i) => String(i.id) === e.target.closest('tr').dataset.id))));
    container.querySelectorAll('.del-btn').forEach((btn) => btn.addEventListener('click', async (e) => {
      const id = e.target.closest('tr').dataset.id;
      if (!confirmDialog('Delete this item? This cannot be undone.')) return;
      try { await api.del(`/admin/${config.endpoint}/${id}`); toast('Deleted successfully', 'success'); load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }

  function openForm(row) {
    const isEdit = !!row;
    const modalRoot = document.createElement('div');
    modalRoot.className = 'modal-backdrop';
    modalRoot.innerHTML = `
      <div class="modal">
        <div class="modal-header"><h3>${isEdit ? 'Edit' : 'Add'} ${config.title.replace(/s$/, '')}</h3><button class="modal-close">&times;</button></div>
        <form id="crudForm">
          ${config.fields.map((f) => renderFieldHtml(f, row)).join('')}
          <div class="modal-actions">
            <button type="button" class="btn btn-outline" id="cancelBtn">Cancel</button>
            <button type="submit" class="btn btn-primary" id="saveBtn">${isEdit ? 'Save Changes' : 'Create'}</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(modalRoot);
    modalRoot.querySelector('.modal-close').addEventListener('click', () => modalRoot.remove());
    modalRoot.querySelector('#cancelBtn').addEventListener('click', () => modalRoot.remove());
    wireImageFields(modalRoot);

    modalRoot.querySelector('#crudForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = modalRoot.querySelector('#saveBtn');
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<span class="loading-spinner"></span> Saving…';
      try {
        const payload = await collectFormValues(modalRoot, config.fields);
        if (isEdit) await api.put(`/admin/${config.endpoint}/${row.id}`, payload);
        else await api.post(`/admin/${config.endpoint}`, payload);
        toast('Saved successfully', 'success');
        modalRoot.remove();
        load();
      } catch (err) {
        toast(err.message, 'error');
        saveBtn.disabled = false;
        saveBtn.textContent = isEdit ? 'Save Changes' : 'Create';
      }
    });
  }
  await load();
}

function renderFieldHtml(f, row) {
  const value = row ? row[f.name] : f.default;
  const id = `field_${f.name}`;
  if (f.type === 'checkbox') {
    const checked = row ? !!value : !!f.default;
    return `<div class="form-row checkbox-row"><input type="checkbox" id="${id}" name="${f.name}" ${checked ? 'checked' : ''}><label for="${id}">${f.label}</label></div>`;
  }
  if (f.type === 'select') {
    return `<div class="form-row"><label for="${id}">${f.label}</label><select id="${id}" name="${f.name}">${f.options.map((o) => `<option value="${o}" ${value === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`;
  }
  if (f.type === 'textarea') {
    return `<div class="form-row"><label for="${id}">${f.label}${f.required ? ' *' : ''}</label><textarea id="${id}" name="${f.name}" ${f.required ? 'required' : ''}>${escapeHtml(value ?? '')}</textarea>${f.hint ? `<div class="hint">${f.hint}</div>` : ''}</div>`;
  }
  if (f.type === 'image') {
    const current = value || '';
    const previewSrc = current ? (current.startsWith('http') ? current : '/' + current.replace(/^\//, '')) : '';
    return `<div class="form-row" data-image-field="${f.name}" data-folder="${f.folder || 'media'}">
      <label>${f.label}${f.required ? ' *' : ''}</label>
      <div class="image-picker">
        <img src="${previewSrc}" style="${current ? '' : 'display:none;'}" class="image-preview">
        <input type="file" accept="image/*" class="image-input">
        <input type="hidden" name="${f.name}" class="image-value" value="${escapeHtml(current)}">
      </div>
      <div class="hint">Or paste an image URL directly:</div>
      <input type="text" class="image-url-input" placeholder="https://..." style="margin-top:6px;">
    </div>`;
  }
  return `<div class="form-row"><label for="${id}">${f.label}${f.required ? ' *' : ''}</label><input type="${f.type === 'number' ? 'number' : 'text'}" id="${id}" name="${f.name}" value="${escapeHtml(value ?? '')}" ${f.required ? 'required' : ''}></div>`;
}

function wireImageFields(root) {
  root.querySelectorAll('[data-image-field]').forEach((wrap) => {
    const fileInput = wrap.querySelector('.image-input');
    const preview = wrap.querySelector('.image-preview');
    const hidden = wrap.querySelector('.image-value');
    const urlInput = wrap.querySelector('.image-url-input');
    const folder = wrap.dataset.folder;

    fileInput.addEventListener('change', async () => {
      if (!fileInput.files[0]) return;
      try {
        const res = await api.uploadFiles(folder, [fileInput.files[0]]);
        const media = Array.isArray(res.data) ? res.data[0] : res.data;
        hidden.value = media.path.replace(/^\//, '');
        if (preview) { preview.style.display = ''; preview.src = media.path; }
        if (urlInput) urlInput.value = '';
        toast('Uploaded', 'success');
      } catch (err) { toast(err.message, 'error'); }
    });

    if (urlInput) {
      urlInput.addEventListener('change', () => {
        const url = urlInput.value.trim();
        if (!url) return;
        hidden.value = url;
        if (preview) { preview.style.display = ''; preview.src = url; }
      });
    }
  });
}

async function collectFormValues(root, fields) {
  const form = root.querySelector('#crudForm');
  const values = {};
  for (const f of fields) {
    if (f.type === 'checkbox') values[f.name] = form.querySelector(`[name="${f.name}"]`).checked;
    else if (f.type === 'image') values[f.name] = form.querySelector(`[name="${f.name}"]`).value || null;
    else if (f.type === 'number') { const raw = form.querySelector(`[name="${f.name}"]`).value; values[f.name] = raw === '' ? null : Number(raw); }
    else values[f.name] = form.querySelector(`[name="${f.name}"]`).value;
  }
  return values;
}

/* =============================================================================
   OVERVIEW PAGE
============================================================================= */
async function renderOverviewPage(container) {
  const res = await api.get('/admin/dashboard/overview');
  const { stats, recentOrders, recentMessages, lowStock } = res.data;

  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card accent"><div class="num">${stats.pendingOrders}</div><div class="label">Pending Orders</div></div>
      <div class="stat-card"><div class="num">${money(stats.revenue)}</div><div class="label">Total Revenue</div></div>
      <div class="stat-card accent"><div class="num">${stats.unreadMessages}</div><div class="label">Unread Messages</div></div>
      <div class="stat-card"><div class="num">${stats.products}</div><div class="label">Active Products</div></div>
      <div class="stat-card"><div class="num">${stats.newsletterSubscribers}</div><div class="label">Newsletter Subscribers</div></div>
      <div class="stat-card"><div class="num">${stats.testimonials}</div><div class="label">Testimonials</div></div>
    </div>

    <div class="card">
      <h3>Recent Orders</h3>
      ${recentOrders.length === 0 ? '<div class="empty-state">No orders yet.</div>' : `
      <table><thead><tr><th>Customer</th><th>Total</th><th>Status</th><th>Received</th></tr></thead>
      <tbody>${recentOrders.map((o) => `<tr><td>${escapeHtml(o.customer_name)}</td><td>${money(o.subtotal)}</td><td><span class="pill pill-pink">${escapeHtml(o.status)}</span></td><td style="font-weight:400">${formatDate(o.created_at)}</td></tr>`).join('')}</tbody></table>`}
    </div>

    ${lowStock.length > 0 ? `
    <div class="card">
      <h3>⚠️ Low Stock Alert</h3>
      <div class="card-desc">These products have 10 or fewer units left.</div>
      <table><thead><tr><th>Product</th><th>Stock Remaining</th></tr></thead>
      <tbody>${lowStock.map((p) => `<tr><td>${escapeHtml(p.name)}</td><td><span class="pill pill-orange">${p.stock} left</span></td></tr>`).join('')}</tbody></table>
    </div>` : ''}

    <div class="card">
      <h3>Recent Messages</h3>
      ${recentMessages.length === 0 ? '<div class="empty-state">No messages yet.</div>' : `
      <table><thead><tr><th>Name</th><th>Subject</th><th>Status</th><th>Received</th></tr></thead>
      <tbody>${recentMessages.map((m) => `<tr><td>${escapeHtml(m.name)}</td><td style="font-weight:400">${escapeHtml(m.subject||'—')}</td><td>${m.status === 'unread' ? '<span class="pill pill-pink">Unread</span>' : '<span class="pill pill-grey">Read</span>'}</td><td style="font-weight:400">${formatDate(m.created_at)}</td></tr>`).join('')}</tbody></table>`}
    </div>
  `;
}

/* =============================================================================
   ORDERS PAGE
============================================================================= */
async function renderOrdersPage(container) {
  let currentFilter = '';
  async function load() {
    const params = currentFilter ? `?status=${currentFilter}` : '';
    const res = await api.get(`/admin/orders${params}`);
    draw(res.data, res.meta.pendingCount);
  }
  function draw(rows, pendingCount) {
    const statuses = ['', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    container.innerHTML = `
      <div class="card">
        <div class="table-toolbar">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${statuses.map((s) => `<button class="btn btn-sm ${currentFilter === s ? 'btn-primary' : 'btn-outline'}" data-filter="${s}">${s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}${s === 'pending' ? ` (${pendingCount})` : ''}</button>`).join('')}
          </div>
          <a class="btn btn-outline" href="/api/admin/orders/export">Export CSV</a>
        </div>
        ${rows.length === 0 ? '<div class="empty-state">No orders found.</div>' : `
        <table>
          <thead><tr><th>Customer</th><th>Contact</th><th>Items</th><th>Total</th><th>Status</th><th>Received</th><th></th></tr></thead>
          <tbody>
            ${rows.map((o) => `
              <tr data-id="${o.id}">
                <td>${escapeHtml(o.customer_name)}<div style="font-size:12px;color:var(--muted);font-weight:400;">${escapeHtml(o.address || '')} ${escapeHtml(o.city || '')}</div></td>
                <td style="font-weight:400">${escapeHtml(o.email)}<br>${escapeHtml(o.phone || '')}</td>
                <td style="font-weight:400;max-width:220px;font-size:12.5px;">${o.items.map((i) => `${i.qty}x ${escapeHtml(i.name)}`).join('<br>')}</td>
                <td>${money(o.subtotal)}</td>
                <td>
                  <select class="status-select" data-id="${o.id}" style="background:var(--ink-3);color:var(--white);border:1px solid rgba(255,255,255,.1);border-radius:6px;padding:5px 8px;">
                    ${['pending','confirmed','shipped','delivered','cancelled'].map((s) => `<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`).join('')}
                  </select>
                </td>
                <td style="font-weight:400">${formatDate(o.created_at)}</td>
                <td><button class="btn btn-danger btn-sm del-btn">Delete</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>`}
      </div>`;

    container.querySelectorAll('[data-filter]').forEach((btn) => btn.addEventListener('click', () => { currentFilter = btn.dataset.filter; load(); }));
    container.querySelectorAll('.status-select').forEach((sel) => sel.addEventListener('change', async () => {
      try { await api.put(`/admin/orders/${sel.dataset.id}/status`, { status: sel.value }); toast('Status updated', 'success'); load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
    container.querySelectorAll('.del-btn').forEach((btn) => btn.addEventListener('click', async (e) => {
      const id = e.target.closest('tr').dataset.id;
      if (!confirmDialog('Delete this order permanently?')) return;
      try { await api.del(`/admin/orders/${id}`); toast('Deleted', 'success'); load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }
  await load();
}

/* =============================================================================
   MESSAGES PAGE
============================================================================= */
async function renderMessagesPage(container) {
  let currentFilter = '';
  let currentSearch = '';
  async function load() {
    const params = new URLSearchParams();
    if (currentFilter) params.set('status', currentFilter);
    if (currentSearch) params.set('search', currentSearch);
    const res = await api.get(`/admin/messages?${params.toString()}`);
    draw(res.data, res.meta.unreadCount);
  }
  function draw(messages, unreadCount) {
    container.innerHTML = `
      <div class="card">
        <div class="table-toolbar">
          <div style="display:flex;gap:8px;">
            <button class="btn btn-sm ${currentFilter === '' ? 'btn-primary' : 'btn-outline'}" data-filter="">All</button>
            <button class="btn btn-sm ${currentFilter === 'unread' ? 'btn-primary' : 'btn-outline'}" data-filter="unread">Unread (${unreadCount})</button>
            <button class="btn btn-sm ${currentFilter === 'read' ? 'btn-primary' : 'btn-outline'}" data-filter="read">Read</button>
          </div>
          <input type="text" class="search-input" id="searchInput" placeholder="Search messages…" value="${escapeHtml(currentSearch)}">
        </div>
        ${messages.length === 0 ? '<div class="empty-state">No messages found.</div>' : `
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Subject</th><th>Message</th><th>Status</th><th>Received</th><th></th></tr></thead>
          <tbody>
            ${messages.map((m) => `
              <tr data-id="${m.id}" style="${m.status === 'unread' ? 'font-weight:600;' : ''}">
                <td>${escapeHtml(m.name)}</td>
                <td style="font-weight:400">${escapeHtml(m.email || '—')}</td>
                <td style="font-weight:400">${escapeHtml(m.subject || '—')}</td>
                <td style="max-width:260px;font-weight:400;">${escapeHtml((m.message || '').slice(0, 90))}${(m.message || '').length > 90 ? '…' : ''}</td>
                <td>${m.status === 'unread' ? '<span class="pill pill-pink">Unread</span>' : '<span class="pill pill-grey">Read</span>'}</td>
                <td style="font-weight:400;">${formatDate(m.created_at)}</td>
                <td class="row-actions">
                  <button class="btn btn-outline btn-sm toggle-btn">Mark ${m.status === 'unread' ? 'Read' : 'Unread'}</button>
                  <button class="btn btn-danger btn-sm del-btn">Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>`}
      </div>`;

    container.querySelectorAll('[data-filter]').forEach((btn) => btn.addEventListener('click', () => { currentFilter = btn.dataset.filter; load(); }));
    let searchTimeout;
    container.querySelector('#searchInput').addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => { currentSearch = e.target.value; load(); }, 350);
    });
    container.querySelectorAll('.toggle-btn').forEach((btn) => btn.addEventListener('click', async (e) => {
      const row = e.target.closest('tr');
      const isUnread = btn.textContent.includes('Read');
      try { await api.put(`/admin/messages/${row.dataset.id}/status`, { status: isUnread ? 'read' : 'unread' }); load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
    container.querySelectorAll('.del-btn').forEach((btn) => btn.addEventListener('click', async (e) => {
      const id = e.target.closest('tr').dataset.id;
      if (!confirmDialog('Delete this message permanently?')) return;
      try { await api.del(`/admin/messages/${id}`); toast('Deleted', 'success'); load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }
  await load();
}

/* =============================================================================
   NEWSLETTER PAGE
============================================================================= */
async function renderNewsletterPage(container) {
  async function load() { const res = await api.get('/admin/newsletter'); draw(res.data); }
  function draw(rows) {
    container.innerHTML = `
      <div class="card">
        <div class="table-toolbar">
          <div><strong>${rows.length}</strong> subscriber${rows.length === 1 ? '' : 's'}</div>
          <a class="btn btn-outline" href="/api/admin/newsletter/export">Export CSV</a>
        </div>
        ${rows.length === 0 ? '<div class="empty-state">No subscribers yet.</div>' : `
        <table>
          <thead><tr><th>Email</th><th>Subscribed</th><th></th></tr></thead>
          <tbody>${rows.map((r) => `<tr data-id="${r.id}"><td>${escapeHtml(r.email)}</td><td style="font-weight:400">${formatDate(r.subscribed_at)}</td><td><button class="btn btn-danger btn-sm del-btn">Remove</button></td></tr>`).join('')}</tbody>
        </table>`}
      </div>`;
    container.querySelectorAll('.del-btn').forEach((btn) => btn.addEventListener('click', async (e) => {
      const id = e.target.closest('tr').dataset.id;
      if (!confirmDialog('Remove this subscriber?')) return;
      try { await api.del(`/admin/newsletter/${id}`); toast('Removed', 'success'); load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }
  await load();
}

/* =============================================================================
   PRODUCTS PAGE (bespoke: category, pricing, badge, image, stock, featured)
============================================================================= */
async function renderProductsPage(container) {
  let products = [];
  let categories = [];
  let currentSearch = '';

  async function load() {
    const params = currentSearch ? `?search=${encodeURIComponent(currentSearch)}` : '';
    const [prodRes, catRes] = await Promise.all([api.get(`/admin/products${params}`), api.get('/admin/categories')]);
    products = prodRes.data;
    categories = catRes.data;
    draw();
  }

  function draw() {
    container.innerHTML = `
      <div class="card">
        <div class="table-toolbar">
          <div><strong>${products.length}</strong> product${products.length === 1 ? '' : 's'}</div>
          <div style="display:flex;gap:8px;">
            <input type="text" class="search-input" id="searchInput" placeholder="Search products…" value="${escapeHtml(currentSearch)}">
            <button class="btn btn-primary" id="addBtn">+ Add Product</button>
          </div>
        </div>
        ${products.length === 0 ? '<div class="empty-state">No products yet.</div>' : `
        <table>
          <thead><tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Badge</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${products.map((p) => `
              <tr data-id="${p.id}">
                <td>${p.image ? `<img class="table-thumb" src="${p.image.startsWith('http') ? p.image : '/' + p.image.replace(/^\//,'')}">` : '—'}</td>
                <td>${escapeHtml(p.name)}</td>
                <td><span class="pill pill-pink">${escapeHtml(p.category_slug)}</span></td>
                <td>${money(p.price)}${p.old_price ? `<div style="font-size:11px;color:var(--muted);text-decoration:line-through;">${money(p.old_price)}</div>` : ''}</td>
                <td>${p.stock <= 10 ? `<span class="pill pill-orange">${p.stock}</span>` : p.stock}</td>
                <td>${p.badge ? `<span class="pill pill-pink">${escapeHtml(p.badge)}</span>` : '—'}</td>
                <td>${p.active ? '<span class="pill pill-green">Active</span>' : '<span class="pill pill-grey">Hidden</span>'}</td>
                <td class="row-actions">
                  <button class="btn btn-outline btn-sm edit-btn">Edit</button>
                  <button class="btn btn-danger btn-sm del-btn">Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>`}
      </div>`;

    container.querySelector('#addBtn').addEventListener('click', () => openForm(null));
    let searchTimeout;
    container.querySelector('#searchInput').addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => { currentSearch = e.target.value; load(); }, 350);
    });
    container.querySelectorAll('.edit-btn').forEach((btn) => btn.addEventListener('click', (e) => openForm(products.find((p) => String(p.id) === e.target.closest('tr').dataset.id))));
    container.querySelectorAll('.del-btn').forEach((btn) => btn.addEventListener('click', async (e) => {
      const id = e.target.closest('tr').dataset.id;
      if (!confirmDialog('Delete this product? This cannot be undone.')) return;
      try { await api.del(`/admin/products/${id}`); toast('Deleted', 'success'); load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }

  function openForm(row) {
    const isEdit = !!row;
    const modalRoot = document.createElement('div');
    modalRoot.className = 'modal-backdrop';
    modalRoot.innerHTML = `
      <div class="modal" style="max-width:640px;">
        <div class="modal-header"><h3>${isEdit ? 'Edit' : 'Add'} Product</h3><button class="modal-close">&times;</button></div>
        <form id="productForm">
          <div class="form-row"><label>Product Name *</label><input type="text" name="name" required value="${escapeHtml(row?.name || '')}"></div>
          <div class="form-row"><label>Description</label><textarea name="description">${escapeHtml(row?.description || '')}</textarea></div>
          <div class="form-grid">
            <div class="form-row"><label>Category *</label>
              <select name="category_slug">
                ${categories.map((c) => `<option value="${c.slug}" ${row?.category_slug === c.slug ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-row"><label>Badge</label>
              <select name="badge">
                <option value="" ${!row?.badge ? 'selected' : ''}>None</option>
                <option value="new" ${row?.badge === 'new' ? 'selected' : ''}>New</option>
                <option value="sale" ${row?.badge === 'sale' ? 'selected' : ''}>Sale</option>
                <option value="hot" ${row?.badge === 'hot' ? 'selected' : ''}>Hot</option>
              </select>
            </div>
          </div>
          <div class="form-grid">
            <div class="form-row"><label>Price ($) *</label><input type="number" step="0.01" name="price" required value="${row?.price ?? ''}"></div>
            <div class="form-row"><label>Original Price (optional, shows strikethrough)</label><input type="number" step="0.01" name="old_price" value="${row?.old_price ?? ''}"></div>
          </div>
          <div class="form-grid">
            <div class="form-row"><label>Stock Quantity</label><input type="number" name="stock" value="${row?.stock ?? 100}"></div>
            <div class="form-row"><label>Rating (1-5)</label><input type="number" step="0.1" name="rating" value="${row?.rating ?? 5}"></div>
          </div>
          <div class="form-row" data-image-field="image" data-folder="products">
            <label>Product Image</label>
            <div class="image-picker">
              <img src="${row?.image ? (row.image.startsWith('http') ? row.image : '/' + row.image.replace(/^\//,'')) : ''}" style="${row?.image ? '' : 'display:none;'}" class="image-preview">
              <input type="file" accept="image/*" class="image-input">
              <input type="hidden" name="image" class="image-value" value="${escapeHtml(row?.image || '')}">
            </div>
            <div class="hint">Or paste an image URL directly:</div>
            <input type="text" class="image-url-input" placeholder="https://..." style="margin-top:6px;">
          </div>
          <div class="form-grid">
            <div class="checkbox-row form-row"><input type="checkbox" id="featured" name="featured" ${row?.featured ? 'checked' : ''}><label for="featured">Featured / hot pick</label></div>
            <div class="checkbox-row form-row"><input type="checkbox" id="active" name="active" ${row?.active !== 0 ? 'checked' : ''}><label for="active">Visible on website</label></div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-outline" id="cancelBtn">Cancel</button>
            <button type="submit" class="btn btn-primary" id="saveBtn">${isEdit ? 'Save Changes' : 'Create Product'}</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(modalRoot);
    modalRoot.querySelector('.modal-close').addEventListener('click', () => modalRoot.remove());
    modalRoot.querySelector('#cancelBtn').addEventListener('click', () => modalRoot.remove());
    wireImageFields(modalRoot);

    modalRoot.querySelector('#productForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const saveBtn = modalRoot.querySelector('#saveBtn');
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<span class="loading-spinner"></span> Saving…';
      const payload = {
        name: form.name.value, description: form.description.value, category_slug: form.category_slug.value,
        badge: form.badge.value || null, price: Number(form.price.value), old_price: form.old_price.value ? Number(form.old_price.value) : null,
        stock: Number(form.stock.value) || 0, rating: Number(form.rating.value) || 5,
        image: form.image.value || null, featured: form.featured.checked, active: form.active.checked,
      };
      try {
        if (isEdit) await api.put(`/admin/products/${row.id}`, payload);
        else await api.post('/admin/products', payload);
        toast('Saved successfully', 'success');
        modalRoot.remove();
        load();
      } catch (err) {
        toast(err.message, 'error');
        saveBtn.disabled = false;
        saveBtn.textContent = isEdit ? 'Save Changes' : 'Create Product';
      }
    });
  }
  await load();
}

/* =============================================================================
   HOMEPAGE CONTENT PAGE
============================================================================= */
async function renderHomepagePage(container) {
  const res = await api.get('/admin/content');
  const map = {};
  res.data.forEach((r) => { map[r.key] = r.value; });

  const keys = [
    ['hero.eyebrow', 'Hero Eyebrow Text', 'text'],
    ['hero.sub', 'Hero Subtext', 'textarea'],
    ['promo.title', 'Sale Badge Text (e.g. "UP TO 50% OFF")', 'text'],
    ['promo.desc', 'Sale Banner Description', 'text'],
    ['sale.end_datetime', 'Sale Countdown End (date & time)', 'datetime-local'],
  ];

  container.innerHTML = `
    <div class="card">
      <h3>Homepage Content</h3>
      <div class="card-desc">Hero section and sale banner text. Leave the countdown end date blank to keep the default countdown behaviour.</div>
      <form id="homepageForm">
        ${keys.map(([key, label, type]) => `
          <div class="form-row"><label>${label}</label>${type === 'textarea' ? `<textarea name="${key}">${escapeHtml(map[key] || '')}</textarea>` : `<input type="${type}" name="${key}" value="${escapeHtml(map[key] || '')}">`}</div>
        `).join('')}
        <button type="submit" class="btn btn-primary" id="saveBtn">Save</button>
      </form>
    </div>`;

  container.querySelector('#homepageForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = container.querySelector('#saveBtn');
    saveBtn.disabled = true;
    const payload = {};
    keys.forEach(([key]) => { payload[key] = e.target[key].value; });
    try { await api.put('/admin/content', payload); toast('Saved', 'success'); }
    catch (err) { toast(err.message, 'error'); }
    finally { saveBtn.disabled = false; saveBtn.textContent = 'Save'; }
  });
}

/* =============================================================================
   CONTACT INFORMATION PAGE
============================================================================= */
async function renderContactPage(container) {
  const res = await api.get('/admin/content');
  const map = {};
  res.data.forEach((r) => { map[r.key] = r.value; });

  const keys = [
    ['contact.whatsapp', 'WhatsApp Link (full https://wa.me/... URL)', 'text'],
    ['contact.instagram', 'Instagram Link', 'text'],
    ['contact.email', 'Contact Email', 'text'],
  ];

  container.innerHTML = `
    <div class="card">
      <h3>Contact Information</h3>
      <div class="card-desc">Used in the Contact section and the floating WhatsApp button across the site.</div>
      <form id="contactForm">
        ${keys.map(([key, label, type]) => `<div class="form-row"><label>${label}</label><input type="text" name="${key}" value="${escapeHtml(map[key] || '')}"></div>`).join('')}
        <button type="submit" class="btn btn-primary" id="saveBtn">Save Contact Info</button>
      </form>
    </div>`;

  container.querySelector('#contactForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = container.querySelector('#saveBtn');
    saveBtn.disabled = true;
    const payload = {};
    keys.forEach(([key]) => { payload[key] = e.target[key].value; });
    try { await api.put('/admin/content', payload); toast('Saved', 'success'); }
    catch (err) { toast(err.message, 'error'); }
    finally { saveBtn.disabled = false; saveBtn.textContent = 'Save Contact Info'; }
  });
}

/* =============================================================================
   MEDIA LIBRARY PAGE
============================================================================= */
async function renderMediaPage(container) {
  async function load() { const res = await api.get('/admin/media'); draw(res.data); }
  function draw(items) {
    container.innerHTML = `
      <div class="card">
        <div class="table-toolbar">
          <div><strong>${items.length}</strong> file${items.length === 1 ? '' : 's'}</div>
          <div><input type="file" id="mediaUpload" multiple accept="image/*" style="display:none;"><button class="btn btn-primary" id="uploadBtn">+ Upload Files</button></div>
        </div>
        ${items.length === 0 ? '<div class="empty-state">No media uploaded yet.</div>' : `
        <div class="media-grid">
          ${items.map((m) => `
            <div class="media-item" data-id="${m.id}">
              <img src="${m.path}">
              <div class="media-meta" title="${escapeHtml(m.original_name)}">${escapeHtml((m.original_name || '').slice(0, 22))}</div>
              <div class="media-actions">
                <button class="btn btn-outline btn-sm copy-btn" data-path="${m.path}">Copy URL</button>
                <button class="btn btn-danger btn-sm del-btn">Delete</button>
              </div>
            </div>`).join('')}
        </div>`}
      </div>`;

    container.querySelector('#uploadBtn').addEventListener('click', () => container.querySelector('#mediaUpload').click());
    container.querySelector('#mediaUpload').addEventListener('change', async (e) => {
      if (!e.target.files.length) return;
      try { await api.uploadFiles('media', e.target.files); toast('Uploaded successfully', 'success'); load(); }
      catch (err) { toast(err.message, 'error'); }
    });
    container.querySelectorAll('.copy-btn').forEach((btn) => btn.addEventListener('click', () => { navigator.clipboard.writeText(window.location.origin + btn.dataset.path); toast('URL copied', 'success'); }));
    container.querySelectorAll('.del-btn').forEach((btn) => btn.addEventListener('click', async (e) => {
      const id = e.target.closest('.media-item').dataset.id;
      if (!confirmDialog('Delete this file?')) return;
      try { await api.del(`/admin/media/${id}`); toast('Deleted', 'success'); load(); }
      catch (err) { toast(err.message, 'error'); }
    }));
  }
  await load();
}

/* =============================================================================
   SITE SETTINGS PAGE (+ SEO)
============================================================================= */
async function renderSettingsPage(container) {
  const [settingsRes, seoRes] = await Promise.all([api.get('/admin/settings'), api.get('/admin/seo')]);
  const settingsMap = {};
  settingsRes.data.forEach((r) => { settingsMap[r.key] = r.value; });
  const seoPages = ['home', 'shop', 'lookbook', 'contact'];
  const seoMap = {};
  seoRes.data.forEach((r) => { seoMap[r.page_key] = r; });

  container.innerHTML = `
    <div class="card">
      <h3>General Settings</h3>
      <form id="settingsForm">
        <div class="form-row"><label>Site Name</label><input type="text" name="site_name" value="${escapeHtml(settingsMap.site_name || '')}"></div>
        <div class="form-row"><label>Currency Symbol</label><input type="text" name="currency_symbol" value="${escapeHtml(settingsMap.currency_symbol || '$')}"></div>
        <button type="submit" class="btn btn-primary" id="saveSettingsBtn">Save Settings</button>
      </form>
    </div>
    <div class="card">
      <h3>SEO Metadata</h3>
      <form id="seoForm">
        ${seoPages.map((p) => `
          <div style="border-top:1px solid rgba(255,255,255,.08); padding-top:14px; margin-top:14px;">
            <strong style="text-transform:capitalize;">${p} page</strong>
            <div class="form-row"><label>Meta Title</label><input type="text" name="${p}_title" value="${escapeHtml(seoMap[p]?.title || '')}"></div>
            <div class="form-row"><label>Meta Description</label><textarea name="${p}_description">${escapeHtml(seoMap[p]?.description || '')}</textarea></div>
          </div>`).join('')}
        <button type="submit" class="btn btn-primary" id="saveSeoBtn" style="margin-top:10px;">Save SEO Metadata</button>
      </form>
    </div>`;

  container.querySelector('#settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#saveSettingsBtn');
    btn.disabled = true;
    try { await api.put('/admin/settings', { site_name: e.target.site_name.value, currency_symbol: e.target.currency_symbol.value }); toast('Settings saved', 'success'); }
    catch (err) { toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Save Settings'; }
  });

  container.querySelector('#seoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#saveSeoBtn');
    btn.disabled = true;
    try {
      await Promise.all(seoPages.map((p) => api.put(`/admin/seo/${p}`, { title: e.target[`${p}_title`].value, description: e.target[`${p}_description`].value })));
      toast('SEO metadata saved', 'success');
    } catch (err) { toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Save SEO Metadata'; }
  });
}

/* =============================================================================
   ADMINISTRATOR PROFILE PAGE
============================================================================= */
async function renderProfilePage(container) {
  const me = await api.get('/auth/me');
  const admin = me.data.admin;

  container.innerHTML = `
    <div class="card">
      <h3>Profile Details</h3>
      <form id="profileForm">
        <div class="form-row"><label>Name</label><input type="text" name="name" value="${escapeHtml(admin.name || '')}"></div>
        <div class="form-row"><label>Email</label><input type="email" name="email" value="${escapeHtml(admin.email || '')}"></div>
        <button type="submit" class="btn btn-primary" id="saveProfileBtn">Save Profile</button>
      </form>
    </div>
    <div class="card">
      <h3>Change Password</h3>
      <div class="card-desc">Choose a strong password — at least 10 characters.</div>
      <form id="passwordForm">
        <div class="form-row"><label>Current Password</label><input type="password" name="currentPassword" required></div>
        <div class="form-row"><label>New Password</label><input type="password" name="newPassword" required minlength="10"></div>
        <button type="submit" class="btn btn-primary" id="savePasswordBtn">Update Password</button>
      </form>
    </div>`;

  container.querySelector('#profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#saveProfileBtn');
    btn.disabled = true;
    try {
      await api.put('/auth/profile', { name: e.target.name.value, email: e.target.email.value });
      toast('Profile updated', 'success');
      document.getElementById('adminName').textContent = e.target.name.value;
    } catch (err) { toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Save Profile'; }
  });

  container.querySelector('#passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#savePasswordBtn');
    btn.disabled = true;
    try {
      await api.put('/auth/password', { currentPassword: e.target.currentPassword.value, newPassword: e.target.newPassword.value });
      toast('Password updated', 'success');
      e.target.reset();
    } catch (err) { toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Update Password'; }
  });
}

bootstrap();
