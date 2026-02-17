/* SwiftCart (Vanilla JS + Tailwind + DaisyUI)
   API: https://fakestoreapi.com
*/

const API_BASE = 'https://fakestoreapi.com';

// ----------- helpers -----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

function formatPrice(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return '$0.00';
  return `$${num.toFixed(2)}`;
}

function clampTitle(title, max = 38) {
  if (!title) return '';
  return title.length > max ? title.slice(0, max - 1) + '…' : title;
}

function starsHTML(rate = 0) {
  const r = Math.max(0, Math.min(5, Number(rate) || 0));
  const full = Math.floor(r);
  const half = r - full >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;

  const star = (filled) => `
    <svg class="w-4 h-4 ${filled ? 'text-yellow-500' : 'text-base-300'}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.955a1 1 0 00.95.69h4.156c.969 0 1.371 1.24.588 1.81l-3.362 2.444a1 1 0 00-.364 1.118l1.286 3.955c.3.921-.755 1.688-1.54 1.118l-3.362-2.444a1 1 0 00-1.176 0l-3.362 2.444c-.784.57-1.838-.197-1.539-1.118l1.286-3.955a1 1 0 00-.364-1.118L2.07 9.382c-.783-.57-.38-1.81.588-1.81h4.156a1 1 0 00.95-.69l1.286-3.955z" />
    </svg>`;

  const halfStar = `
    <svg class="w-4 h-4 text-yellow-500" viewBox="0 0 20 20" aria-hidden="true">
      <defs>
        <linearGradient id="half">
          <stop offset="50%" stop-color="currentColor" />
          <stop offset="50%" stop-color="transparent" />
        </linearGradient>
      </defs>
      <path fill="url(#half)" stroke="currentColor" stroke-width="1" d="M10 1.8l2.1 6.2h6.6l-5.3 3.8 2.1 6.2L10 14.2 4.5 18l2.1-6.2L1.3 8h6.6L10 1.8z" />
    </svg>`;

  return `
    <div class="flex items-center gap-1">
      ${Array.from({ length: full }, () => star(true)).join('')}
      ${half ? halfStar : ''}
      ${Array.from({ length: empty }, () => star(false)).join('')}
    </div>`;
}

// ----------- cart (localStorage) -----------
const CART_KEY = 'swiftcart_cart_v1';

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function cartCount() {
  return getCart().reduce((sum, it) => sum + (it.qty || 0), 0);
}

function addToCart(product) {
  const cart = getCart();
  const idx = cart.findIndex((x) => x.id === product.id);
  if (idx >= 0) cart[idx].qty += 1;
  else cart.push({
    id: product.id,
    title: product.title,
    price: product.price,
    image: product.image,
    qty: 1,
  });
  setCart(cart);
  updateCartUI();
  toast('Added to cart');
}

function removeFromCart(id) {
  const cart = getCart().filter((x) => x.id !== id);
  setCart(cart);
  updateCartUI();
}

function changeQty(id, delta) {
  const cart = getCart();
  const item = cart.find((x) => x.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    setCart(cart.filter((x) => x.id !== id));
  } else {
    setCart(cart);
  }
  updateCartUI();
}

function cartTotal() {
  return getCart().reduce((sum, it) => sum + (Number(it.price) || 0) * (it.qty || 0), 0);
}

// ----------- UI: navbar/cart/footer -----------
function setActiveNav() {
  const path = location.pathname.split('/').pop() || 'index.html';
  $$('[data-nav]').forEach((a) => {
    const target = a.getAttribute('href');
    a.classList.toggle('text-primary', target === path);
    a.classList.toggle('font-semibold', target === path);
  });
}

