/* =====================================================
   ShopVault — app.js
   Features: Fetch API, Search, Category Filter,
             Sort, Modal, Cart (localStorage)
   ===================================================== */

// ── State ──────────────────────────────────────────────
let allProducts = [];
let cart = JSON.parse(localStorage.getItem('shopvault_cart')) || [];

// ── DOM References ─────────────────────────────────────
const productsGrid   = document.getElementById('productsGrid');
const statusMessage  = document.getElementById('statusMessage');
const searchInput    = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const sortSelect     = document.getElementById('sortSelect');
const modalOverlay   = document.getElementById('modalOverlay');
const modalContent   = document.getElementById('modalContent');
const modalClose     = document.getElementById('modalClose');
const cartBtn        = document.getElementById('cartBtn');
const cartCount      = document.getElementById('cartCount');
const cartSidebar    = document.getElementById('cartSidebar');
const cartClose      = document.getElementById('cartClose');
const cartOverlay    = document.getElementById('cartOverlay');
const cartItems      = document.getElementById('cartItems');
const cartTotal      = document.getElementById('cartTotal');
const clearCartBtn   = document.getElementById('clearCart');

// ── Fetch Products ─────────────────────────────────────
function fetchProducts() {
  showLoading();
  fetch('https://fakestoreapi.com/products/')
    .then(response => {
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return response.json();
    })
    .then(data => {
      allProducts = data;
      populateCategoryFilter(data);
      hideStatus();
      displayProducts(data);
    })
    .catch(error => {
      console.error('Fetch error:', error);
      showError();
    });
}

// ── Display Products ───────────────────────────────────
function displayProducts(data) {
  productsGrid.innerHTML = '';

  if (data.length === 0) {
    productsGrid.innerHTML = '<div class="no-results">😕 No products found matching your filters.</div>';
    return;
  }

  data.forEach((product, index) => {
    const card = createProductCard(product, index);
    productsGrid.appendChild(card);
  });
}

// ── Create Product Card ────────────────────────────────
function createProductCard(product, index) {
  const title = truncate(product.title, 50);
  const desc  = truncate(product.description, 60);
  const price = product.price.toFixed(2);
  const inCart = cart.some(item => item.id === product.id);

  const card = document.createElement('div');
  card.className = 'product-card';
  card.style.animationDelay = `${index * 0.05}s`;

  card.innerHTML = `
    <div class="card-image-wrap">
      <span class="category-tag">${product.category}</span>
      <img src="${product.image}" alt="${product.title}" loading="lazy" />
    </div>
    <div class="card-body">
      <p class="card-title">${title}</p>
      <p class="card-desc">${desc}</p>
      <div class="card-footer">
        <span class="card-price">$${price}</span>
        <div class="card-actions">
          <button class="btn-view" data-id="${product.id}">Details</button>
          <button class="btn-cart ${inCart ? 'added' : ''}" data-id="${product.id}">
            ${inCart ? '✓ Added' : '+ Cart'}
          </button>
        </div>
      </div>
    </div>
  `;

  // View More button
  card.querySelector('.btn-view').addEventListener('click', (e) => {
    e.stopPropagation();
    openModal(product);
  });

  // Add to Cart button
  card.querySelector('.btn-cart').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleCart(product, card.querySelector('.btn-cart'));
  });

  // Clicking card body opens modal
  card.addEventListener('click', () => openModal(product));

  return card;
}

// ── Truncate Text ──────────────────────────────────────
function truncate(text, maxLength) {
  return text.length > maxLength ? text.slice(0, maxLength) + '…' : text;
}

// ── Filter & Sort ──────────────────────────────────────
function getFilteredProducts() {
  const query    = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const sort     = sortSelect.value;

  let filtered = allProducts.filter(p => {
    const matchSearch   = p.title.toLowerCase().includes(query);
    const matchCategory = category === 'all' || p.category === category;
    return matchSearch && matchCategory;
  });

  if (sort === 'low-high')  filtered.sort((a, b) => a.price - b.price);
  if (sort === 'high-low')  filtered.sort((a, b) => b.price - a.price);

  return filtered;
}

function applyFilters() {
  displayProducts(getFilteredProducts());
}

// ── Populate Category Dropdown ─────────────────────────
function populateCategoryFilter(products) {
  const categories = [...new Set(products.map(p => p.category))];
  categories.forEach(cat => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = capitalise(cat);
    categoryFilter.appendChild(option);
  });
}

function capitalise(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ── Event Listeners (Search / Filter / Sort) ───────────
searchInput.addEventListener('input', applyFilters);
categoryFilter.addEventListener('change', applyFilters);
sortSelect.addEventListener('change', applyFilters);

// ── Modal ──────────────────────────────────────────────
function openModal(product) {
  const inCart = cart.some(item => item.id === product.id);
  const stars  = generateStars(product.rating.rate);

  modalContent.innerHTML = `
    <div class="modal-img-wrap">
      <img src="${product.image}" alt="${product.title}" />
    </div>
    <p class="modal-category">${product.category}</p>
    <h2 class="modal-title">${product.title}</h2>
    <div class="modal-price">$${product.price.toFixed(2)}</div>
    <div class="modal-rating">
      <span class="stars">${stars}</span>
      <span>${product.rating.rate} / 5 &nbsp;·&nbsp; ${product.rating.count} reviews</span>
    </div>
    <p class="modal-desc">${product.description}</p>
    <button class="modal-footer-btn ${inCart ? 'added' : ''}" id="modalCartBtn" data-id="${product.id}">
      ${inCart ? '✓ Added to Cart' : '🛒 Add to Cart'}
    </button>
  `;

  document.getElementById('modalCartBtn').addEventListener('click', () => {
    const btn = document.getElementById('modalCartBtn');
    toggleCart(product, btn, true);
  });

  modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modalOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

function generateStars(rating) {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

// ── Cart Logic ─────────────────────────────────────────
function toggleCart(product, btn, isModal = false) {
  const existingIndex = cart.findIndex(item => item.id === product.id);

  if (existingIndex !== -1) {
    // Remove from cart
    cart.splice(existingIndex, 1);
    btn.textContent   = isModal ? '🛒 Add to Cart' : '+ Cart';
    btn.classList.remove('added');
  } else {
    // Add to cart
    cart.push({ id: product.id, title: product.title, price: product.price, image: product.image });
    btn.textContent = isModal ? '✓ Added to Cart' : '✓ Added';
    btn.classList.add('added');
  }

  saveCart();
  updateCartUI();
  // Sync all card buttons
  syncCardButtons();
}

function saveCart() {
  localStorage.setItem('shopvault_cart', JSON.stringify(cart));
}

function updateCartUI() {
  cartCount.textContent = cart.length;

  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="cart-empty">Your cart is empty 🛒</p>';
    cartTotal.textContent = '$0.00';
    return;
  }

  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.title}" />
      <div class="cart-item-info">
        <p class="cart-item-title">${truncate(item.title, 45)}</p>
        <p class="cart-item-price">$${item.price.toFixed(2)}</p>
      </div>
      <button class="cart-item-remove" data-id="${item.id}" title="Remove">✕</button>
    </div>
  `).join('');

  // Remove buttons in sidebar
  cartItems.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      cart = cart.filter(item => item.id !== id);
      saveCart();
      updateCartUI();
      syncCardButtons();
    });
  });

  const total = cart.reduce((sum, item) => sum + item.price, 0);
  cartTotal.textContent = `$${total.toFixed(2)}`;
}

function syncCardButtons() {
  document.querySelectorAll('.btn-cart').forEach(btn => {
    const id = parseInt(btn.dataset.id);
    const inCart = cart.some(item => item.id === id);
    btn.textContent = inCart ? '✓ Added' : '+ Cart';
    btn.classList.toggle('added', inCart);
  });
}

// ── Cart Sidebar Toggle ────────────────────────────────
function openCart() {
  cartSidebar.classList.add('open');
  cartOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  cartSidebar.classList.remove('open');
  cartOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

cartBtn.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);
clearCartBtn.addEventListener('click', () => {
  cart = [];
  saveCart();
  updateCartUI();
  syncCardButtons();
});

// ── Status Helpers ─────────────────────────────────────
function showLoading() {
  statusMessage.classList.remove('hidden', 'error');
  statusMessage.innerHTML = '<div class="spinner"></div><p>Loading products…</p>';
}
function hideStatus() {
  statusMessage.classList.add('hidden');
}
function showError() {
  statusMessage.classList.remove('hidden');
  statusMessage.classList.add('error');
  statusMessage.innerHTML = '<p>⚠️ Failed to load data. Please try again later.</p>';
}

// ── Init ───────────────────────────────────────────────
updateCartUI();
fetchProducts();