function updateCartUI() {
  const countEls = $$('[data-cart-count]');
  const count = cartCount();
  countEls.forEach((el) => (el.textContent = String(count)));

  // cart modal list
  const list = $('#cart-items');
  const empty = $('#cart-empty');
  const totalEl = $('#cart-total');
  if (!list || !empty || !totalEl) return;

  const cart = getCart();
  if (!cart.length) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    list.innerHTML = cart
      .map(
        (it) => `
        <div class="flex gap-3 items-center p-3 rounded-2xl bg-base-200">
          <img src="${it.image}" alt="${escapeHTML(it.title)}" class="w-14 h-14 object-contain bg-base-100 rounded-xl p-1" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium clamp-1">${escapeHTML(it.title)}</p>
            <p class="text-xs text-base-content/70">${formatPrice(it.price)} × ${it.qty}</p>
          </div>
          <div class="flex items-center gap-2">
            <button class="btn btn-xs" data-cart-dec="${it.id}">−</button>
            <span class="text-sm w-6 text-center">${it.qty}</span>
            <button class="btn btn-xs" data-cart-inc="${it.id}">+</button>
            <button class="btn btn-xs btn-ghost" title="Remove" data-cart-remove="${it.id}">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18"/>
                <path d="M8 6V4h8v2"/>
                <path d="M6 6l1 16h10l1-16"/>
                <path d="M10 11v6"/>
                <path d="M14 11v6"/>
              </svg>
            </button>
          </div>
        </div>`
      )
      .join('');
  }

  totalEl.textContent = formatPrice(cartTotal());
}

function bindCartEvents() {
  const modal = $('#cart-modal');
  if (!modal) return;

  modal.addEventListener('click', (e) => {
    const inc = e.target.closest('[data-cart-inc]');
    const dec = e.target.closest('[data-cart-dec]');
    const rem = e.target.closest('[data-cart-remove]');
    if (inc) return changeQty(Number(inc.dataset.cartInc), 1);
    if (dec) return changeQty(Number(dec.dataset.cartDec), -1);
    if (rem) return removeFromCart(Number(rem.dataset.cartRemove));
  });

  const checkoutBtn = $('#cart-checkout');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      toast('Checkout is demo-only 🙂');
    });
  }
}

function setYear() {
  const y = $('#year');
  if (y) y.textContent = String(new Date().getFullYear());
}

// ----------- toast -----------
function ensureToastHost() {
  let host = $('#toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-host';
    host.className = 'toast toast-end z-[9999]';
    document.body.appendChild(host);
  }
  return host;
}

function toast(message) {
  const host = ensureToastHost();
  const item = document.createElement('div');
  item.className = 'alert alert-success shadow';
  item.innerHTML = `<span>${escapeHTML(message)}</span>`;
  host.appendChild(item);
  setTimeout(() => item.remove(), 2200);
}

function escapeHTML(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// ----------- page: Home -----------
async function initHome() {
  const grid = $('#trending-grid');
  if (!grid) return;

  grid.innerHTML = skeletonCards(3);

  try {
    const products = await fetchJSON(`${API_BASE}/products`);

    // top-rated: sort by rating.rate desc
    const top = [...products]
      .sort((a, b) => (b?.rating?.rate || 0) - (a?.rating?.rate || 0))
      .slice(0, 3);

    grid.innerHTML = top.map((p) => productCardHTML(p, { compact: true })).join('');

    // bind buttons
    grid.addEventListener('click', async (e) => {
      const detailsBtn = e.target.closest('[data-details-id]');
      const addBtn = e.target.closest('[data-add-id]');
      if (addBtn) {
        const id = Number(addBtn.dataset.addId);
        const prod = top.find((x) => x.id === id) || (await fetchJSON(`${API_BASE}/products/${id}`));
        return addToCart(prod);
      }
      if (detailsBtn) {
        const id = Number(detailsBtn.dataset.detailsId);
        const prod = top.find((x) => x.id === id) || (await fetchJSON(`${API_BASE}/products/${id}`));
        return openDetailsModal(prod);
      }
    });
  } catch (err) {
    grid.innerHTML = `<div class="col-span-full alert alert-error">Failed to load trending products.</div>`;
    console.error(err);
  }
}

// ----------- page: Products -----------
async function initProducts() {
  const catWrap = $('#category-wrap');
  const grid = $('#products-grid');
  if (!catWrap || !grid) return;

  // load categories
  catWrap.innerHTML = skeletonPills(6);
  try {
    const categories = await fetchJSON(`${API_BASE}/products/categories`);
    const all = ['all', ...categories];

    catWrap.innerHTML = all
      .map(
        (c) => `
        <button class="btn btn-sm btn-outline rounded-full cat-btn" data-category="${c}">${labelCategory(c)}</button>`
      )
      .join('');

    // default: all
    await loadAndRenderProducts('all');
    setActiveCategory('all');

    catWrap.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      const cat = btn.dataset.category;
      setActiveCategory(cat);
      await loadAndRenderProducts(cat);
    });

    // card actions
    grid.addEventListener('click', async (e) => {
      const detailsBtn = e.target.closest('[data-details-id]');
      const addBtn = e.target.closest('[data-add-id]');

      if (addBtn) {
        const id = Number(addBtn.dataset.addId);
        const prod = await fetchJSON(`${API_BASE}/products/${id}`);
        return addToCart(prod);
      }

      if (detailsBtn) {
        const id = Number(detailsBtn.dataset.detailsId);
        const prod = await fetchJSON(`${API_BASE}/products/${id}`);
        return openDetailsModal(prod);
      }
    });
  } catch (err) {
    catWrap.innerHTML = `<div class="alert alert-error">Failed to load categories.</div>`;
    console.error(err);
  }

  async function loadAndRenderProducts(category) {
    grid.innerHTML = skeletonCards(12);
    try {
      const url =
        category === 'all'
          ? `${API_BASE}/products`
          : `${API_BASE}/products/category/${encodeURIComponent(category)}`;
      const products = await fetchJSON(url);
      grid.innerHTML = products.map((p) => productCardHTML(p)).join('');
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full alert alert-error">Failed to load products.</div>`;
      console.error(err);
    }
  }

  function setActiveCategory(category) {
    $$('.cat-btn', catWrap).forEach((b) => {
      b.dataset.active = String(b.dataset.category === category);
    });
  }
}

function labelCategory(c) {
  if (c === 'all') return 'All';
  if (!c) return '';
  // nice labels
  const map = {
    electronics: 'Electronics',
    jewelery: 'Jewelery',
    "men's clothing": "Men's Clothing",
    "women's clothing": "Women's Clothing",
  };
  return map[c] || c;
}

// ----------- modal: product details -----------
function openDetailsModal(p) {
  const modal = $('#details-modal');
  const box = $('#details-box');
  if (!modal || !box) return;

  box.innerHTML = `
    <div class="flex gap-5 flex-col md:flex-row">
      <div class="md:w-5/12">
        <div class="bg-base-200 rounded-2xl p-6">
          <img src="${p.image}" alt="${escapeHTML(p.title)}" class="w-full h-56 object-contain" />
        </div>
      </div>

      <div class="md:w-7/12">
        <div class="flex items-start justify-between gap-3">
          <h3 class="text-xl font-bold leading-snug">${escapeHTML(p.title)}</h3>
          <span class="badge badge-primary badge-outline">${escapeHTML(labelCategory(p.category))}</span>
        </div>

        <div class="mt-2 flex items-center gap-3">
          <p class="text-2xl font-extrabold text-primary">${formatPrice(p.price)}</p>
          <div class="flex items-center gap-2">
            ${starsHTML(p?.rating?.rate)}
            <span class="text-sm text-base-content/70">${Number(p?.rating?.rate || 0).toFixed(1)} (${p?.rating?.count || 0})</span>
          </div>
        </div>

        <p class="mt-4 text-base-content/80 leading-relaxed">${escapeHTML(p.description || '')}</p>

        <div class="mt-6 flex gap-3 flex-wrap">
          <button class="btn btn-primary" id="modal-add">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 6h15l-1.5 9h-12z"/>
              <path d="M6 6l-2-3H1"/>
              <circle cx="9" cy="21" r="1"/>
              <circle cx="18" cy="21" r="1"/>
            </svg>
            Add to Cart
          </button>
          <button class="btn btn-outline" id="modal-buy">Buy Now</button>
        </div>
      </div>
    </div>
  `;

  modal.showModal();

  $('#modal-add')?.addEventListener('click', () => addToCart(p), { once: true });
  $('#modal-buy')?.addEventListener(
    'click',
    () => {
      addToCart(p);
      toast('Added! (Demo buy)');
    },
    { once: true }
  );
}

// ----------- card html -----------
function productCardHTML(p, opts = {}) {
  const compact = Boolean(opts.compact);
  return `
  <div class="card bg-base-100 shadow product-card border border-base-200 rounded-3xl overflow-hidden">
    <figure class="bg-base-200 p-6">
      <img src="${p.image}" alt="${escapeHTML(p.title)}" class="h-44 w-full object-contain" />
    </figure>
    <div class="card-body p-5">
      <div class="flex items-center justify-between gap-3">
        <span class="badge badge-primary badge-outline">${escapeHTML(labelCategory(p.category))}</span>
        <div class="flex items-center gap-2">
          ${starsHTML(p?.rating?.rate)}
          <span class="text-xs text-base-content/70">${Number(p?.rating?.rate || 0).toFixed(1)} (${p?.rating?.count || 0})</span>
        </div>
      </div>

      <h3 class="font-semibold ${compact ? 'text-base' : 'text-[15px]'} leading-snug clamp-2">${escapeHTML(clampTitle(p.title, compact ? 48 : 55))}</h3>
      <p class="text-lg font-extrabold">${formatPrice(p.price)}</p>

      <div class="card-actions justify-between mt-2">
        <button class="btn btn-sm btn-outline" data-details-id="${p.id}">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
          Details
        </button>
        <button class="btn btn-sm btn-primary" data-add-id="${p.id}">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 6h15l-1.5 9h-12z"/>
            <path d="M6 6l-2-3H1"/>
            <circle cx="9" cy="21" r="1"/>
            <circle cx="18" cy="21" r="1"/>
          </svg>
          Add
        </button>
      </div>
    </div>
  </div>`;
}

// ----------- skeletons -----------
function skeletonCards(n = 8) {
  return Array.from({ length: n })
    .map(
      () => `
      <div class="card bg-base-100 shadow border border-base-200 rounded-3xl overflow-hidden">
        <div class="h-52 skeleton-box"></div>
        <div class="p-5 space-y-3">
          <div class="h-4 w-24 rounded-xl skeleton-box"></div>
          <div class="h-4 w-full rounded-xl skeleton-box"></div>
          <div class="h-4 w-2/3 rounded-xl skeleton-box"></div>
          <div class="h-6 w-24 rounded-xl skeleton-box"></div>
          <div class="flex justify-between gap-3">
            <div class="h-9 w-24 rounded-2xl skeleton-box"></div>
            <div class="h-9 w-24 rounded-2xl skeleton-box"></div>
          </div>
        </div>
      </div>`
    )
    .join('');
}

function skeletonPills(n = 6) {
  return Array.from({ length: n })
    .map(() => `<div class="h-9 w-24 rounded-full skeleton-box"></div>`)
    .join('');
}

// ----------- boot -----------
document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();
  setYear();
  updateCartUI();
  bindCartEvents();

  // open cart
  $$('[data-open-cart]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('#cart-modal')?.showModal();
    });
  });

  // modal close on overlay click
  const detailsModal = $('#details-modal');
  if (detailsModal) {
    detailsModal.addEventListener('click', (e) => {
      const rect = $('#details-box')?.getBoundingClientRect();
      if (!rect) return;
      const inBox = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (!inBox) detailsModal.close();
    });
  }

  const page = document.body.dataset.page;
  if (page === 'home') initHome();
  if (page === 'products') initProducts();
});
