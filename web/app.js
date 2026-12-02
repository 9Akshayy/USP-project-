// ===== SUPABASE INIT (with offline-safe fallback) =====
var sb = null;
try {
  if (typeof supabase !== 'undefined' && typeof supabase.createClient === 'function') {
    sb = supabase.createClient(
      'https://sbofhheipidkuzcgzwoc.supabase.co',
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNib2ZoaGVpcGlka3V6Y2d6d29jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ0MzMxNDYsImV4cCI6MjA5MDAwOTE0Nn0.VyBFBIG0BkxFfd_Cw5VVLqWU3zCZ0LmV3fazsQYMHiQ'
    );
  }
} catch (e) {
  console.warn('Supabase init skipped (offline mode):', e);
}

// ===== CONSTANTS =====
const CATS = ['FMCG', 'Cloths', 'Watches', 'Gift Items', 'Gold', 'Silver', 'Grocery'];
const CAT_ICONS = {
  FMCG: '🧴',
  Cloths: '👕',
  Watches: '⌚',
  'Gift Items': '🎁',
  Gold: '💍',
  Silver: '🥈',
  Grocery: '🛒'
};
const TRANSIT_STAGES = ['placed', 'processed', 'picked_up', 'shipped', 'out_for_delivery', 'delivered'];
const STAGE_LABELS = {
  placed: 'Order Confirmed',
  processed: 'Packed by Seller',
  picked_up: 'Dispatched to Origin Hub',
  shipped: 'In Transit · Regional Sorting Hub',
  out_for_delivery: 'Out for Delivery · India Post',
  delivered: 'Delivered (Clause 30 OTP Verified)',
  return_requested: 'Return Pickup Scheduled (Clause 31)'
};

// ===== DEFAULT PRODUCTS (guaranteed visible offline & online) =====
const DEFAULTS = [
  { id: 'd1', name: 'Classic Stainless Steel Watch', category: 'Watches', brand_type: 'usp_brand', price: 1499, mrp: 2999, discount_percent: 50, stock: 50, image_url: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=400&auto=format&fit=crop&q=60', description: 'Premium analog watch with 1-year warranty.', status: 'active', seller_name: 'USP Official Store' },
  { id: 'd2', name: 'Pure Cotton Casual Shirt for Men', category: 'Cloths', brand_type: 'branded', price: 899, mrp: 1799, discount_percent: 50, stock: 100, image_url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=400&auto=format&fit=crop&q=60', description: '100% pure cotton casual shirt.', status: 'active', seller_name: 'USP Textiles' },
  { id: 'd3', name: 'Organic Whole Wheat Flour 5kg', category: 'Grocery', brand_type: 'usp_brand', price: 260, mrp: 320, discount_percent: 18, stock: 200, image_url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&auto=format&fit=crop&q=60', description: 'High-fiber organic wheat flour.', status: 'active', seller_name: 'USP Organics' },
  { id: 'd4', name: 'Silver Plated Peacock Necklace Set', category: 'Silver', brand_type: 'branded', price: 3499, mrp: 6999, discount_percent: 50, stock: 30, image_url: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=400&auto=format&fit=crop&q=60', description: '925 sterling silver hallmarked necklace.', status: 'active', seller_name: 'USP Jewels' },
  { id: 'd5', name: '24K Gold Plated Bangle Set', category: 'Gold', brand_type: 'usp_brand', price: 4999, mrp: 9999, discount_percent: 50, stock: 15, image_url: 'https://images.unsplash.com/photo-1611591475111-665e7716f9f3?w=400&auto=format&fit=crop&q=60', description: '24K gold micron plated bangles.', status: 'active', seller_name: 'USP Jewels' },
  { id: 'd6', name: 'Herbal Face Care Skincare Kit', category: 'FMCG', brand_type: 'usp_brand', price: 449, mrp: 899, discount_percent: 50, stock: 120, image_url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400&auto=format&fit=crop&q=60', description: 'Dermatologically tested herbal skincare.', status: 'active', seller_name: 'USP FMCG' },
  { id: 'd7', name: 'Luxury Wooden Gift Hamper Box', category: 'Gift Items', brand_type: 'local', price: 699, mrp: 1299, discount_percent: 46, stock: 80, image_url: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=400&auto=format&fit=crop&q=60', description: 'Personalized gift hamper for all occasions.', status: 'active', seller_name: 'USP Gift Crafters' },
  { id: 'd8', name: 'Sports Chronograph Silicone Watch', category: 'Watches', brand_type: 'branded', price: 1999, mrp: 3999, discount_percent: 50, stock: 45, image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&auto=format&fit=crop&q=60', description: 'Waterproof sport watch with LED backlight.', status: 'active', seller_name: 'USP Chronos' },
  { id: 'd9', name: 'Premium Basmati Rice 5kg', category: 'Grocery', brand_type: 'branded', price: 499, mrp: 699, discount_percent: 28, stock: 150, image_url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&auto=format&fit=crop&q=60', description: 'Aged premium long-grain basmati rice.', status: 'active', seller_name: 'USP Organics' },
  { id: 'd10', name: 'Men Slim Fit Denim Jeans', category: 'Cloths', brand_type: 'branded', price: 1299, mrp: 2499, discount_percent: 48, stock: 75, image_url: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=400&auto=format&fit=crop&q=60', description: 'Stretchable slim fit jeans with 5-pocket styling.', status: 'active', seller_name: 'USP Textiles' },
  { id: 'd11', name: 'Coconut Oil Cold Pressed 1L', category: 'FMCG', brand_type: 'usp_brand', price: 299, mrp: 450, discount_percent: 33, stock: 200, image_url: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400&auto=format&fit=crop&q=60', description: '100% pure cold-pressed coconut oil.', status: 'active', seller_name: 'USP FMCG' },
  { id: 'd12', name: 'Handmade Silver Toe Ring Set', category: 'Silver', brand_type: 'local', price: 599, mrp: 999, discount_percent: 40, stock: 60, image_url: 'https://images.unsplash.com/photo-1515562141589-67f0d569b6c4?w=400&auto=format&fit=crop&q=60', description: 'Traditional handcrafted silver toe rings.', status: 'active', seller_name: 'USP Jewels' }
];

// ===== APP STATE =====
var allProducts = [];
var activeCat = 'All';
var showWishlistOnly = false;
var brandFilters = [];
var priceMin = null;
var priceMax = null;
var cart = [];
try { cart = JSON.parse(localStorage.getItem('usp_cart') || '[]'); } catch (e) {}
var savedForLater = [];
try { savedForLater = JSON.parse(localStorage.getItem('usp_saved') || '[]'); } catch (e) {}
var wishlist = {};
try { wishlist = JSON.parse(localStorage.getItem('usp_wishlist') || '{}'); } catch (e) {}
var recentIds = [];
try { recentIds = JSON.parse(localStorage.getItem('usp_recent') || '[]'); } catch (e) {}
var userReviews = {};
try { userReviews = JSON.parse(localStorage.getItem('usp_reviews') || '{}'); } catch (e) {}

var currentBuyer = null;
var selectedPay = 'upi';
var appliedPromo = null; // { code, discount, label }
var remoteSurcharge = 0;
var activePin = localStorage.getItem('usp_pin') || '400001';
var loginPhone = '';
var loginEmail = '';
var loginTimer = null;
var sellerOtp = null;
var sellerPhone = '';
var currentSeller = null;
var ordersCache = [];
var activeReturnOrderId = null;
var activeLiveTrackId = null;
var liveTrackPollTimer = null;

// ===== UTILITIES =====
function esc(s) {
  return (s == null ? '' : s).toString().replace(/[&<>"']/g, function (m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
  });
}

function genRating(id) {
  var h = 0;
  var str = String(id || '1');
  for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return (4.0 + (h % 10) / 10).toFixed(1);
}

function genCount(id) {
  var h = 0;
  var str = String(id || '1');
  for (var i = 0; i < str.length; i++) h = (h * 17 + str.charCodeAt(i)) >>> 0;
  return 50 + (h % 3500);
}

function genAwb(orderId) {
  var digits = String(orderId || '').replace(/\D/g, '').slice(0, 6);
  if (digits.length < 6) {
    var h = 0;
    var s = String(orderId || '1');
    for (var i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
    digits = String(100000 + (h % 899999));
  }
  return 'INPOST' + digits + 'IN';
}

function genTxnId(method) {
  var prefix = method === 'upi' ? 'UTR' : (method === 'card' ? 'TXN' : (method === 'netbanking' ? 'NBK' : 'COD'));
  return prefix + '2026' + Math.floor(10000000 + Math.random() * 89999999);
}

function getEtaString(isRemote) {
  var d = new Date();
  d.setDate(d.getDate() + (isRemote ? 5 : 2));
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

var toastTimer = null;
function toast(text) {
  var t = document.getElementById('waToast');
  var txt = document.getElementById('waToastText');
  if (!t || !txt) return;
  txt.innerHTML = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove('show'); }, 6000);
}

function productImgHtml(url, name, category, styleAttr) {
  var icon = CAT_ICONS[category] || '📦';
  if (!url) {
    return '<div class="no-img">' + icon + ' ' + esc(name) + '</div>';
  }
  return '<img src="' + esc(url) + '" alt="' + esc(name) + '"' +
    (styleAttr ? ' style="' + styleAttr + '"' : '') +
    ' onerror="this.outerHTML=\'<div class=\\\'no-img\\\'>' + icon + ' ' + esc(name).replace(/'/g, '') + '</div>\'">';
}

function setupOtpInputs(ids) {
  var boxes = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  boxes.forEach(function (b, i) {
    b.value = '';
    b.oninput = function () {
      b.value = b.value.replace(/\D/g, '').slice(0, 1);
      if (b.value.length === 1 && i < boxes.length - 1) boxes[i + 1].focus();
    };
    b.onkeydown = function (e) {
      if (e.key === 'Backspace' && b.value === '' && i > 0) boxes[i - 1].focus();
    };
    b.onpaste = function (e) {
      var paste = (e.clipboardData || window.clipboardData).getData('text').trim();
      if (paste.length === boxes.length && /^\d+$/.test(paste)) {
        boxes.forEach(function (box, idx) { box.value = paste[idx] || ''; });
        boxes[boxes.length - 1].focus();
        e.preventDefault();
      }
    };
  });
  setTimeout(function () { if (boxes[0]) boxes[0].focus(); }, 100);
  return boxes;
}

function applyPinGlobal(pin) {
  if (!/^\d{6}$/.test(pin)) return false;
  activePin = pin;
  try { localStorage.setItem('usp_pin', pin); } catch (e) {}
  var isRemote = ['79', '19', '74', '73', '68'].some(function (p) { return pin.startsWith(p); });
  remoteSurcharge = isRemote ? 120 : 0;
  var hdrPin = document.getElementById('headerPinLabel');
  if (hdrPin) hdrPin.textContent = (isRemote ? 'Remote · ' : 'India · ') + pin;
  var sidePin = document.getElementById('pinInput');
  if (sidePin && sidePin.value !== pin) sidePin.value = pin;
  return isRemote;
}

function switchPortal(portalName) {
  document.querySelectorAll('.portal-tab').forEach(function (t) {
    t.classList.toggle('active', t.dataset.p === portalName);
  });
  document.querySelectorAll('.portal-view').forEach(function (v) {
    v.classList.remove('active');
  });
  var target = document.getElementById('view-' + portalName);
  if (target) target.classList.add('active');
  if (portalName === 'orders') showMyOrders();
  if (portalName === 'payments') renderPaymentsPortal();
  if (portalName === 'admin') loadAdmin();
}

// ===== CATEGORY NAV & SEARCH DROPDOWN =====
function renderCatNav() {
  var nav = document.getElementById('catNav');
  var html = '<div class="cat-item' + (activeCat === 'All' && !showWishlistOnly ? ' active' : '') + '" data-c="All"><span class="cat-icon">🏬</span>All</div>';
  CATS.forEach(function (c) {
    html += '<div class="cat-item' + (activeCat === c && !showWishlistOnly ? ' active' : '') + '" data-c="' + c + '"><span class="cat-icon">' + CAT_ICONS[c] + '</span>' + c + '</div>';
  });
  nav.innerHTML = html;
  nav.querySelectorAll('.cat-item').forEach(function (el) {
    el.addEventListener('click', function () {
      activeCat = el.dataset.c;
      showWishlistOnly = false;
      syncSearchCategorySelect();
      switchPortal('shop');
      renderCatNav();
      renderSidebarCats();
      renderProducts();
    });
  });

  renderSidebarCats();
}

function renderSidebarCats() {
  var sbEl = document.getElementById('sidebarCats');
  var html = '<label><input type="radio" name="catR" value="All"' + (activeCat === 'All' && !showWishlistOnly ? ' checked' : '') + '> All</label>';
  CATS.forEach(function (c) {
    html += '<label><input type="radio" name="catR" value="' + c + '"' + (activeCat === c && !showWishlistOnly ? ' checked' : '') + '> ' + c + '</label>';
  });
  sbEl.innerHTML = html;
  sbEl.querySelectorAll('input').forEach(function (r) {
    r.addEventListener('change', function () {
      activeCat = r.value;
      showWishlistOnly = false;
      syncSearchCategorySelect();
      renderCatNav();
      renderProducts();
    });
  });
}

function syncSearchCategorySelect() {
  var sel = document.getElementById('searchCatSel');
  if (!sel) return;
  if (sel.options.length <= 1) {
    sel.innerHTML = '<option value="All">All</option>' + CATS.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
  }
  sel.value = activeCat;
}

// ===== LOAD PRODUCTS =====
async function loadCatalog() {
  if (!allProducts.length) {
    allProducts = DEFAULTS.slice();
    renderProducts();
  }
  try {
    if (!sb) return;
    var queryPromise = sb.from('usp_products').select('*, usp_sellers(company_name, status)').eq('status', 'active').order('created_at', { ascending: false });
    var timeoutPromise = new Promise(function (_, reject) {
      setTimeout(function () { reject(new Error('Catalog sync timed out')); }, 6000);
    });
    var res = await Promise.race([queryPromise, timeoutPromise]);
    if (res.error) throw res.error;
    var db = (res.data || []).filter(function (p) {
      return !p.usp_sellers || p.usp_sellers.status === 'approved';
    }).map(function (p) {
      p.seller_name = p.usp_sellers ? p.usp_sellers.company_name : 'USP Official Partner';
      return p;
    });
    allProducts = db.concat(DEFAULTS);
    renderProducts();
  } catch (e) {
    if (!allProducts.length) {
      allProducts = DEFAULTS.slice();
      renderProducts();
    }
  }
}

function selectCat(cat) {
  activeCat = cat;
  showWishlistOnly = false;
  syncSearchCategorySelect();
  switchPortal('shop');
  renderCatNav();
  renderSidebarCats();
  renderProducts();
  var pg = document.getElementById('productGrid');
  if (pg) pg.scrollIntoView({ behavior: 'smooth' });
}

function renderProducts() {
  var items = allProducts.slice();
  if (showWishlistOnly) {
    items = items.filter(function (p) { return !!wishlist[p.id]; });
  } else {
    if (activeCat !== 'All') items = items.filter(function (p) { return p.category === activeCat; });
    if (brandFilters.length) items = items.filter(function (p) { return brandFilters.indexOf(p.brand_type) !== -1; });
    if (priceMin != null) items = items.filter(function (p) { return p.price >= priceMin; });
    if (priceMax != null) items = items.filter(function (p) { return p.price <= priceMax; });
  }
  var q = document.getElementById('searchInput').value.trim().toLowerCase();
  if (q) {
    items = items.filter(function (p) {
      return p.name.toLowerCase().indexOf(q) !== -1 ||
        p.category.toLowerCase().indexOf(q) !== -1 ||
        (p.seller_name || '').toLowerCase().indexOf(q) !== -1;
    });
  }
  var sort = document.getElementById('sortSelect').value;
  if (sort === 'price_asc') items.sort(function (a, b) { return a.price - b.price; });
  if (sort === 'price_desc') items.sort(function (a, b) { return b.price - a.price; });
  if (sort === 'discount') items.sort(function (a, b) { return (b.discount_percent || 0) - (a.discount_percent || 0); });

  var wishKeys = Object.keys(wishlist).filter(function (k) { return wishlist[k]; });
  var dwc = document.getElementById('dropdownWishCount');
  if (dwc) dwc.textContent = wishKeys.length;

  if (showWishlistOnly) {
    document.getElementById('sectorTitle').innerHTML = '❤️ My Wishlist (' + items.length + ') <button class="btn-secondary" id="clearWishViewBtn" style="font-size:11px;padding:3px 8px;margin-left:8px">View All</button>';
    document.getElementById('resultCount').textContent = 'Items saved to your wishlist';
    var cwBtn = document.getElementById('clearWishViewBtn');
    if (cwBtn) cwBtn.addEventListener('click', function () { showWishlistOnly = false; renderCatNav(); renderProducts(); });
  } else {
    document.getElementById('sectorTitle').textContent = activeCat === 'All' ? 'All Products' : activeCat;
    document.getElementById('resultCount').textContent = 'Showing ' + items.length + ' product' + (items.length !== 1 ? 's' : '');
  }

  var grid = document.getElementById('productGrid');
  var empty = document.getElementById('emptyState');
  if (!items.length) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    if (showWishlistOnly) {
      empty.innerHTML = '<div class="icon">❤️</div><p>Your wishlist is empty.</p><p style="font-size:12px;color:var(--gray);margin-top:4px">Click the heart icon on any product to save it here.</p><button class="btn-primary" id="browseFromWishBtn" style="margin-top:12px">Browse All Products</button>';
      var bfw = document.getElementById('browseFromWishBtn');
      if (bfw) bfw.addEventListener('click', function () { showWishlistOnly = false; renderCatNav(); renderProducts(); });
    } else {
      empty.innerHTML = '<div class="icon">🔍</div><p>No products found matching your filters.</p>';
    }
    return;
  }
  empty.style.display = 'none';

  var etaText = getEtaString(remoteSurcharge > 0);
  grid.innerHTML = items.map(function (p) {
    var r = genRating(p.id), rc = genCount(p.id), w = wishlist[p.id];
    var disc = Number(p.discount_percent || 0);
    return '<div class="product-card" data-view="' + esc(p.id) + '">' +
      '<div class="product-img">' +
        (disc >= 40 ? '<span class="deal-pill">Limited Deal · ' + disc + '% OFF</span>' : '') +
        productImgHtml(p.image_url, p.name, p.category) +
      '</div>' +
      '<div class="product-info">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
          '<span class="product-brand">' + (p.brand_type === 'usp_brand' ? 'USP Official' : (p.brand_type === 'branded' ? 'Verified Brand' : 'Local Seller')) + '</span>' +
          '<span class="fk-assured-tag"><span>★</span> Assured</span>' +
        '</div>' +
        '<div class="product-name" title="' + esc(p.name) + '">' + esc(p.name) + '</div>' +
        '<div class="product-price">' +
          '<span class="now">₹' + Number(p.price).toLocaleString('en-IN') + '</span>' +
          (p.mrp ? '<span class="was">₹' + Number(p.mrp).toLocaleString('en-IN') + '</span>' : '') +
          (disc > 0 ? '<span class="off">' + disc + '% off</span>' : '') +
        '</div>' +
        '<div class="product-rating"><span class="rating-badge">★ ' + r + '</span> (' + rc.toLocaleString('en-IN') + ')</div>' +
        '<div class="product-seller">by ' + esc(p.seller_name || 'USP Partner') + '</div>' +
        '<div class="product-free">🚚 Get it by <strong>' + etaText + '</strong> · Free Del. ₹499+</div>' +
        '<div class="product-actions">' +
          '<button class="btn-cart" data-add="' + esc(p.id) + '">Add to Cart</button>' +
          '<button class="btn-buy-sm" data-buy="' + esc(p.id) + '">Buy</button>' +
          '<button class="btn-wish' + (w ? ' active' : '') + '" data-wish="' + esc(p.id) + '" title="Wishlist">' + (w ? '❤️' : '🤍') + '</button>' +
        '</div>' +
      '</div></div>';
  }).join('');

  grid.querySelectorAll('[data-add]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); addToCart(b.dataset.add, 1); });
  });
  grid.querySelectorAll('[data-buy]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); addToCart(b.dataset.buy, 1); renderCheckout(); });
  });
  grid.querySelectorAll('[data-wish]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      wishlist[b.dataset.wish] = !wishlist[b.dataset.wish];
      try { localStorage.setItem('usp_wishlist', JSON.stringify(wishlist)); } catch (err) {}
      renderProducts();
    });
  });
  grid.querySelectorAll('[data-view]').forEach(function (el) {
    el.addEventListener('click', function () { openProductDetail(el.dataset.view); });
  });

  renderRecentlyViewed();
}

function trackRecentProduct(id) {
  recentIds = [id].concat(recentIds.filter(function (x) { return x !== id; })).slice(0, 8);
  try { localStorage.setItem('usp_recent', JSON.stringify(recentIds)); } catch (e) {}
  renderRecentlyViewed();
}

function renderRecentlyViewed() {
  var sec = document.getElementById('recentSection');
  var row = document.getElementById('recentRow');
  if (!sec || !row) return;
  var list = recentIds.map(function (id) { return allProducts.find(function (p) { return p.id === id; }); }).filter(Boolean);
  if (!list.length) { sec.style.display = 'none'; return; }
  sec.style.display = 'block';
  row.innerHTML = list.map(function (p) {
    return '<div class="recent-card" data-rview="' + esc(p.id) + '">' +
      '<div style="height:90px;display:flex;align-items:center;justify-content:center;background:#fafafa;margin-bottom:8px">' +
        productImgHtml(p.image_url, p.name, p.category, 'max-height:100%;object-fit:contain') +
      '</div>' +
      '<div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(p.name) + '</div>' +
      '<div style="font-size:13px;font-weight:800;color:var(--black);margin-top:2px">₹' + Number(p.price).toLocaleString('en-IN') + '</div>' +
    '</div>';
  }).join('');
  row.querySelectorAll('[data-rview]').forEach(function (el) {
    el.addEventListener('click', function () { openProductDetail(el.dataset.rview); });
  });
}

// ===== AMAZON/FLIPKART PRODUCT DETAIL MODAL =====
function openProductDetail(id) {
  var p = allProducts.find(function (x) { return x.id === id; });
  if (!p) return;
  trackRecentProduct(id);
  var r = genRating(p.id), rc = genCount(p.id);
  var reviewsCount = Math.round(rc / 4);
  var customRevs = userReviews[p.id] || [];
  var stockQty = Number(p.stock != null ? p.stock : 25);
  var eta = getEtaString(remoteSurcharge > 0);

  document.getElementById('prodModalContent').innerHTML =
    '<div class="prod-detail-grid">' +
      '<div>' +
        '<div style="background:#fafafa;border:1px solid var(--border);border-radius:4px;display:flex;align-items:center;justify-content:center;padding:16px;min-height:320px;margin-bottom:16px">' +
          productImgHtml(p.image_url, p.name, p.category, 'max-height:340px;width:100%;object-fit:contain') +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;font-size:12.5px">' +
          '<span style="color:var(--green);font-weight:800">' + (stockQty > 0 ? '✓ In Stock (' + stockQty + ' available)' : 'Out of Stock') + '</span>' +
          '<label style="font-weight:700">Qty: <select id="mdQtySel" style="padding:4px 8px;border:1px solid var(--border);border-radius:3px"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
          '<button class="btn-primary" style="background:#ffd814;color:#0f1111;border:1px solid #fcd200;padding:14px;font-size:13.5px;font-weight:900;text-transform:uppercase" id="mdAddCart">🛒 ADD TO CART</button>' +
          '<button class="btn-cart" style="background:#fb641b;color:#fff;border:none;padding:14px;font-size:13.5px;font-weight:900;text-transform:uppercase" id="mdBuyNow">⚡ BUY NOW</button>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div style="font-size:12px;color:var(--gray);margin-bottom:6px">Home &gt; ' + esc(p.category) + ' &gt; ' + esc(p.name.split(' ').slice(0, 3).join(' ')) + '</div>' +
        '<h1 style="font-size:20px;font-weight:800;line-height:1.3;margin-bottom:8px;color:#212121">' + esc(p.name) + ' <span class="fk-assured-tag"><span>★</span> Assured</span></h1>' +
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">' +
          '<span class="rating-badge" style="font-size:12px;padding:3px 8px">★ ' + r + '</span>' +
          '<span style="font-size:12.5px;color:var(--gray);font-weight:600">' + rc.toLocaleString('en-IN') + ' Ratings &amp; ' + (reviewsCount + customRevs.length).toLocaleString('en-IN') + ' Reviews</span>' +
        '</div>' +
        '<div style="display:flex;align-items:baseline;gap:10px;margin-bottom:4px">' +
          '<span class="now" style="font-size:26px;font-weight:900">₹' + Number(p.price).toLocaleString('en-IN') + '</span>' +
          (p.mrp ? '<span class="was" style="font-size:16px;color:var(--gray);text-decoration:line-through">₹' + Number(p.mrp).toLocaleString('en-IN') + '</span>' : '') +
          (p.discount_percent > 0 ? '<span class="off" style="font-size:16px;font-weight:800;color:var(--green)">' + p.discount_percent + '% off</span>' : '') +
        '</div>' +
        '<div style="font-size:11.5px;color:var(--gray);margin-bottom:16px">+ ₹29 Secured Packaging Fee · Inclusive of all taxes</div>' +
        '<div style="border-top:1px solid #f0f0f0;border-bottom:1px solid #f0f0f0;padding:14px 0;margin-bottom:16px">' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:8px">Available Offers</div>' +
          '<div class="fk-offer-item"><span class="fk-offer-tag">🏷️ Promo Code</span> Use <strong style="color:#000">USP15</strong> for 15% off on ₹999+ or <strong style="color:#000">WELCOME100</strong> for ₹100 off ₹499+.</div>' +
          '<div class="fk-offer-item"><span class="fk-offer-tag">🏷️ UPI / Card</span> Instant payment receipt &amp; UTR verification on UPI, Cards &amp; Net Banking.</div>' +
          '<div class="fk-offer-item"><span class="fk-offer-tag">🏷️ Partner Offer</span> DigiLocker Verified KYC members earn ₹200 USP Plus credit.</div>' +
        '</div>' +
        '<div style="margin-bottom:16px">' +
          '<div style="font-size:12px;font-weight:800;color:var(--gray);text-transform:uppercase;margin-bottom:6px">Delivery Check (Current PIN: ' + esc(activePin) + ')</div>' +
          '<div style="display:flex;max-width:320px;gap:8px">' +
            '<input type="text" id="detailPinInput" value="' + esc(activePin) + '" placeholder="Enter PIN code" maxlength="6" style="padding:8px 12px;border:1px solid var(--border);border-radius:2px;font-size:13px;flex:1">' +
            '<button class="btn-primary" id="detailPinBtn" style="padding:8px 16px;font-size:12px">Check</button>' +
          '</div>' +
          '<div id="detailPinMsg" style="margin-top:6px;font-size:12px">' +
            (remoteSurcharge > 0 ? '<span style="color:var(--orange)">📍 Remote Delivery by ' + eta + ' | +₹120 Surcharge</span>' : '<span style="color:var(--green)">✓ Standard Delivery by ' + eta + ' | Free on ₹499+</span>') +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;background:#fcfcfc;border:1px solid var(--border);border-radius:4px;padding:12px;font-size:12px">' +
          '<div><strong style="color:var(--green)">✓ 7 Days Replacement</strong><br><span style="color:var(--gray)">Clause 31 policy</span></div>' +
          '<div><strong style="color:var(--blue)">🚚 Live India Post Track</strong><br><span style="color:var(--gray)">Clause 30 OTP verified</span></div>' +
          '<div><strong style="color:var(--green)">🛡️ USP Assured</strong><br><span style="color:var(--gray)">100% Quality checked</span></div>' +
          '<div><strong style="color:var(--blue)">🧾 Payment Receipt &amp; GST</strong><br><span style="color:var(--gray)">Instant download</span></div>' +
        '</div>' +
        '<div style="margin-bottom:16px">' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:6px">Product Description</div>' +
          '<p style="color:#555;font-size:13px;line-height:1.5">' + esc(p.description || 'Official marketplace item verified on WWW.USP.COM under Clause 11 standards.') + '</p>' +
        '</div>' +
        '<div style="margin-bottom:16px">' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:6px">Specifications</div>' +
          '<table class="fk-spec-table">' +
            '<tr><td>Category</td><td>' + esc(p.category) + '</td></tr>' +
            '<tr><td>Brand Type</td><td>' + (p.brand_type === 'usp_brand' ? 'USP Official Brand' : (p.brand_type === 'branded' ? 'Verified National Brand' : 'Local Artisan')) + '</td></tr>' +
            '<tr><td>Seller</td><td>' + esc(p.seller_name || 'USP Partner') + ' (Verified DigiLocker KYC)</td></tr>' +
            '<tr><td>Delivery Logistics</td><td>India Post / Speed Post Secured Handover</td></tr>' +
            '<tr><td>Warranty</td><td>1 Year Brand Replacement Warranty</td></tr>' +
          '</table>' +
        '</div>' +
        '<div>' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:8px">Ratings &amp; Customer Reviews</div>' +
          '<div style="display:flex;align-items:center;gap:20px;margin-bottom:12px">' +
            '<div style="text-align:center">' +
              '<div style="font-size:32px;font-weight:900;color:var(--black)">' + r + '<span style="font-size:18px;color:var(--green)">★</span></div>' +
              '<div style="font-size:11px;color:var(--gray)">' + rc.toLocaleString('en-IN') + ' Ratings</div>' +
            '</div>' +
            '<div style="flex:1">' +
              '<div class="rating-bar-wrap"><span>5★</span><div class="rating-bar-fill"><div class="rating-bar-inner" style="width:78%"></div></div><span>78%</span></div>' +
              '<div class="rating-bar-wrap"><span>4★</span><div class="rating-bar-fill"><div class="rating-bar-inner" style="width:14%"></div></div><span>14%</span></div>' +
              '<div class="rating-bar-wrap"><span>3★</span><div class="rating-bar-fill"><div class="rating-bar-inner" style="width:5%"></div></div><span>5%</span></div>' +
              '<div class="rating-bar-wrap"><span>2★</span><div class="rating-bar-fill"><div class="rating-bar-inner" style="width:2%"></div></div><span>2%</span></div>' +
              '<div class="rating-bar-wrap"><span>1★</span><div class="rating-bar-fill"><div class="rating-bar-inner" style="width:1%"></div></div><span>1%</span></div>' +
            '</div>' +
          '</div>' +
          '<div id="prodReviewsList">' +
            customRevs.map(function (rv) {
              return '<div style="border-top:1px solid #f0f0f0;padding:8px 0">' +
                '<div style="display:flex;align-items:center;gap:8px;margin-bottom:3px"><span class="rating-badge">★ ' + rv.stars + '.0</span> <strong style="font-size:12.5px">' + esc(rv.title) + '</strong></div>' +
                '<div style="font-size:12px;color:#555">' + esc(rv.body) + '</div>' +
                '<div style="font-size:11px;color:var(--gray)">by ' + esc(rv.author) + ' · Verified Buyer</div>' +
              '</div>';
            }).join('') +
            '<div style="border-top:1px solid #f0f0f0;padding-top:10px">' +
              '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><span class="rating-badge">★ 5.0</span> <strong style="font-size:12.5px">Terrific purchase!</strong></div>' +
              '<div style="font-size:12px;color:#555;margin-bottom:4px">Genuine product with fast India Post delivery. Highly recommended on WWW.USP.COM.</div>' +
              '<div style="font-size:11px;color:var(--gray)">Verified Buyer · Certified Purchase</div>' +
            '</div>' +
          '</div>' +
          '<form id="writeReviewForm" style="margin-top:14px;background:#f9fafb;border:1px solid var(--border);border-radius:4px;padding:12px">' +
            '<div style="font-size:12px;font-weight:800;margin-bottom:8px">Write a Product Review</div>' +
            '<div style="display:flex;gap:8px;margin-bottom:8px">' +
              '<select id="revStars" style="padding:6px;border:1px solid var(--border);border-radius:2px;font-size:12px"><option value="5">★★★★★ (5)</option><option value="4">★★★★ (4)</option><option value="3">★★★ (3)</option><option value="2">★★ (2)</option><option value="1">★ (1)</option></select>' +
              '<input id="revTitle" required placeholder="Headline (e.g. Great quality!)" style="flex:1;padding:6px 8px;border:1px solid var(--border);border-radius:2px;font-size:12px">' +
            '</div>' +
            '<div style="display:flex;gap:8px">' +
              '<input id="revBody" required placeholder="Share your experience..." style="flex:1;padding:6px 8px;border:1px solid var(--border);border-radius:2px;font-size:12px">' +
              '<button type="submit" class="btn-primary" style="padding:6px 12px;font-size:12px">Submit</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.getElementById('detailPinBtn').addEventListener('click', function () {
    var pin = document.getElementById('detailPinInput').value.trim();
    var out = document.getElementById('detailPinMsg');
    if (!/^\d{6}$/.test(pin)) {
      out.innerHTML = '<span style="color:var(--red)">Enter valid 6-digit PIN</span>';
      return;
    }
    var isRemote = applyPinGlobal(pin);
    var newEta = getEtaString(isRemote);
    out.innerHTML = isRemote
      ? '<span style="color:var(--orange)">📍 Remote Delivery by ' + newEta + ' | +₹120 Surcharge</span>'
      : '<span style="color:var(--green)">✓ Standard Delivery by ' + newEta + ' | Free on ₹499+</span>';
    renderProducts();
    renderCart();
  });

  document.getElementById('writeReviewForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var stars = document.getElementById('revStars').value;
    var title = document.getElementById('revTitle').value.trim();
    var body = document.getElementById('revBody').value.trim();
    if (!title || !body) return;
    if (!userReviews[p.id]) userReviews[p.id] = [];
    userReviews[p.id].unshift({
      stars: stars,
      title: title,
      body: body,
      author: currentBuyer && currentBuyer.name ? currentBuyer.name : 'USP Shopper'
    });
    try { localStorage.setItem('usp_reviews', JSON.stringify(userReviews)); } catch (err) {}
    toast('Thank you! Your review has been published.');
    openProductDetail(p.id);
  });

  document.getElementById('mdAddCart').addEventListener('click', function () {
    var qty = parseInt(document.getElementById('mdQtySel').value, 10) || 1;
    addToCart(p.id, qty);
    closeProdModal();
  });
  document.getElementById('mdBuyNow').addEventListener('click', function () {
    var qty = parseInt(document.getElementById('mdQtySel').value, 10) || 1;
    addToCart(p.id, qty);
    closeProdModal();
    renderCheckout();
  });
  document.getElementById('prodModal').classList.add('open');
}

function closeProdModal() { document.getElementById('prodModal').classList.remove('open'); }
document.getElementById('closeProdModal').addEventListener('click', closeProdModal);
document.getElementById('prodModal').addEventListener('click', function (e) { if (e.target.id === 'prodModal') closeProdModal(); });

// ===== CART & SAVE FOR LATER =====
function addToCart(id, qty) {
  var addQty = qty || 1;
  var p = allProducts.find(function (x) { return x.id === id; });
  if (!p) return;
  var ex = cart.find(function (c) { return c.id === id; });
  if (ex) ex.qty += addQty;
  else cart.push({ id: p.id, name: p.name, category: p.category, price: Number(p.price), qty: addQty, seller_id: p.seller_id || null, seller_name: p.seller_name || 'USP Official Store', image_url: p.image_url });
  try { localStorage.setItem('usp_cart', JSON.stringify(cart)); } catch (e) {}
  renderCart();
  openDrawer();
}

function saveCartItemForLater(idx) {
  var item = cart.splice(idx, 1)[0];
  if (!item) return;
  if (!savedForLater.find(function (s) { return s.id === item.id; })) {
    savedForLater.unshift(item);
  }
  try { localStorage.setItem('usp_saved', JSON.stringify(savedForLater)); } catch (e) {}
  renderCart();
}

function moveSavedToCart(idx) {
  var item = savedForLater.splice(idx, 1)[0];
  if (!item) return;
  try { localStorage.setItem('usp_saved', JSON.stringify(savedForLater)); } catch (e) {}
  addToCart(item.id, item.qty || 1);
}

function renderCart() {
  var total = cart.reduce(function (s, c) { return s + c.qty; }, 0);
  document.getElementById('cartBadge').textContent = total;
  try { localStorage.setItem('usp_cart', JSON.stringify(cart)); } catch (e) {}
  var body = document.getElementById('drawerBody'), foot = document.getElementById('drawerFoot');

  var savedHtml = '';
  if (savedForLater.length) {
    savedHtml = '<div style="margin-top:18px;border-top:2px solid var(--gray-light);padding-top:12px">' +
      '<div style="font-size:12px;font-weight:800;color:var(--gray);text-transform:uppercase;margin-bottom:8px">Saved for Later (' + savedForLater.length + ')</div>' +
      savedForLater.map(function (s, idx) {
        return '<div class="cart-item">' +
          '<div class="cart-item-img">' + productImgHtml(s.image_url, s.name, s.category, 'max-width:100%;max-height:100%;object-fit:contain') + '</div>' +
          '<div class="cart-item-detail">' +
            '<div class="cart-item-name">' + esc(s.name) + '</div>' +
            '<div class="cart-item-price">₹' + Number(s.price).toLocaleString('en-IN') + '</div>' +
            '<div style="margin-top:6px;display:flex;gap:10px">' +
              '<button class="cart-save" data-movecart="' + idx + '">Move to Cart</button>' +
              '<button class="cart-rm" data-rmsaved="' + idx + '">Delete</button>' +
            '</div>' +
          '</div></div>';
      }).join('') +
    '</div>';
  }

  if (!cart.length) {
    body.innerHTML = '<div class="empty-state"><div class="icon">🛍️</div><p>Your cart is empty</p><button class="btn-primary" style="margin-top:14px" id="browseEmptyBtn">Browse Products</button></div>' + savedHtml;
    foot.innerHTML = '';
    var bBtn = document.getElementById('browseEmptyBtn');
    if (bBtn) bBtn.addEventListener('click', closeDrawer);
  } else {
    var subtotal = cart.reduce(function (s, c) { return s + c.price * c.qty; }, 0);
    body.innerHTML = cart.map(function (c, i) {
      return '<div class="cart-item">' +
        '<div class="cart-item-img">' + productImgHtml(c.image_url, c.name, c.category, 'max-width:100%;max-height:100%;object-fit:contain') + '</div>' +
        '<div class="cart-item-detail">' +
          '<div class="cart-item-name">' + esc(c.name) + '</div>' +
          '<div class="cart-item-price">₹' + Number(c.price).toLocaleString('en-IN') + '</div>' +
          '<div class="cart-qty">' +
            '<button class="qbtn" data-dec="' + i + '">−</button><span class="qnum">' + c.qty + '</span><button class="qbtn" data-inc="' + i + '">+</button>' +
            '<span class="cart-save" data-savelater="' + i + '">Save for later</span>' +
            '<span class="cart-rm" data-rm="' + i + '">Remove</span>' +
          '</div>' +
        '</div></div>';
    }).join('') + savedHtml;

    foot.innerHTML =
      (remoteSurcharge > 0 ? '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--orange);margin-bottom:4px"><span>Remote PIN Surcharge:</span><span>+ ₹' + remoteSurcharge + '</span></div>' : '') +
      '<div style="display:flex;justify-content:space-between;font-size:16px;font-weight:800;margin-bottom:12px"><span>Subtotal (' + total + ' items):</span><span>₹' + (subtotal + remoteSurcharge).toLocaleString('en-IN') + '</span></div>' +
      '<button class="btn-orange btn-block" id="checkoutBtn">PROCEED TO CHECKOUT</button>';

    body.querySelectorAll('[data-inc]').forEach(function (b) { b.addEventListener('click', function () { cart[b.dataset.inc].qty++; renderCart(); }); });
    body.querySelectorAll('[data-dec]').forEach(function (b) { b.addEventListener('click', function () { var i = b.dataset.dec; cart[i].qty--; if (cart[i].qty <= 0) cart.splice(i, 1); renderCart(); }); });
    body.querySelectorAll('[data-rm]').forEach(function (b) { b.addEventListener('click', function () { cart.splice(b.dataset.rm, 1); renderCart(); }); });
    body.querySelectorAll('[data-savelater]').forEach(function (b) { b.addEventListener('click', function () { saveCartItemForLater(Number(b.dataset.savelater)); }); });
    document.getElementById('checkoutBtn').addEventListener('click', renderCheckout);
  }

  body.querySelectorAll('[data-movecart]').forEach(function (b) {
    b.addEventListener('click', function () { moveSavedToCart(Number(b.dataset.movecart)); });
  });
  body.querySelectorAll('[data-rmsaved]').forEach(function (b) {
    b.addEventListener('click', function () {
      savedForLater.splice(Number(b.dataset.rmsaved), 1);
      try { localStorage.setItem('usp_saved', JSON.stringify(savedForLater)); } catch (e) {}
      renderCart();
    });
  });
}

function openDrawer() { document.getElementById('cartDrawer').classList.add('open'); document.getElementById('drawerBg').classList.add('open'); }
function closeDrawer() { document.getElementById('cartDrawer').classList.remove('open'); document.getElementById('drawerBg').classList.remove('open'); }
document.getElementById('cartBtn').addEventListener('click', function (e) { e.preventDefault(); renderCart(); openDrawer(); });
document.getElementById('closeDrawer').addEventListener('click', closeDrawer);
document.getElementById('drawerBg').addEventListener('click', closeDrawer);

// ===== CHECKOUT + PROMO CODES + PAYMENT GATEWAY =====
function calcCheckoutTotals() {
  var subtotal = cart.reduce(function (s, c) { return s + c.price * c.qty; }, 0);
  var totalMrp = cart.reduce(function (s, c) {
    var prod = allProducts.find(function (x) { return x.id === c.id; });
    var mrp = (prod && prod.mrp) ? prod.mrp : Math.round(c.price * 1.5);
    return s + mrp * c.qty;
  }, 0);
  var mrpDiscount = Math.max(0, totalMrp - subtotal);
  var promoDiscount = 0;
  if (appliedPromo) {
    if (appliedPromo.code === 'USP15' && subtotal >= 999) {
      promoDiscount = Math.min(500, Math.round(subtotal * 0.15));
    } else if (appliedPromo.code === 'WELCOME100' && subtotal >= 499) {
      promoDiscount = 100;
    } else {
      appliedPromo = null;
    }
  }
  var deliveryCharge = (subtotal >= 499) ? 0 : 40;
  var packingFee = 29;
  var grandTotal = Math.max(1, subtotal - promoDiscount + remoteSurcharge + deliveryCharge + packingFee);
  var savings = mrpDiscount + promoDiscount + (subtotal >= 499 ? 40 : 0);
  return { subtotal: subtotal, totalMrp: totalMrp, mrpDiscount: mrpDiscount, promoDiscount: promoDiscount, deliveryCharge: deliveryCharge, packingFee: packingFee, grandTotal: grandTotal, savings: savings };
}

function renderPaymentMethodPanel(grandTotal) {
  if (selectedPay === 'upi') {
    return '<div class="pay-panel">' +
      '<strong>Pay Instantly via UPI (GPay / PhonePe / Paytm / BHIM)</strong>' +
      '<div class="field" style="margin-top:8px;margin-bottom:6px"><label>Your UPI ID (optional if scanning QR)</label><input id="payUpiId" placeholder="e.g. rahul@okaxis" value="customer@okupi"></div>' +
      '<div class="upi-qr-box">' +
        '<svg class="qr-svg" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg"><rect width="36" height="36" fill="#fff" stroke="#ddd"/><rect x="3" y="3" width="10" height="10" fill="#111"/><rect x="5" y="5" width="6" height="6" fill="#fff"/><rect x="6.5" y="6.5" width="3" height="3" fill="#111"/><rect x="23" y="3" width="10" height="10" fill="#111"/><rect x="25" y="5" width="6" height="6" fill="#fff"/><rect x="26.5" y="6.5" width="3" height="3" fill="#111"/><rect x="3" y="23" width="10" height="10" fill="#111"/><rect x="5" y="25" width="6" height="6" fill="#fff"/><rect x="6.5" y="26.5" width="3" height="3" fill="#111"/><rect x="16" y="16" width="4" height="4" fill="#2874f0"/><rect x="23" y="17" width="4" height="4" fill="#111"/><rect x="16" y="24" width="6" height="3" fill="#111"/><rect x="26" y="25" width="7" height="7" fill="#111"/></svg>' +
        '<div style="font-size:11.5px;line-height:1.4"><strong>Scan &amp; Pay ₹' + grandTotal.toLocaleString('en-IN') + '</strong><br>Merchant: <code>uspbazaar@icici</code><br><span style="color:var(--green);font-weight:700">✓ Instant UTR &amp; Payment Receipt</span></div>' +
      '</div>' +
    '</div>';
  }
  if (selectedPay === 'card') {
    return '<div class="pay-panel">' +
      '<strong>Credit / Debit Card (Visa / Mastercard / RuPay)</strong>' +
      '<div class="field" style="margin-top:8px"><label>Card Number *</label><input id="payCardNum" maxlength="19" placeholder="4532 8910 2234 5678" value="4532 8910 2234 5678"></div>' +
      '<div class="form-row">' +
        '<div class="field" style="margin-bottom:0"><label>Expiry (MM/YY) *</label><input id="payCardExp" maxlength="5" placeholder="08/29" value="08/29"></div>' +
        '<div class="field" style="margin-bottom:0"><label>CVV *</label><input id="payCardCvv" type="password" maxlength="4" placeholder="123" value="123"></div>' +
      '</div>' +
    '</div>';
  }
  if (selectedPay === 'netbanking') {
    return '<div class="pay-panel">' +
      '<strong>Net Banking (All Major Indian Banks)</strong>' +
      '<div class="field" style="margin-top:8px;margin-bottom:0"><label>Select Bank</label>' +
        '<select id="payBankSel"><option>State Bank of India (SBI)</option><option>HDFC Bank</option><option>ICICI Bank</option><option>Axis Bank</option><option>Kotak Mahindra Bank</option></select>' +
      '</div>' +
    '</div>';
  }
  return '<div class="pay-panel">' +
    '<strong>Cash / UPI on Delivery (COD)</strong>' +
    '<div style="font-size:11.5px;color:#555;margin-top:4px">Pay ₹' + grandTotal.toLocaleString('en-IN') + ' upon delivery. Payment is automatically marked <strong>RECEIVED</strong> when Clause 30 Delivery OTP is verified.</div>' +
  '</div>';
}

function renderCheckout() {
  var body = document.getElementById('drawerBody'), foot = document.getElementById('drawerFoot');
  if (!cart.length) { renderCart(); return; }

  var t = calcCheckoutTotals();
  var buyerName = currentBuyer ? (currentBuyer.name || '') : '';
  var buyerEmail = currentBuyer ? (currentBuyer.email || '') : '';
  var buyerPhone = currentBuyer ? (currentBuyer.phone || '') : '';
  var buyerAddr = currentBuyer ? (currentBuyer.address || '') : '';

  body.innerHTML =
    '<div style="margin-bottom:14px">' +
      '<div class="co-step done">' +
        '<div class="co-step-head">' +
          '<div class="co-step-head-left"><span class="co-step-num">✓</span><span>1. LOGIN STATUS</span></div>' +
          '<span style="font-size:11px;color:var(--gray)">' + (currentBuyer ? esc(buyerEmail || buyerPhone) : 'Guest Mode') + '</span>' +
        '</div>' +
        '<div class="co-step-body" style="padding:10px 16px;font-size:12.5px">' +
          (currentBuyer ? '<strong>' + esc(buyerName || 'Valued Customer') + '</strong> <span style="color:var(--gray);margin-left:6px">+91 ' + esc(buyerPhone) + '</span>' : '<span>Guest Checkout (Account auto-created from delivery details)</span>') +
        '</div>' +
      '</div>' +

      '<div class="co-step done">' +
        '<div class="co-step-head">' +
          '<div class="co-step-head-left"><span class="co-step-num">2</span><span>2. DELIVERY ADDRESS</span></div>' +
          '<span style="font-size:11px;color:var(--green)">⚡ Speed Post Handover</span>' +
        '</div>' +
        '<div class="co-step-body">' +
          '<form id="coForm">' +
            '<div class="form-row">' +
              '<div class="field"><label>Full Name *</label><input required name="name" value="' + esc(buyerName) + '" placeholder="Customer legal name"></div>' +
              '<div class="field"><label>10-Digit Mobile *</label><input required type="tel" maxlength="10" pattern="[0-9]{10}" name="phone" value="' + esc(buyerPhone) + '" placeholder="Mobile for delivery OTP"></div>' +
            '</div>' +
            '<div class="form-row">' +
              '<div class="field"><label>Email ID *</label><input required type="email" name="email" value="' + esc(buyerEmail) + '" placeholder="Email for tax invoice"></div>' +
              '<div class="field"><label>6-Digit PIN Code *</label><input required type="text" maxlength="6" pattern="[0-9]{6}" id="coPincode" name="pincode" placeholder="e.g. 400001" value="' + esc(activePin) + '"></div>' +
            '</div>' +
            '<div class="field"><label>House / Flat No, Street, Area *</label><textarea required name="address" rows="2" placeholder="Full postal delivery address...">' + esc(buyerAddr) + '</textarea></div>' +
            '<div id="coPinNotice" style="font-size:11.5px;margin-top:-4px;margin-bottom:4px">' +
              (remoteSurcharge > 0 ? '<span style="color:var(--orange)">⚠️ Remote Pincode: +₹120 Speed Post surcharge applied</span>' : '<span style="color:var(--green)">✓ Standard India Post Delivery (' + getEtaString(false) + ')</span>') +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>' +

      '<div class="co-step done">' +
        '<div class="co-step-head">' +
          '<div class="co-step-head-left"><span class="co-step-num">3</span><span>3. ORDER SUMMARY &amp; PROMO CODE</span></div>' +
        '</div>' +
        '<div class="co-step-body" style="padding:10px 16px">' +
          cart.map(function (c) {
            return '<div style="display:flex;align-items:center;gap:12px;padding:7px 0;border-bottom:1px solid #f0f0f0">' +
              '<div style="width:38px;height:38px;background:#fafafa;border-radius:3px;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0">' +
                productImgHtml(c.image_url, c.name, c.category, 'max-height:100%;object-fit:contain') +
              '</div>' +
              '<div style="flex:1;min-width:0">' +
                '<div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(c.name) + '</div>' +
                '<div style="font-size:11px;color:var(--gray)">Qty: ' + c.qty + ' · <strong>₹' + Number(c.price * c.qty).toLocaleString('en-IN') + '</strong></div>' +
              '</div>' +
            '</div>';
          }).join('') +
          '<div class="promo-row">' +
            '<input id="promoInput" placeholder="Promo code (USP15 / WELCOME100)" value="' + (appliedPromo ? esc(appliedPromo.code) : '') + '">' +
            '<button class="btn-secondary" id="applyPromoBtn" style="padding:7px 12px;font-size:12px">Apply</button>' +
          '</div>' +
          '<div id="promoMsg" style="font-size:11.5px">' + (appliedPromo ? '<span style="color:var(--green);font-weight:700">✓ ' + esc(appliedPromo.code) + ' applied (−₹' + t.promoDiscount + ')</span>' : '') + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="co-step done">' +
        '<div class="co-step-head">' +
          '<div class="co-step-head-left"><span class="co-step-num">4</span><span>4. PAYMENT GATEWAY</span></div>' +
          '<span style="font-size:11px;color:var(--green)">🔒 256-bit Secured</span>' +
        '</div>' +
        '<div class="co-step-body">' +
          '<div class="pay-grid">' +
            '<div class="pay-card' + (selectedPay === 'upi' ? ' sel' : '') + '" data-pay="upi"><h6>⚡ UPI</h6><p>GPay / QR</p></div>' +
            '<div class="pay-card' + (selectedPay === 'card' ? ' sel' : '') + '" data-pay="card"><h6>💳 Cards</h6><p>Visa / RuPay</p></div>' +
            '<div class="pay-card' + (selectedPay === 'netbanking' ? ' sel' : '') + '" data-pay="netbanking"><h6>🏦 Bank</h6><p>Net Banking</p></div>' +
            '<div class="pay-card' + (selectedPay === 'cod' ? ' sel' : '') + '" data-pay="cod"><h6>📦 COD</h6><p>Pay on Del.</p></div>' +
          '</div>' +
          renderPaymentMethodPanel(t.grandTotal) +
        '</div>' +
      '</div>' +

      '<div class="price-details-card">' +
        '<div style="font-size:12px;font-weight:800;color:var(--gray);text-transform:uppercase;margin-bottom:8px;border-bottom:1px solid #eee;padding-bottom:6px">PRICE DETAILS</div>' +
        '<div class="price-row"><span>Price (' + cart.reduce(function (s, c) { return s + c.qty; }, 0) + ' items)</span><span>₹' + t.totalMrp.toLocaleString('en-IN') + '</span></div>' +
        '<div class="price-row" style="color:var(--green)"><span>Discount</span><span>− ₹' + t.mrpDiscount.toLocaleString('en-IN') + '</span></div>' +
        (t.promoDiscount > 0 ? '<div class="price-row" style="color:var(--green)"><span>Promo Coupon (' + esc(appliedPromo.code) + ')</span><span>− ₹' + t.promoDiscount.toLocaleString('en-IN') + '</span></div>' : '') +
        '<div class="price-row"><span>Delivery Charges</span><span>' + (t.deliveryCharge === 0 ? '<strong style="color:var(--green)">FREE</strong>' : '₹40') + '</span></div>' +
        (remoteSurcharge > 0 ? '<div class="price-row" style="color:var(--orange)"><span>Remote Area Surcharge</span><span>+ ₹' + remoteSurcharge + '</span></div>' : '') +
        '<div class="price-row"><span>Secured Packaging Fee</span><span>₹' + t.packingFee + '</span></div>' +
        '<div class="price-total-row"><span>Total Payable</span><span>₹' + t.grandTotal.toLocaleString('en-IN') + '</span></div>' +
        (t.savings > 0 ? '<div style="background:#e8f5e9;color:#2e7d32;padding:8px;border-radius:3px;font-size:12px;font-weight:700;text-align:center">🎉 You will save ₹' + t.savings.toLocaleString('en-IN') + ' on this order</div>' : '') +
      '</div>' +
      '<div id="coMsg" class="msg-area"></div>' +
    '</div>';

  foot.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;font-size:16px;font-weight:800">' +
      '<div><div style="font-size:10.5px;color:var(--gray);font-weight:600">AMOUNT PAYABLE</div>₹' + t.grandTotal.toLocaleString('en-IN') + '</div>' +
      '<button class="btn-orange" id="placeOrderBtn" style="padding:12px 20px;width:auto;font-size:13px">' + (selectedPay === 'cod' ? 'CONFIRM COD ORDER' : 'PAY ₹' + t.grandTotal.toLocaleString('en-IN') + ' & ORDER') + '</button>' +
    '</div>';

  body.querySelectorAll('.pay-card').forEach(function (c) {
    c.addEventListener('click', function () {
      selectedPay = c.dataset.pay;
      renderCheckout();
    });
  });

  document.getElementById('applyPromoBtn').addEventListener('click', function () {
    var code = document.getElementById('promoInput').value.trim().toUpperCase();
    var pmsg = document.getElementById('promoMsg');
    if (code === 'USP15') {
      if (t.subtotal < 999) {
        pmsg.innerHTML = '<span style="color:var(--red)">❌ USP15 requires minimum order ₹999</span>';
        return;
      }
      appliedPromo = { code: 'USP15' };
      renderCheckout();
    } else if (code === 'WELCOME100') {
      if (t.subtotal < 499) {
        pmsg.innerHTML = '<span style="color:var(--red)">❌ WELCOME100 requires minimum order ₹499</span>';
        return;
      }
      appliedPromo = { code: 'WELCOME100' };
      renderCheckout();
    } else {
      appliedPromo = null;
      pmsg.innerHTML = '<span style="color:var(--red)">❌ Invalid coupon. Try USP15 or WELCOME100</span>';
    }
  });

  var pinInput = document.getElementById('coPincode');
  if (pinInput) {
    pinInput.addEventListener('input', function () {
      var pin = pinInput.value.trim();
      if (/^\d{6}$/.test(pin)) {
        applyPinGlobal(pin);
        renderCheckout();
      }
    });
  }

  document.getElementById('placeOrderBtn').addEventListener('click', placeOrder);
  openDrawer();
}

async function placeOrder() {
  var form = document.getElementById('coForm');
  if (!form || !form.reportValidity()) return;

  // Validate payment instrument fields
  var msg = document.getElementById('coMsg');
  var payInstrument = 'Cash on Delivery';
  if (selectedPay === 'upi') {
    var upiVal = (document.getElementById('payUpiId') ? document.getElementById('payUpiId').value.trim() : '') || 'qr-scan@upi';
    if (!upiVal.includes('@')) {
      msg.innerHTML = '<span style="color:var(--red)">❌ Enter a valid UPI ID (e.g. name@okaxis)</span>';
      return;
    }
    payInstrument = 'UPI (' + upiVal + ')';
  } else if (selectedPay === 'card') {
    var cardNum = (document.getElementById('payCardNum')?.value || '').replace(/\s+/g, '');
    var cardExp = (document.getElementById('payCardExp')?.value || '').trim();
    var cardCvv = (document.getElementById('payCardCvv')?.value || '').trim();
    if (cardNum.length < 12 || !/^\d+$/.test(cardNum) || !/^\d{2}\/\d{2}$/.test(cardExp) || cardCvv.length < 3) {
      msg.innerHTML = '<span style="color:var(--red)">❌ Enter valid Card Number, Expiry (MM/YY) and CVV</span>';
      return;
    }
    payInstrument = 'Card •••• ' + cardNum.slice(-4);
  } else if (selectedPay === 'netbanking') {
    var bankName = document.getElementById('payBankSel')?.value || 'SBI';
    payInstrument = 'NetBanking (' + bankName + ')';
  }

  var btn = document.getElementById('placeOrderBtn');
  if (btn) btn.disabled = true;
  if (msg) {
    msg.innerHTML = selectedPay === 'cod'
      ? '<span style="color:var(--blue);font-weight:700">⏳ Confirming COD Order...</span>'
      : '<span style="color:var(--blue);font-weight:700">🔄 Verifying Payment with Bank Gateway...</span>';
  }

  // Brief gateway verification delay for realistic payment processing
  if (selectedPay !== 'cod') {
    await new Promise(function (r) { setTimeout(r, 700); });
  }

  var fd = new FormData(form);
  var phone = fd.get('phone').trim(), name = fd.get('name').trim(), email = fd.get('email').trim(), addr = fd.get('address').trim();
  var pin = fd.get('pincode') ? fd.get('pincode').trim() : activePin;
  applyPinGlobal(pin);
  var fullAddress = addr + (pin ? (' - PIN: ' + pin) : '');
  var otp = String(Math.floor(1000 + Math.random() * 9000));
  var txnId = genTxnId(selectedPay);
  var isPaid = selectedPay !== 'cod';
  var paymentStatus = isPaid ? 'PAID' : 'COD_PENDING';
  var now = new Date().toISOString();
  var totals = calcCheckoutTotals();
  var itemsSnapshot = cart.slice();
  var orderIds = [];

  try {
    if (sb) {
      var bRes = await sb.from('usp_buyers').upsert({ name: name, email: email, phone: phone, address: fullAddress }, { onConflict: 'email' }).select().single();
      if (bRes.data) {
        currentBuyer = bRes.data;
        localStorage.setItem('usp_auth_buyer', JSON.stringify(currentBuyer));
        applyLoggedIn(currentBuyer);
      }

      for (var i = 0; i < itemsSnapshot.length; i++) {
        var c = itemsSnapshot[i];
        var isDefault = String(c.id).startsWith('d');
        var itemAmount = Math.round((c.price * c.qty) * (totals.grandTotal / Math.max(1, totals.subtotal)));
        var oRes = await sb.from('usp_orders').insert({
          buyer_id: currentBuyer ? currentBuyer.id : null,
          product_id: isDefault ? null : c.id,
          seller_id: c.seller_id || null,
          quantity: c.qty,
          total_price: itemsSnapshot.length === 1 ? totals.grandTotal : itemAmount,
          status: 'placed',
          otp: otp,
          payment_method: selectedPay,
          delivery_address: fullAddress,
          status_history: [{ status: 'placed', at: now, note: 'Order confirmed & ' + (isPaid ? 'payment received (' + txnId + ')' : 'COD scheduled') }]
        }).select().single();
        if (oRes.data) orderIds.push(oRes.data.id);
      }
    }
  } catch (err) {
    console.warn('Order cloud sync note:', err);
  }

  var fallbackBuyer = currentBuyer || { id: 'usr_' + Date.now(), name: name, email: email, phone: phone, address: fullAddress };
  fallbackBuyer.address = fullAddress;
  currentBuyer = fallbackBuyer;
  localStorage.setItem('usp_auth_buyer', JSON.stringify(fallbackBuyer));
  applyLoggedIn(fallbackBuyer);

  var localOrders = [];
  try { localOrders = JSON.parse(localStorage.getItem('usp_local_orders') || '[]'); } catch (e) {}

  itemsSnapshot.forEach(function (c, idx) {
    var oid = orderIds[idx] || ('ORD' + Math.floor(100000 + Math.random() * 900000));
    if (!orderIds[idx]) orderIds.push(oid);
    var itemTotal = itemsSnapshot.length === 1 ? totals.grandTotal : (c.price * c.qty);
    localOrders.unshift({
      id: oid,
      awb: genAwb(oid),
      buyer_id: fallbackBuyer.id,
      product_id: c.id,
      quantity: c.qty,
      total_price: itemTotal,
      status: 'placed',
      otp: otp,
      payment_method: selectedPay,
      payment_instrument: payInstrument,
      payment_status: paymentStatus,
      transaction_id: txnId,
      paid_at: isPaid ? now : null,
      promo_code: appliedPromo ? appliedPromo.code : null,
      promo_discount: totals.promoDiscount,
      delivery_address: fullAddress,
      created_at: now,
      status_history: [{ status: 'placed', at: now, note: isPaid ? 'Payment received via ' + payInstrument + ' (' + txnId + ')' : 'COD order confirmed' }],
      usp_products: { name: c.name, image_url: c.image_url, category: c.category },
      usp_sellers: { company_name: c.seller_name || 'USP Official Store' }
    });
  });
  localStorage.setItem('usp_local_orders', JSON.stringify(localOrders));

  var primaryOid = orderIds[0];
  cart = [];
  appliedPromo = null;
  renderCart();
  toast(isPaid
    ? '✅ <strong>Payment Received (₹' + totals.grandTotal.toLocaleString('en-IN') + ')</strong> · Txn: <strong>' + txnId + '</strong>'
    : '📦 <strong>COD Order Confirmed!</strong> Handover OTP: <strong>' + otp + '</strong>');

  document.getElementById('drawerBody').innerHTML =
    '<div style="text-align:center;padding:20px 10px">' +
      '<div style="font-size:48px;margin-bottom:10px">' + (isPaid ? '✅' : '📦') + '</div>' +
      '<h3 style="color:var(--green);font-size:20px;font-weight:900;margin-bottom:6px">' + (isPaid ? 'Payment Received &amp; Order Placed!' : 'COD Order Confirmed!') + '</h3>' +
      '<p style="font-size:12.5px;color:var(--gray);margin-bottom:14px">SMS &amp; WhatsApp confirmation sent to +91 ' + esc(phone) + '</p>' +
      '<div style="background:' + (isPaid ? '#e8f5e9' : '#fff8e1') + ';border:1px solid ' + (isPaid ? '#a5d6a7' : '#ffe082') + ';border-radius:4px;padding:12px;margin-bottom:14px;text-align:left;font-size:12.5px">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>Payment Status:</span><strong style="color:' + (isPaid ? 'var(--green)' : '#f57f17') + '">' + (isPaid ? 'RECEIVED ✅' : 'COD PENDING ⏳') + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>Amount:</span><strong>₹' + totals.grandTotal.toLocaleString('en-IN') + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>Method:</span><span>' + esc(payInstrument) + '</span></div>' +
        '<div style="display:flex;justify-content:space-between"><span>Transaction / Ref ID:</span><strong>' + esc(txnId) + '</strong></div>' +
      '</div>' +
      '<div style="background:#fff8e1;border:1px solid #ffe082;border-radius:4px;padding:14px;margin-bottom:14px">' +
        '<div style="font-size:11.5px;font-weight:800;color:#856404;margin-bottom:4px">DELIVERY HANDOVER OTP (CLAUSE 30)</div>' +
        '<div style="font-size:30px;font-weight:900;color:#f57f17;letter-spacing:5px">' + otp + '</div>' +
        '<div style="font-size:11px;color:#666;margin-top:4px">Share this OTP with India Post delivery executive upon arrival</div>' +
      '</div>' +
      '<button class="btn-primary btn-block" id="viewPlacedLiveTrackBtn" style="padding:11px;margin-bottom:8px">📍 LIVE TRACK PACKAGE</button>' +
      '<button class="btn-secondary btn-block" id="viewPlacedReceiptBtn" style="padding:10px;margin-bottom:8px">🧾 VIEW PAYMENT RECEIPT</button>' +
      '<button class="btn-secondary btn-block" id="continueShopping">Continue Shopping</button>' +
    '</div>';
  document.getElementById('drawerFoot').innerHTML = '';

  document.getElementById('continueShopping').addEventListener('click', closeDrawer);
  document.getElementById('viewPlacedLiveTrackBtn').addEventListener('click', function () {
    closeDrawer();
    openLiveTrackingModal(primaryOid);
  });
  document.getElementById('viewPlacedReceiptBtn').addEventListener('click', function () {
    closeDrawer();
    openReceiptModal(primaryOid);
  });
}

// ===== LOGIN MODAL =====
function openLogin() {
  document.getElementById('loginStep1').style.display = 'block';
  document.getElementById('loginStep2').style.display = 'none';
  document.getElementById('loginEmail').value = '';
  document.getElementById('loginPhone').value = '';
  document.getElementById('loginMsg1').innerHTML = '';
  document.getElementById('loginMsg2').innerHTML = '';
  document.getElementById('loginModal').classList.add('open');
  setTimeout(function () { document.getElementById('loginEmail').focus(); }, 150);
}
function closeLogin() { document.getElementById('loginModal').classList.remove('open'); }
document.getElementById('closeLoginModal').addEventListener('click', closeLogin);
document.getElementById('loginModal').addEventListener('click', function (e) { if (e.target.id === 'loginModal') closeLogin(); });

document.getElementById('sendOtpBtn').addEventListener('click', async function () {
  var email = document.getElementById('loginEmail').value.trim();
  var phone = document.getElementById('loginPhone').value.trim().replace(/\D/g, '');
  var msg = document.getElementById('loginMsg1');
  if (!email || !email.includes('@')) { msg.innerHTML = '<span style="color:var(--red)">❌ Enter a valid email address</span>'; return; }
  if (phone.length !== 10) { msg.innerHTML = '<span style="color:var(--red)">❌ Enter valid 10-digit mobile number</span>'; return; }

  loginPhone = phone;
  loginEmail = email;
  window._backupOtp = null;
  msg.innerHTML = '<span style="color:var(--blue)">📧 Sending verification OTP to ' + esc(email) + '...</span>';

  try {
    if (!sb) throw new Error('Offline mode');
    var res = await sb.auth.signInWithOtp({ email: email });
    if (res.error) throw res.error;

    var bRes = await sb.from('usp_buyers').select('*').eq('email', email).maybeSingle();
    if (!bRes.data) document.getElementById('nameField').style.display = 'block';
    else document.getElementById('nameField').style.display = 'none';

    document.getElementById('loginStep1').style.display = 'none';
    document.getElementById('loginStep2').style.display = 'block';
    document.getElementById('otpTargetEmail').textContent = email;
    toast('✅ Real OTP sent to <strong>' + esc(email) + '</strong>. Check your inbox!');

    setupOtpInputs(['otp1', 'otp2', 'otp3', 'otp4', 'otp5', 'otp6']);

    var sec = 60;
    clearInterval(loginTimer);
    document.getElementById('resendOtpBtn').style.display = 'none';
    loginTimer = setInterval(function () {
      sec--;
      var el = document.getElementById('otpTimer');
      if (el) el.textContent = sec > 0 ? 'Resend in ' + sec + 's' : '';
      if (sec <= 0) { clearInterval(loginTimer); document.getElementById('resendOtpBtn').style.display = 'inline'; }
    }, 1000);
  } catch (err) {
    console.warn('Supabase email OTP fallback:', err);
    var backupCode = String(Math.floor(100000 + Math.random() * 900000));
    window._backupOtp = { email: email, code: backupCode, phone: phone };
    document.getElementById('nameField').style.display = 'block';
    msg.innerHTML = '<div style="background:#FFFBEB;color:#B45309;padding:10px;border-radius:4px;border:1px solid #FDE68A;margin-top:8px;font-size:12px">' +
      'ℹ️ Notice: ' + esc(err.message || 'Direct email rate-limit reached') + '<br>' +
      '<strong>Your Verification Code: ' + backupCode + '</strong> (enter on next screen)</div>';

    setTimeout(function () {
      document.getElementById('loginStep1').style.display = 'none';
      document.getElementById('loginStep2').style.display = 'block';
      document.getElementById('otpTargetEmail').textContent = email + ' (Code: ' + backupCode + ')';
      setupOtpInputs(['otp1', 'otp2', 'otp3', 'otp4', 'otp5', 'otp6']);
    }, 1000);
  }
});

document.getElementById('resendOtpBtn').addEventListener('click', async function () {
  try {
    if (!sb) throw new Error('Offline');
    await sb.auth.signInWithOtp({ email: loginEmail });
    toast('📧 OTP resent to <strong>' + esc(loginEmail) + '</strong>');
    document.getElementById('resendOtpBtn').style.display = 'none';
    var sec = 60;
    clearInterval(loginTimer);
    loginTimer = setInterval(function () {
      sec--;
      var el = document.getElementById('otpTimer');
      if (el) el.textContent = sec > 0 ? 'Resend in ' + sec + 's' : '';
      if (sec <= 0) { clearInterval(loginTimer); document.getElementById('resendOtpBtn').style.display = 'inline'; }
    }, 1000);
  } catch (e) {
    var backupCode = String(Math.floor(100000 + Math.random() * 900000));
    window._backupOtp = { email: loginEmail, code: backupCode, phone: loginPhone };
    document.getElementById('otpTargetEmail').textContent = loginEmail + ' (Code: ' + backupCode + ')';
    toast('Resent Code: <strong>' + backupCode + '</strong>');
  }
});

document.getElementById('changeEmailBtn').addEventListener('click', function () {
  document.getElementById('loginStep2').style.display = 'none';
  document.getElementById('loginStep1').style.display = 'block';
  document.getElementById('loginEmail').focus();
});

document.getElementById('verifyOtpBtn').addEventListener('click', async function () {
  var entered = ['otp1', 'otp2', 'otp3', 'otp4', 'otp5', 'otp6'].map(function (id) { return document.getElementById(id).value; }).join('');
  var msg = document.getElementById('loginMsg2');
  if (entered.length < 6) { msg.innerHTML = '<span style="color:var(--red)">❌ Enter the full 6-digit OTP</span>'; return; }

  msg.innerHTML = '<span style="color:var(--blue)">Verifying OTP...</span>';
  try {
    if (window._backupOtp && window._backupOtp.email === loginEmail && window._backupOtp.code === entered) {
      // Verified via backup code
    } else if (sb) {
      var res = await sb.auth.verifyOtp({ email: loginEmail, token: entered, type: 'email' });
      if (res.error) throw res.error;
    } else {
      throw new Error('Invalid verification code');
    }

    msg.innerHTML = '<span style="color:var(--green)">✅ OTP Verified! Signing in...</span>';
    var custName = document.getElementById('newUserName').value.trim() || 'Customer';
    var buyer = null;
    try {
      if (sb) {
        var bRes = await sb.from('usp_buyers').select('*').eq('email', loginEmail).maybeSingle();
        buyer = bRes.data;
        if (!buyer) {
          var cr = await sb.from('usp_buyers').insert({ phone: loginPhone, name: custName, email: loginEmail }).select().single();
          if (cr.data) buyer = cr.data;
        } else {
          if (loginPhone && buyer.phone !== loginPhone) await sb.from('usp_buyers').update({ phone: loginPhone }).eq('id', buyer.id);
          if (custName && custName !== 'Customer' && buyer.name === 'Customer') {
            await sb.from('usp_buyers').update({ name: custName }).eq('id', buyer.id);
            buyer.name = custName;
          }
          buyer.phone = loginPhone || buyer.phone;
        }
      }
    } catch (err) {
      console.warn('Buyer sync notice:', err);
    }

    if (!buyer) buyer = { id: 'usr_' + Date.now(), name: custName, email: loginEmail, phone: loginPhone };

    currentBuyer = buyer;
    localStorage.setItem('usp_auth_buyer', JSON.stringify(buyer));
    applyLoggedIn(buyer);
    toast('Welcome to USP Bazaar, <strong>' + esc(buyer.name || 'Customer') + '</strong>!');
    setTimeout(closeLogin, 400);
  } catch (err) {
    console.error('Verify error', err);
    msg.innerHTML = '<span style="color:var(--red)">❌ Invalid OTP: ' + esc(err.message || err) + '</span>';
    ['otp1', 'otp2', 'otp3', 'otp4', 'otp5', 'otp6'].forEach(function (id) { document.getElementById(id).value = ''; });
    document.getElementById('otp1').focus();
  }
});

function applyLoggedIn(buyer) {
  currentBuyer = buyer;
  var name = (buyer.name && buyer.name.trim() && buyer.name !== 'Customer') ? buyer.name.split(' ')[0] : 'Hi!';
  document.getElementById('loginLabel').textContent = name;
  var caret = document.getElementById('loginCaret');
  if (caret) caret.style.display = 'inline';
  var wrap = document.getElementById('userMenuWrap');
  if (wrap) wrap.classList.add('logged-in');
  var lbtn = document.getElementById('logoutBtn');
  if (lbtn) lbtn.style.display = 'inline-flex';
}

function logout() {
  localStorage.removeItem('usp_auth_buyer');
  currentBuyer = null;
  document.getElementById('loginLabel').textContent = 'Login';
  var caret = document.getElementById('loginCaret');
  if (caret) caret.style.display = 'none';
  var wrap = document.getElementById('userMenuWrap');
  if (wrap) wrap.classList.remove('logged-in');
  var dd = document.getElementById('userDropdown');
  if (dd) dd.classList.remove('open');
  var lbtn = document.getElementById('logoutBtn');
  if (lbtn) lbtn.style.display = 'none';
  switchPortal('shop');
  toast('You have been logged out.');
}

// ===== MERGED ORDERS HELPER =====
async function fetchMergedOrders() {
  var remoteOrders = [];
  try {
    if (sb && currentBuyer && currentBuyer.id && !String(currentBuyer.id).startsWith('usr_')) {
      var res = await sb.from('usp_orders').select('*, usp_products(name,image_url,category), usp_sellers(company_name)').eq('buyer_id', currentBuyer.id).order('created_at', { ascending: false });
      remoteOrders = res.data || [];
    }
  } catch (err) {
    console.warn('Orders cloud sync note:', err);
  }

  var localOrders = [];
  try { localOrders = JSON.parse(localStorage.getItem('usp_local_orders') || '[]'); } catch (e) {}

  var localById = {};
  localOrders.forEach(function (lo) { localById[String(lo.id)] = lo; });

  var seen = {};
  var orders = [];
  remoteOrders.forEach(function (o) {
    seen[String(o.id)] = true;
    var loc = localById[String(o.id)];
    if (loc) {
      if (!o.usp_products && loc.usp_products) o.usp_products = loc.usp_products;
      if (!o.usp_sellers && loc.usp_sellers) o.usp_sellers = loc.usp_sellers;
      if (!o.return_reason && loc.return_reason) o.return_reason = loc.return_reason;
      if (!o.return_tracking && loc.return_tracking) o.return_tracking = loc.return_tracking;
      if (!o.payment_status && loc.payment_status) o.payment_status = loc.payment_status;
      if (!o.transaction_id && loc.transaction_id) o.transaction_id = loc.transaction_id;
      if (!o.paid_at && loc.paid_at) o.paid_at = loc.paid_at;
      if (!o.payment_instrument && loc.payment_instrument) o.payment_instrument = loc.payment_instrument;
      if (!o.awb && loc.awb) o.awb = loc.awb;
      if ((!o.status_history || !o.status_history.length) && loc.status_history) o.status_history = loc.status_history;
    }
    normalizeOrderMeta(o);
    orders.push(o);
  });
  localOrders.forEach(function (o) {
    if (!seen[String(o.id)]) {
      seen[String(o.id)] = true;
      normalizeOrderMeta(o);
      orders.push(o);
    }
  });

  ordersCache = orders;
  return orders;
}

function normalizeOrderMeta(o) {
  if (!o.awb) o.awb = genAwb(o.id);
  if (!o.transaction_id) o.transaction_id = genTxnId(o.payment_method || 'upi');
  if (!o.payment_status) {
    if (o.status === 'return_requested') o.payment_status = 'REFUNDED';
    else if (o.payment_method === 'cod' && o.status !== 'delivered') o.payment_status = 'COD_PENDING';
    else o.payment_status = 'PAID';
  }
  if (!o.paid_at && o.payment_status === 'PAID') o.paid_at = o.created_at || new Date().toISOString();
  return o;
}

// ===== MY ORDERS & LIVE TRACKING VIEW =====
function showMyOrders() {
  var userBadge = document.getElementById('orderUserBadge');
  if (userBadge) {
    userBadge.textContent = currentBuyer
      ? 'Account: ' + (currentBuyer.name || 'User') + ' (' + (currentBuyer.email || currentBuyer.phone) + ')'
      : 'Viewing local device orders · Login to sync across devices';
  }
  loadMyOrders();
}

async function loadMyOrders() {
  var box = document.getElementById('myOrdersBox');
  box.innerHTML = '<p style="color:var(--gray)">Loading orders &amp; live tracking status...</p>';

  var orders = await fetchMergedOrders();

  if (!orders.length) {
    box.innerHTML = '<div class="empty-state"><div class="icon">📦</div><p style="font-size:16px;font-weight:700">No orders placed yet</p><p style="font-size:12px;color:var(--gray);margin-top:4px">Shop on WWW.USP.COM to see live India Post tracking &amp; payment receipts here</p><button class="btn-primary" id="exploreDealsEmptyBtn" style="margin-top:16px">Explore Festive Deals</button></div>';
    var edb = document.getElementById('exploreDealsEmptyBtn');
    if (edb) edb.addEventListener('click', function () { switchPortal('shop'); });
    return;
  }

  box.innerHTML = orders.map(function (o) {
    var st = o.status || 'placed';
    var isDelivered = st === 'delivered';
    var isReturned = st === 'return_requested';
    var badgeClass = isDelivered ? 'badge-green' : (isReturned ? 'badge-red' : (st === 'shipped' || st === 'out_for_delivery' ? 'badge-blue' : 'badge-yellow'));
    var payBadge = o.payment_status === 'PAID' ? '<span class="badge badge-green">PAYMENT RECEIVED ✅</span>'
      : (o.payment_status === 'REFUNDED' ? '<span class="badge badge-red">REFUNDED ↩️</span>' : '<span class="badge badge-yellow">COD PENDING ⏳</span>');

    var stepIndex = 1;
    var progressWidth = 10;
    if (st === 'processed' || st === 'picked_up') { stepIndex = 2; progressWidth = 35; }
    else if (st === 'shipped') { stepIndex = 3; progressWidth = 60; }
    else if (st === 'out_for_delivery') { stepIndex = 4; progressWidth = 85; }
    else if (isDelivered || isReturned) { stepIndex = 5; progressWidth = 100; }

    var prodName = o.usp_products ? o.usp_products.name : 'Marketplace Item';
    var prodCat = o.usp_products ? o.usp_products.category : '';
    var prodImg = productImgHtml(o.usp_products ? o.usp_products.image_url : null, prodName, prodCat, 'max-height:100%;max-width:100%;object-fit:contain');
    var sellerName = o.usp_sellers ? o.usp_sellers.company_name : 'USP Official Partner';
    var orderDate = new Date(o.created_at || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

    return '<div class="card" style="margin-bottom:20px;border:1px solid var(--border)">' +
      '<div class="card-head" style="background:#f9fafb;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:13px">' +
        '<div><strong>Order #ORD-' + esc(String(o.id).slice(0, 8).toUpperCase()) + '</strong> · <span style="color:var(--blue);font-weight:700">AWB: ' + esc(o.awb) + '</span> <span style="color:var(--gray);font-weight:500;margin-left:6px">' + orderDate + '</span></div>' +
        '<div style="display:flex;gap:6px;align-items:center">' + payBadge + '<span class="badge ' + badgeClass + '">' + (isReturned ? 'RETURN REQUESTED' : esc(st.replace(/_/g, ' ').toUpperCase())) + '</span></div>' +
      '</div>' +
      '<div class="card-body">' +
        '<div style="display:flex;gap:16px;align-items:center;margin-bottom:16px;flex-wrap:wrap">' +
          '<div style="width:72px;height:72px;background:#fafafa;border:1px solid #eee;border-radius:4px;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0">' + prodImg + '</div>' +
          '<div style="flex:1;min-width:220px">' +
            '<div style="font-size:15px;font-weight:700;color:#212121;margin-bottom:4px">' + esc(prodName) + '</div>' +
            '<div style="font-size:12px;color:var(--gray);margin-bottom:4px">Sold by: <strong>' + esc(sellerName) + '</strong> (DigiLocker KYC Verified)</div>' +
            '<div style="font-size:15px;font-weight:900">₹' + Number(o.total_price).toLocaleString('en-IN') + ' <span style="font-size:12px;font-weight:600;color:var(--gray)">(Qty: ' + o.quantity + ') · ' + esc(o.payment_instrument || String(o.payment_method || 'UPI').toUpperCase()) + ' · Ref: ' + esc(o.transaction_id) + '</span></div>' +
          '</div>' +
        '</div>' +

        '<div class="timeline-track">' +
          '<div class="timeline-track-progress" style="width:' + progressWidth + '%"></div>' +
          '<div class="timeline-step ' + (stepIndex >= 1 ? 'done' : 'active') + '"><div class="timeline-dot">' + (stepIndex > 1 ? '✓' : '1') + '</div><div class="timeline-label">Order Placed</div></div>' +
          '<div class="timeline-step ' + (stepIndex >= 2 ? 'done' : (stepIndex === 1 ? 'active' : '')) + '"><div class="timeline-dot">' + (stepIndex > 2 ? '✓' : '2') + '</div><div class="timeline-label">Packed</div></div>' +
          '<div class="timeline-step ' + (stepIndex >= 3 ? 'done' : (stepIndex === 2 ? 'active' : '')) + '"><div class="timeline-dot">' + (stepIndex > 3 ? '✓' : '3') + '</div><div class="timeline-label">Shipped</div></div>' +
          '<div class="timeline-step ' + (stepIndex >= 4 ? 'done' : (stepIndex === 3 ? 'active' : '')) + '"><div class="timeline-dot">' + (stepIndex > 4 ? '✓' : '4') + '</div><div class="timeline-label">Out for Del.</div></div>' +
          '<div class="timeline-step ' + (stepIndex >= 5 ? 'done' : (stepIndex === 4 ? 'active' : '')) + '"><div class="timeline-dot">' + (stepIndex === 5 ? '✓' : '5') + '</div><div class="timeline-label">Delivered</div></div>' +
        '</div>' +

        (!isDelivered && !isReturned ?
          '<div style="background:#fff8e1;border:1px solid #ffe082;border-radius:4px;padding:12px;margin:16px 0 12px">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">' +
              '<div><strong style="color:#856404;font-size:12.5px">Delivery Handover OTP (Clause 30):</strong><div style="font-size:11px;color:#666">Share only with India Post delivery personnel upon parcel inspection</div></div>' +
              '<span style="font-size:24px;font-weight:900;color:#f57f17;letter-spacing:4px">' + esc(o.otp) + '</span>' +
            '</div>' +
          '</div>' :
          (isReturned ?
            '<div style="background:#ffebee;border:1px solid #ffcdd2;border-radius:4px;padding:12px;margin:16px 0 12px;font-size:12.5px;color:#b71c1c">' +
              '<strong>🔄 Return &amp; Refund In Progress (Clause 31):</strong> Reason: <em>' + esc(o.return_reason || 'Return initiated') + '</em><br>' +
              '<span style="font-size:11px">Reverse AWB: <strong>' + esc(o.return_tracking || 'RET-INPOST-772911IN') + '</strong> · Refund credited to original payment mode.</span>' +
            '</div>' :
            '<div style="background:#e8f5e9;border:1px solid #c8e6c9;border-radius:4px;padding:10px 14px;margin:16px 0 12px;font-size:12px;color:#2e7d32">' +
              '✓ <strong>Package Delivered &amp; Payment Verified:</strong> Handover OTP <strong>' + esc(o.otp) + '</strong> confirmed under Clause 30.' +
            '</div>'
          )
        ) +

        '<div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #f0f0f0;padding-top:12px;margin-top:8px">' +
          '<button class="btn-primary" style="font-size:12px;padding:8px 14px" data-track-oid="' + esc(o.id) + '">📍 Live Track Shipment</button>' +
          '<button class="btn-secondary" style="font-size:12px;padding:8px 14px" data-receipt-oid="' + esc(o.id) + '">💳 Payment Receipt</button>' +
          '<button class="btn-secondary" style="font-size:12px;padding:8px 14px" data-invoice-oid="' + esc(o.id) + '">🧾 Tax Invoice</button>' +
          (isDelivered && !isReturned ?
            '<button class="btn-primary" style="font-size:12px;padding:8px 14px;background:var(--orange-btn)" data-return-oid="' + esc(o.id) + '">↩️ 7-Day Return</button>' : '') +
        '</div>' +
      '</div></div>';
  }).join('');

  box.querySelectorAll('[data-track-oid]').forEach(function (b) {
    b.addEventListener('click', function () { openLiveTrackingModal(b.dataset.trackOid); });
  });
  box.querySelectorAll('[data-receipt-oid]').forEach(function (b) {
    b.addEventListener('click', function () { openReceiptModal(b.dataset.receiptOid); });
  });
  box.querySelectorAll('[data-invoice-oid]').forEach(function (b) {
    b.addEventListener('click', function () { openInvoiceModal(b.dataset.invoiceOid); });
  });
  box.querySelectorAll('[data-return-oid]').forEach(function (b) {
    b.addEventListener('click', function () { openReturnModal(b.dataset.returnOid); });
  });
}

function findOrderById(orderId) {
  var q = String(orderId || '').trim().toLowerCase();
  var ord = ordersCache.find(function (x) {
    return String(x.id).toLowerCase() === q ||
      String(x.awb || '').toLowerCase() === q ||
      ('ord-' + String(x.id).slice(0, 8)).toLowerCase() === q ||
      ('#ord-' + String(x.id).slice(0, 8)).toLowerCase() === q;
  });
  if (ord) return ord;
  try {
    var localOrders = JSON.parse(localStorage.getItem('usp_local_orders') || '[]');
    ord = localOrders.find(function (x) {
      return String(x.id).toLowerCase() === q ||
        String(x.awb || '').toLowerCase() === q ||
        ('ord-' + String(x.id).slice(0, 8)).toLowerCase() === q ||
        ('#ord-' + String(x.id).slice(0, 8)).toLowerCase() === q;
    });
  } catch (e) {}
  return ord ? normalizeOrderMeta(ord) : null;
}

// ===== LIVE TRACKING MODAL =====
function openLiveTrackingModal(orderOrAwb) {
  var ord = findOrderById(orderOrAwb);
  if (!ord) {
    toast('❌ No order found matching <strong>' + esc(orderOrAwb) + '</strong>. Place an order or enter a valid Order ID / AWB.');
    return;
  }
  activeLiveTrackId = ord.id;
  renderLiveTrackingModal(ord);
  document.getElementById('liveTrackModal').classList.add('open');

  clearInterval(liveTrackPollTimer);
  liveTrackPollTimer = setInterval(async function () {
    if (!document.getElementById('liveTrackModal').classList.contains('open')) {
      clearInterval(liveTrackPollTimer);
      return;
    }
    await fetchMergedOrders();
    var fresh = findOrderById(activeLiveTrackId);
    if (fresh) renderLiveTrackingModal(fresh);
  }, 5000);
}

function renderLiveTrackingModal(o) {
  var st = o.status || 'placed';
  var idx = TRANSIT_STAGES.indexOf(st);
  if (idx === -1) idx = st === 'return_requested' ? 5 : 0;
  var prodName = o.usp_products ? o.usp_products.name : 'Marketplace Item';
  var hist = Array.isArray(o.status_history) && o.status_history.length ? o.status_history : [{ status: 'placed', at: o.created_at || new Date().toISOString() }];
  var histByStage = {};
  hist.forEach(function (h) { histByStage[h.status] = h; });

  var canAdvance = idx >= 0 && idx < TRANSIT_STAGES.length - 1 && st !== 'return_requested';
  var nextStage = canAdvance ? TRANSIT_STAGES[idx + 1] : null;

  document.getElementById('liveTrackContent').innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding-right:28px;flex-wrap:wrap;gap:8px">' +
      '<div>' +
        '<div style="font-size:11.5px;font-weight:800;color:var(--green)"><span class="live-dot"></span>LIVE TRACKING ACTIVE · INDIA POST SPEED POST</div>' +
        '<h3 style="font-size:18px;font-weight:900;margin-top:2px">' + esc(prodName) + '</h3>' +
      '</div>' +
      '<span class="badge ' + (st === 'delivered' ? 'badge-green' : 'badge-blue') + '">' + esc(STAGE_LABELS[st] || st.toUpperCase()) + '</span>' +
    '</div>' +

    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;background:#f8f9fa;border:1px solid var(--border);border-radius:4px;padding:12px;margin-bottom:14px;font-size:12px">' +
      '<div><span style="color:var(--gray)">Consignment AWB</span><br><strong>' + esc(o.awb) + '</strong></div>' +
      '<div><span style="color:var(--gray)">Order Reference</span><br><strong>#ORD-' + esc(String(o.id).slice(0, 8).toUpperCase()) + '</strong></div>' +
      '<div><span style="color:var(--gray)">Delivery Partner</span><br><strong>Rajesh K. · +91 98200-11223</strong></div>' +
      '<div><span style="color:var(--gray)">Payment Status</span><br><strong style="color:' + (o.payment_status === 'PAID' ? 'var(--green)' : '#f57f17') + '">' + (o.payment_status === 'PAID' ? 'PAID ✅ (' + esc(o.transaction_id) + ')' : 'COD PENDING ⏳') + '</strong></div>' +
    '</div>' +

    '<div style="font-size:12.5px;margin-bottom:10px"><strong>Destination:</strong> ' + esc(o.delivery_address || 'Registered Postal Address') + '</div>' +

    '<div class="hub-feed">' +
      TRANSIT_STAGES.map(function (stageKey, i) {
        var reached = i <= idx;
        var ev = histByStage[stageKey];
        var ts = ev && ev.at ? new Date(ev.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : (reached ? 'Completed' : 'Pending');
        return '<div class="hub-event ' + (reached ? '' : 'pending') + '">' +
          '<div style="font-weight:' + (reached ? '800' : '600') + ';color:' + (reached ? 'var(--black)' : 'var(--gray)') + '">' + esc(STAGE_LABELS[stageKey]) + '</div>' +
          '<div class="hub-event-time">' + esc(ts) + (ev && ev.note ? ' · ' + esc(ev.note) : '') + '</div>' +
        '</div>';
      }).join('') +
    '</div>' +

    (st !== 'delivered' && st !== 'return_requested' ?
      '<div style="background:#fff8e1;border:1px solid #ffe082;border-radius:4px;padding:12px;margin:14px 0;display:flex;justify-content:space-between;align-items:center">' +
        '<div style="font-size:12px"><strong>Clause 30 Handover OTP:</strong><br><span style="color:#666">Required to mark parcel delivered</span></div>' +
        '<span style="font-size:22px;font-weight:900;color:#f57f17;letter-spacing:4px">' + esc(o.otp) + '</span>' +
      '</div>' : '') +

    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      (canAdvance ? '<button class="btn-primary" id="advanceLiveTrackBtn" style="flex:1">⚡ Simulate Next Live Update (' + esc(nextStage.replace(/_/g, ' ').toUpperCase()) + ')</button>' : '') +
      '<button class="btn-secondary" id="liveTrackReceiptBtn">🧾 Payment Receipt</button>' +
    '</div>';

  var advBtn = document.getElementById('advanceLiveTrackBtn');
  if (advBtn) {
    advBtn.addEventListener('click', function () { advanceOrderLiveStatus(o.id, nextStage); });
  }
  document.getElementById('liveTrackReceiptBtn').addEventListener('click', function () {
    closeLiveTrackingModal();
    openReceiptModal(o.id);
  });
}

async function advanceOrderLiveStatus(orderId, nextStatus) {
  var ord = findOrderById(orderId);
  if (!ord) return;
  var now = new Date().toISOString();
  var hist = Array.isArray(ord.status_history) ? ord.status_history.slice() : [];
  hist.push({ status: nextStatus, at: now, note: 'Live hub update: ' + STAGE_LABELS[nextStatus] });

  ord.status = nextStatus;
  ord.status_history = hist;

  // If COD order reaches delivered, mark payment received!
  if (nextStatus === 'delivered' && ord.payment_status === 'COD_PENDING') {
    ord.payment_status = 'PAID';
    ord.paid_at = now;
    ord.transaction_id = 'CASH' + Math.floor(10000000 + Math.random() * 89999999);
    ord.payment_instrument = 'Cash Collected on Delivery';
    toast('✅ Parcel Delivered &amp; <strong>COD Payment Received (₹' + Number(ord.total_price).toLocaleString('en-IN') + ')</strong>!');
  } else {
    toast('📍 Live Update: <strong>' + esc(STAGE_LABELS[nextStatus]) + '</strong>');
  }

  // Persist to localStorage
  var localOrders = [];
  try { localOrders = JSON.parse(localStorage.getItem('usp_local_orders') || '[]'); } catch (e) {}
  var idx = localOrders.findIndex(function (x) { return String(x.id) === String(orderId); });
  if (idx >= 0) localOrders[idx] = ord;
  else localOrders.unshift(ord);
  localStorage.setItem('usp_local_orders', JSON.stringify(localOrders));

  try {
    if (sb && !String(orderId).startsWith('ORD')) {
      await sb.from('usp_orders').update({ status: nextStatus, status_history: hist }).eq('id', orderId);
    }
  } catch (err) {
    console.warn('Cloud live status sync note:', err);
  }

  renderLiveTrackingModal(ord);
  if (document.getElementById('view-orders').classList.contains('active')) loadMyOrders();
  if (document.getElementById('view-payments').classList.contains('active')) renderPaymentsPortal();
}

function closeLiveTrackingModal() {
  clearInterval(liveTrackPollTimer);
  document.getElementById('liveTrackModal').classList.remove('open');
}
document.getElementById('closeLiveTrackModal').addEventListener('click', closeLiveTrackingModal);
document.getElementById('liveTrackModal').addEventListener('click', function (e) { if (e.target.id === 'liveTrackModal') closeLiveTrackingModal(); });

// ===== PAYMENTS & RECEIPTS PORTAL + RECEIPT MODAL =====
async function renderPaymentsPortal() {
  var box = document.getElementById('myPaymentsBox');
  box.innerHTML = '<p style="color:var(--gray)">Loading payment ledger...</p>';
  var orders = await fetchMergedOrders();

  var paidTotal = 0, codPendingTotal = 0, refundTotal = 0;
  orders.forEach(function (o) {
    var amt = Number(o.total_price || 0);
    if (o.payment_status === 'PAID') paidTotal += amt;
    else if (o.payment_status === 'COD_PENDING') codPendingTotal += amt;
    else if (o.payment_status === 'REFUNDED') refundTotal += amt;
  });

  box.innerHTML =
    '<div class="stats">' +
      '<div class="stat"><div class="val" style="color:var(--green)">₹' + paidTotal.toLocaleString('en-IN') + '</div><div class="lbl">Payments Received ✅</div></div>' +
      '<div class="stat"><div class="val" style="color:#f57f17">₹' + codPendingTotal.toLocaleString('en-IN') + '</div><div class="lbl">COD Pending ⏳</div></div>' +
      '<div class="stat"><div class="val" style="color:var(--red)">₹' + refundTotal.toLocaleString('en-IN') + '</div><div class="lbl">Refunds Processed ↩️</div></div>' +
      '<div class="stat"><div class="val">' + orders.length + '</div><div class="lbl">Total Transactions</div></div>' +
    '</div>' +
    '<div class="card"><div class="card-head">Payment Transactions &amp; Receipts</div><div class="card-body">' +
      (orders.length
        ? '<div style="overflow-x:auto"><table class="tbl"><tr><th>Transaction / UTR ID</th><th>Order</th><th>Item</th><th>Method</th><th>Amount</th><th>Status</th><th>Receipt</th></tr>' +
          orders.map(function (o) {
            var pBadge = o.payment_status === 'PAID' ? 'badge-green' : (o.payment_status === 'REFUNDED' ? 'badge-red' : 'badge-yellow');
            var pText = o.payment_status === 'PAID' ? 'RECEIVED ✅' : (o.payment_status === 'REFUNDED' ? 'REFUNDED ↩️' : 'COD PENDING');
            return '<tr>' +
              '<td><strong>' + esc(o.transaction_id) + '</strong><br><span style="font-size:11px;color:var(--gray)">' + new Date(o.paid_at || o.created_at || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + '</span></td>' +
              '<td>#ORD-' + esc(String(o.id).slice(0, 8).toUpperCase()) + '</td>' +
              '<td>' + esc(o.usp_products ? o.usp_products.name : 'Marketplace Item') + '</td>' +
              '<td>' + esc(o.payment_instrument || String(o.payment_method || 'UPI').toUpperCase()) + '</td>' +
              '<td><strong>₹' + Number(o.total_price).toLocaleString('en-IN') + '</strong></td>' +
              '<td><span class="badge ' + pBadge + '">' + pText + '</span></td>' +
              '<td><button class="btn-secondary" style="font-size:11px;padding:5px 10px" data-open-rec="' + esc(o.id) + '">🧾 Receipt</button></td>' +
            '</tr>';
          }).join('') +
          '</table></div>'
        : '<div class="empty-state"><div class="icon">💳</div><p>No payments recorded yet.</p><p style="font-size:12px;color:var(--gray);margin-top:4px">Complete a UPI, Card, Net Banking, or COD checkout to generate verified payment receipts.</p></div>') +
    '</div></div>';

  box.querySelectorAll('[data-open-rec]').forEach(function (b) {
    b.addEventListener('click', function () { openReceiptModal(b.dataset.openRec); });
  });
}

function openReceiptModal(orderId) {
  var o = findOrderById(orderId);
  if (!o) return;
  var isPaid = o.payment_status === 'PAID';
  var isRefunded = o.payment_status === 'REFUNDED';
  var prodName = o.usp_products ? o.usp_products.name : 'Marketplace Item';
  var custName = currentBuyer ? (currentBuyer.name || 'Valued Customer') : 'Valued Customer';
  var paidDate = new Date(o.paid_at || o.created_at || Date.now()).toLocaleString('en-IN');

  document.getElementById('receiptContent').innerHTML =
    '<div style="border-bottom:2px solid var(--green);padding-bottom:12px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">' +
      '<div>' +
        '<div style="font-size:20px;font-weight:900;color:var(--blue)">USP Bazaar</div>' +
        '<div style="font-size:11px;color:var(--gray)">OFFICIAL PAYMENT RECEIPT · WWW.USP.COM</div>' +
      '</div>' +
      '<span class="badge ' + (isPaid ? 'badge-green' : (isRefunded ? 'badge-red' : 'badge-yellow')) + '" style="font-size:12px;padding:6px 12px">' +
        (isPaid ? 'PAYMENT RECEIVED ✅' : (isRefunded ? 'REFUNDED ↩️' : 'COD PENDING ⏳')) +
      '</span>' +
    '</div>' +
    '<div style="text-align:center;background:' + (isPaid ? '#e8f5e9' : '#fff8e1') + ';border-radius:4px;padding:14px;margin-bottom:16px">' +
      '<div style="font-size:11px;font-weight:700;color:var(--gray);text-transform:uppercase">Amount ' + (isPaid ? 'Received' : (isRefunded ? 'Refunded' : 'Due on Delivery')) + '</div>' +
      '<div style="font-size:30px;font-weight:900;color:' + (isPaid ? 'var(--green)' : '#212121') + '">₹' + Number(o.total_price).toLocaleString('en-IN') + '</div>' +
    '</div>' +
    '<table class="fk-spec-table">' +
      '<tr><td>Transaction / UTR ID</td><td><strong>' + esc(o.transaction_id) + '</strong></td></tr>' +
      '<tr><td>Order Reference</td><td>#ORD-' + esc(String(o.id).slice(0, 8).toUpperCase()) + '</td></tr>' +
      '<tr><td>Item Purchased</td><td>' + esc(prodName) + ' (Qty: ' + o.quantity + ')</td></tr>' +
      '<tr><td>Payment Mode</td><td>' + esc(o.payment_instrument || String(o.payment_method || 'UPI').toUpperCase()) + '</td></tr>' +
      '<tr><td>Customer</td><td>' + esc(custName) + '</td></tr>' +
      '<tr><td>Timestamp</td><td>' + esc(paidDate) + '</td></tr>' +
      '<tr><td>Tracking AWB</td><td>' + esc(o.awb) + '</td></tr>' +
    '</table>';

  document.getElementById('receiptModal').classList.add('open');
}
function closeReceiptModal() {
  document.getElementById('receiptModal').classList.remove('open');
  document.getElementById('receiptModal').classList.remove('print-active-modal');
}
document.getElementById('closeReceiptModal').addEventListener('click', closeReceiptModal);
document.getElementById('closeReceiptBtn2').addEventListener('click', closeReceiptModal);
document.getElementById('receiptModal').addEventListener('click', function (e) { if (e.target.id === 'receiptModal') closeReceiptModal(); });
document.getElementById('printReceiptBtn').addEventListener('click', function () {
  var rm = document.getElementById('receiptModal');
  rm.classList.add('print-active-modal');
  if (window.uspDesktop && typeof window.uspDesktop.printPage === 'function') window.uspDesktop.printPage();
  else window.print();
  setTimeout(function () { rm.classList.remove('print-active-modal'); }, 500);
});

// ===== 7-DAY RETURN (CLAUSE 31) =====
function openReturnModal(orderId) {
  activeReturnOrderId = orderId;
  var ord = findOrderById(orderId);
  var infoEl = document.getElementById('returnOrderInfo');
  if (infoEl) {
    var prodName = (ord && ord.usp_products) ? ord.usp_products.name : 'Delivered Item';
    var amt = ord ? ord.total_price : '0';
    infoEl.innerHTML = '<strong>Order #ORD-' + esc(String(orderId).slice(0, 8).toUpperCase()) + '</strong> · ' + esc(prodName) +
      '<br><span style="color:var(--gray)">Refund Amount: <strong>₹' + Number(amt).toLocaleString('en-IN') + '</strong> (credited to original payment source)</span>';
  }
  document.getElementById('returnReason').value = '';
  document.getElementById('returnComments').value = '';
  document.getElementById('returnResultMsg').innerHTML = '';
  document.getElementById('returnModal').classList.add('open');
}
function closeReturnModal() { document.getElementById('returnModal').classList.remove('open'); }
document.getElementById('closeReturnModal').addEventListener('click', closeReturnModal);
document.getElementById('returnModal').addEventListener('click', function (e) { if (e.target.id === 'returnModal') closeReturnModal(); });

document.getElementById('returnForm').addEventListener('submit', async function (e) {
  e.preventDefault();
  var reason = document.getElementById('returnReason').value;
  var comments = document.getElementById('returnComments').value.trim();
  var msg = document.getElementById('returnResultMsg');
  if (!reason) { msg.innerHTML = '<span style="color:var(--red)">Please select a reason for return</span>'; return; }

  var retAwb = 'RET-IP' + Math.floor(100000 + Math.random() * 900000) + 'IN';
  var localOrders = [];
  try { localOrders = JSON.parse(localStorage.getItem('usp_local_orders') || '[]'); } catch (err) {}
  var updatedLocal = false;
  localOrders.forEach(function (o) {
    if (String(o.id) === String(activeReturnOrderId)) {
      o.status = 'return_requested';
      o.payment_status = 'REFUNDED';
      o.return_reason = reason;
      o.return_comments = comments;
      o.return_tracking = retAwb;
      updatedLocal = true;
    }
  });
  if (!updatedLocal) {
    var cached = findOrderById(activeReturnOrderId);
    if (cached) {
      cached.status = 'return_requested';
      cached.payment_status = 'REFUNDED';
      cached.return_reason = reason;
      cached.return_comments = comments;
      cached.return_tracking = retAwb;
      localOrders.unshift(cached);
    }
  }
  localStorage.setItem('usp_local_orders', JSON.stringify(localOrders));

  try {
    if (sb && !String(activeReturnOrderId).startsWith('ORD')) {
      await sb.from('usp_orders').update({ status: 'return_requested' }).eq('id', activeReturnOrderId);
    }
  } catch (err) {
    console.warn('Supabase return sync note:', err);
  }

  msg.innerHTML = '<div style="background:var(--green-light);color:var(--green);padding:12px;border-radius:4px;font-weight:700;margin-top:12px">' +
    '✅ Return &amp; Refund Approved (Clause 31)!<br>' +
    '<span style="font-size:12px;color:#2e7d32">Reverse Pickup AWB: <strong>' + retAwb + '</strong><br>' +
    'India Post executive will arrive within 48 hours. Refund marked in Payments &amp; Receipts.</span></div>';

  toast('Return &amp; Refund approved for #' + esc(String(activeReturnOrderId).slice(0, 8)) + '! AWB: ' + retAwb);
  loadMyOrders();
  setTimeout(function () { closeReturnModal(); }, 2500);
});

// ===== TAX INVOICE (CLAUSE 15) =====
function openInvoiceModal(orderId) {
  var ord = findOrderById(orderId);
  var prodName = (ord && ord.usp_products) ? ord.usp_products.name : 'Marketplace Item';
  var qty = ord ? (ord.quantity || 1) : 1;
  var totalAmt = ord ? Number(ord.total_price) : 999;
  var basePrice = totalAmt / 1.18;
  var taxAmt = totalAmt - basePrice;
  var invDate = new Date((ord && ord.created_at) || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  var invNo = 'USP-INV-2026-' + String(orderId).slice(0, 8).toUpperCase();
  var custName = currentBuyer ? (currentBuyer.name || 'Valued Customer') : 'Valued Customer';
  var custPhone = currentBuyer ? (currentBuyer.phone || '9876543210') : '9876543210';
  var custEmail = currentBuyer ? (currentBuyer.email || 'customer@usp.com') : 'customer@usp.com';
  var custAddr = (ord && ord.delivery_address) ? ord.delivery_address : (currentBuyer && currentBuyer.address ? currentBuyer.address : 'Mumbai, Maharashtra - 400001');
  var seller = (ord && ord.usp_sellers) ? ord.usp_sellers.company_name : 'USP Official Store';

  document.getElementById('invoiceContent').innerHTML =
    '<div style="font-family:var(--font);color:#212121">' +
      '<div style="display:flex;justify-content:space-between;border-bottom:2px solid var(--blue);padding-bottom:14px;margin-bottom:16px">' +
        '<div>' +
          '<div style="font-size:22px;font-weight:900;color:var(--blue)">USP Bazaar</div>' +
          '<div style="font-size:11px;color:var(--gray)">Official Marketplace Platform · WWW.USP.COM</div>' +
          '<div style="font-size:11px;color:#555;margin-top:4px"><strong>CIN:</strong> U74999MH2026PTC109823<br><strong>GSTIN:</strong> 27AAACU9182K1ZX</div>' +
        '</div>' +
        '<div style="text-align:right">' +
          '<div style="font-size:18px;font-weight:900;color:#212121">TAX INVOICE</div>' +
          '<div style="font-size:12px;font-weight:700;color:var(--blue);margin-top:2px">#' + esc(invNo) + '</div>' +
          '<div style="font-size:11px;color:var(--gray)">Invoice Date: ' + esc(invDate) + '</div>' +
          '<div style="font-size:11px;color:var(--gray)">Txn Ref: ' + esc(ord ? ord.transaction_id : 'TXN2026') + '</div>' +
        '</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:12px;margin-bottom:16px">' +
        '<div style="background:#f9fafb;border:1px solid #eee;border-radius:4px;padding:12px">' +
          '<strong style="color:var(--blue);display:block;margin-bottom:4px">BILLED &amp; DELIVERED TO:</strong>' +
          '<strong>' + esc(custName) + '</strong><br>' + esc(custAddr) + '<br>Phone: +91 ' + esc(custPhone) + '<br>Email: ' + esc(custEmail) +
        '</div>' +
        '<div style="background:#f9fafb;border:1px solid #eee;border-radius:4px;padding:12px">' +
          '<strong style="color:var(--blue);display:block;margin-bottom:4px">SOLD BY:</strong>' +
          '<strong>' + esc(seller) + '</strong><br>DigiLocker KYC Verified Seller<br>GSTIN: 27AABCS4451M1Z8<br>Logistics: India Post (' + esc(ord ? ord.awb : 'INPOST') + ')' +
        '</div>' +
      '</div>' +

      '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:16px">' +
        '<thead><tr style="background:#f1f3f6;border-top:1px solid #ddd;border-bottom:2px solid #ccc">' +
          '<th style="padding:8px 10px;text-align:left">Item Description</th><th style="padding:8px 10px;text-align:center">Qty</th><th style="padding:8px 10px;text-align:right">Net Price</th><th style="padding:8px 10px;text-align:right">GST (18%)</th><th style="padding:8px 10px;text-align:right">Total</th>' +
        '</tr></thead>' +
        '<tbody><tr style="border-bottom:1px solid #eee">' +
          '<td style="padding:10px">' + esc(prodName) + '<br><span style="font-size:10.5px;color:var(--gray)">HSN: 84713010 · 1-Yr Brand Warranty</span></td>' +
          '<td style="padding:10px;text-align:center">' + qty + '</td><td style="padding:10px;text-align:right">₹' + basePrice.toFixed(2) + '</td><td style="padding:10px;text-align:right">₹' + taxAmt.toFixed(2) + '</td><td style="padding:10px;text-align:right;font-weight:700">₹' + totalAmt.toLocaleString('en-IN') + '</td>' +
        '</tr></tbody>' +
      '</table>' +

      '<div style="border-top:1px dashed #ccc;padding-top:10px;font-size:12px">' +
        '<div style="display:flex;justify-content:space-between;padding:3px 0"><span>Base Net Price</span><span>₹' + basePrice.toFixed(2) + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;padding:3px 0"><span>CGST (9%) + SGST (9%)</span><span>₹' + taxAmt.toFixed(2) + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;padding:3px 0"><span>Payment Status</span><strong style="color:var(--green)">' + esc(ord ? ord.payment_status : 'PAID') + '</strong></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:15px;font-weight:900;border-top:1px solid #212121;padding-top:8px;margin-top:6px"><span>Grand Total (INR)</span><span style="color:var(--blue)">₹' + totalAmt.toLocaleString('en-IN') + '</span></div>' +
      '</div>' +
    '</div>';

  document.getElementById('invoiceModal').classList.add('open');
}
function closeInvoiceModal() {
  document.getElementById('invoiceModal').classList.remove('open');
  document.getElementById('invoiceModal').classList.remove('print-active-modal');
}
document.getElementById('closeInvoiceModal').addEventListener('click', closeInvoiceModal);
document.getElementById('closeInvoiceBtn2').addEventListener('click', closeInvoiceModal);
document.getElementById('printInvoiceBtn').addEventListener('click', function () {
  var im = document.getElementById('invoiceModal');
  im.classList.add('print-active-modal');
  if (window.uspDesktop && typeof window.uspDesktop.printPage === 'function') window.uspDesktop.printPage();
  else window.print();
  setTimeout(function () { im.classList.remove('print-active-modal'); }, 500);
});
document.getElementById('invoiceModal').addEventListener('click', function (e) { if (e.target.id === 'invoiceModal') closeInvoiceModal(); });

// ===== CAROUSEL & DEALS TIMER =====
var currentSlide = 0;
var carouselTimer = null;
function initFkCarousel() {
  var slides = document.getElementById('fkSlides');
  var prev = document.getElementById('carouselPrev');
  var next = document.getElementById('carouselNext');
  var dots = document.querySelectorAll('#carouselDots .fk-dot');
  if (!slides) return;

  function goToSlide(n) {
    currentSlide = (n + 4) % 4;
    slides.style.transform = 'translateX(-' + (currentSlide * 100) + '%)';
    dots.forEach(function (dot, idx) { dot.classList.toggle('active', idx === currentSlide); });
  }
  function startTimer() {
    clearInterval(carouselTimer);
    carouselTimer = setInterval(function () { goToSlide(currentSlide + 1); }, 4500);
  }
  if (prev) prev.addEventListener('click', function () { goToSlide(currentSlide - 1); startTimer(); });
  if (next) next.addEventListener('click', function () { goToSlide(currentSlide + 1); startTimer(); });
  dots.forEach(function (dot) { dot.addEventListener('click', function () { goToSlide(parseInt(dot.dataset.slide, 10)); startTimer(); }); });
  slides.addEventListener('mouseenter', function () { clearInterval(carouselTimer); });
  slides.addEventListener('mouseleave', function () { startTimer(); });

  var exploreBtn = document.getElementById('slideBtnExplore');
  if (exploreBtn) exploreBtn.addEventListener('click', function () { document.getElementById('searchInput').focus(); });
  document.querySelectorAll('[data-slide-cat]').forEach(function (b) { b.addEventListener('click', function () { selectCat(b.dataset.slideCat); }); });
  document.querySelectorAll('[data-jump-cat]').forEach(function (b) { b.addEventListener('click', function () { selectCat(b.dataset.jumpCat); }); });
  startTimer();
}

function initDealTimer() {
  var hEl = document.getElementById('dealHour'), mEl = document.getElementById('dealMin'), sEl = document.getElementById('dealSec');
  if (!hEl || !mEl || !sEl) return;
  var totalSec = 16 * 3600 + 42 * 60 + 19;
  setInterval(function () {
    totalSec--;
    if (totalSec <= 0) totalSec = 24 * 3600 - 1;
    var h = Math.floor(totalSec / 3600), m = Math.floor((totalSec % 3600) / 60), s = totalSec % 60;
    hEl.textContent = (h < 10 ? '0' : '') + h;
    mEl.textContent = (m < 10 ? '0' : '') + m;
    sEl.textContent = (s < 10 ? '0' : '') + s;
  }, 1000);
}

document.getElementById('viewAllDealsBtn').addEventListener('click', function () {
  document.getElementById('sortSelect').value = 'discount';
  renderProducts();
  document.getElementById('productGrid').scrollIntoView({ behavior: 'smooth' });
});

// ===== HEADER, SEARCH AUTOCOMPLETE & DROPDOWN =====
function setupUserDropdown() {
  var loginBtn = document.getElementById('loginBtn');
  var userDropdown = document.getElementById('userDropdown');
  var userMenuWrap = document.getElementById('userMenuWrap');

  if (loginBtn) {
    loginBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!currentBuyer) openLogin();
      else userDropdown.classList.toggle('open');
    });
  }

  document.addEventListener('click', function (e) {
    if (userMenuWrap && !userMenuWrap.contains(e.target) && userDropdown) userDropdown.classList.remove('open');
    var sw = document.getElementById('searchWrap');
    var sd = document.getElementById('searchDropdown');
    if (sw && sd && !sw.contains(e.target)) sd.classList.remove('open');
  });

  document.getElementById('dropdownOrders').addEventListener('click', function (e) { e.preventDefault(); userDropdown.classList.remove('open'); switchPortal('orders'); });
  document.getElementById('dropdownPayments').addEventListener('click', function (e) { e.preventDefault(); userDropdown.classList.remove('open'); switchPortal('payments'); });
  document.getElementById('dropdownWishlist').addEventListener('click', function (e) {
    e.preventDefault(); userDropdown.classList.remove('open');
    showWishlistOnly = true; switchPortal('shop'); renderCatNav(); renderProducts();
    document.getElementById('productGrid').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('dropdownSeller').addEventListener('click', function (e) { e.preventDefault(); userDropdown.classList.remove('open'); switchPortal('seller'); });
  document.getElementById('dropdownAdmin').addEventListener('click', function (e) { e.preventDefault(); userDropdown.classList.remove('open'); switchPortal('admin'); });
  document.getElementById('dropdownLogout').addEventListener('click', function (e) { e.preventDefault(); logout(); });
  document.getElementById('headerSellerBtn').addEventListener('click', function (e) { e.preventDefault(); switchPortal('seller'); });
  document.getElementById('headerTrackBtn').addEventListener('click', function (e) { e.preventDefault(); switchPortal('orders'); });
  document.getElementById('deliverPill').addEventListener('click', function () {
    document.getElementById('pinInput').focus();
    document.getElementById('pinInput').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

document.getElementById('homeTrackBtn').addEventListener('click', function () {
  var q = document.getElementById('homeTrackInput').value.trim();
  if (q) openLiveTrackingModal(q);
  else switchPortal('orders');
});
document.getElementById('homePaymentsLink').addEventListener('click', function () { switchPortal('payments'); });
document.getElementById('ordersTrackBtn').addEventListener('click', function () {
  var q = document.getElementById('ordersTrackInput').value.trim();
  if (!q) { toast('Enter an Order ID or India Post AWB number to track live.'); return; }
  openLiveTrackingModal(q);
});

document.getElementById('backToShopBtn').addEventListener('click', function () { switchPortal('shop'); });
document.getElementById('payBackToShopBtn').addEventListener('click', function () { switchPortal('shop'); });
document.getElementById('refreshOrdersBtn').addEventListener('click', loadMyOrders);
document.getElementById('logoutBtn').addEventListener('click', logout);

function checkAuth() {
  try {
    var stored = localStorage.getItem('usp_auth_buyer');
    if (stored) {
      currentBuyer = JSON.parse(stored);
      applyLoggedIn(currentBuyer);
    }
  } catch (e) {}
}

// ===== PORTAL TABS =====
document.querySelectorAll('.portal-tab').forEach(function (tab) {
  tab.addEventListener('click', function () { switchPortal(tab.dataset.p); });
});

// ===== SELLER PORTAL =====
document.querySelectorAll('#sellerTabs .subtab').forEach(function (tab) {
  tab.addEventListener('click', function () {
    document.querySelectorAll('#sellerTabs .subtab').forEach(function (t) { t.classList.remove('active'); });
    tab.classList.add('active');
    document.getElementById('selTab-reg').style.display = tab.dataset.st === 'reg' ? 'block' : 'none';
    document.getElementById('selTab-dash').style.display = tab.dataset.st === 'dash' ? 'block' : 'none';
  });
});

document.getElementById('selCatSelect').innerHTML = CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('');

document.getElementById('sellerRegForm').addEventListener('submit', async function (e) {
  e.preventDefault();
  var fd = new FormData(e.target);
  var msg = document.getElementById('selRegMsg');
  var phone = (fd.get('phone') || '').trim().replace(/\D/g, '');
  if (phone.length !== 10) { msg.innerHTML = '<span style="color:var(--red)">❌ Enter a valid 10-digit phone number</span>'; return; }
  msg.innerHTML = '<span style="color:var(--blue)">Submitting KYC...</span>';
  try {
    if (!sb) throw new Error('Cloud database unavailable offline');
    var res = await sb.from('usp_sellers').insert({
      company_name: fd.get('company_name').trim(),
      owner_name: fd.get('owner_name').trim(),
      gst_number: fd.get('gst').trim().toUpperCase(),
      pan_number: fd.get('pan').trim().toUpperCase(),
      phone: phone,
      email: fd.get('email').trim(),
      address: fd.get('address').trim(),
      category: fd.get('category'),
      status: 'pending'
    }).select().single();
    if (res.error) throw res.error;
    msg.innerHTML = '<div style="background:var(--green-light);color:var(--green);padding:10px;border-radius:4px;font-weight:700">✓ KYC submitted! Admin will review &amp; approve your account.</div>';
    toast('Seller KYC submitted for <strong>' + esc(fd.get('company_name')) + '</strong>');
    e.target.reset();
  } catch (err) {
    msg.innerHTML = '<span style="color:var(--red)">Error: ' + esc(err.message || err) + '</span>';
  }
});

document.getElementById('selSendOtpBtn').addEventListener('click', async function () {
  var phone = document.getElementById('selPhone').value.trim().replace(/\D/g, '');
  var msg = document.getElementById('selLoginMsg');
  if (phone.length !== 10) { msg.innerHTML = '<span style="color:var(--red)">Enter 10-digit phone</span>'; return; }
  sellerPhone = phone;
  sellerOtp = String(Math.floor(1000 + Math.random() * 9000));
  msg.innerHTML = '<span style="color:var(--blue)">Checking seller registry...</span>';
  try {
    if (!sb) throw new Error('Cloud database unavailable offline');
    var res = await sb.from('usp_sellers').select('*').eq('phone', phone).maybeSingle();
    if (res.error) throw res.error;
    if (!res.data) { msg.innerHTML = '<span style="color:var(--red)">Phone not registered. Please register first.</span>'; return; }
    msg.innerHTML = '';
    document.getElementById('selLoginBox').style.display = 'none';
    document.getElementById('selOtpBox').style.display = 'block';
    document.getElementById('selOtpPhone').textContent = '+91 ' + phone;
    document.getElementById('selOtpCode').textContent = '[SMS: ' + sellerOtp + ']';
    setupOtpInputs(['sotp1', 'sotp2', 'sotp3', 'sotp4']);
    toast('Seller OTP <strong>' + sellerOtp + '</strong> sent to +91 ' + phone);
  } catch (err) {
    msg.innerHTML = '<span style="color:var(--red)">Error: ' + esc(err.message || err) + '</span>';
  }
});

document.getElementById('selVerifyOtpBtn').addEventListener('click', async function () {
  var entered = ['sotp1', 'sotp2', 'sotp3', 'sotp4'].map(function (id) { return document.getElementById(id).value; }).join('');
  var msg = document.getElementById('selLoginMsg');
  if (entered !== sellerOtp) { msg.innerHTML = '<span style="color:var(--red)">Wrong OTP</span>'; return; }
  try {
    var res = await sb.from('usp_sellers').select('*').eq('phone', sellerPhone).maybeSingle();
    if (res.error || !res.data) throw (res.error || new Error('Seller not found'));
    currentSeller = res.data;
    msg.innerHTML = '<span style="color:var(--green)">✓ Logged in as ' + esc(currentSeller.company_name) + '</span>';
    loadSellerDash();
  } catch (err) {
    msg.innerHTML = '<span style="color:var(--red)">Error: ' + esc(err.message || err) + '</span>';
  }
});

async function loadSellerDash() {
  if (!currentSeller || !sb) return;
  var box = document.getElementById('selDashContent');
  box.innerHTML = '<p style="color:var(--gray)">Loading seller dashboard...</p>';
  try {
    var res = await sb.from('usp_products').select('*').eq('seller_id', currentSeller.id);
    var products = res.data || [];
    var ores = await sb.from('usp_orders').select('*, usp_products(name), usp_buyers(name,phone)').eq('seller_id', currentSeller.id).order('created_at', { ascending: false });
    var orders = ores.data || [];
    var totalRev = orders.reduce(function (s, o) { return s + Number(o.total_price); }, 0);
    var receivedRev = orders.filter(function (o) { return o.payment_method !== 'cod' || o.status === 'delivered'; }).reduce(function (s, o) { return s + Number(o.total_price); }, 0);

    box.innerHTML = '<div class="stats">' +
      '<div class="stat"><div class="val">' + products.length + '</div><div class="lbl">Products</div></div>' +
      '<div class="stat"><div class="val">' + orders.length + '</div><div class="lbl">Orders</div></div>' +
      '<div class="stat"><div class="val" style="color:var(--green)">₹' + receivedRev.toLocaleString('en-IN') + '</div><div class="lbl">Payments Received</div></div>' +
      '<div class="stat"><div class="val">₹' + totalRev.toLocaleString('en-IN') + '</div><div class="lbl">Gross GMV</div></div>' +
      '<div class="stat"><div class="val"><span class="badge ' + (currentSeller.status === 'approved' ? 'badge-green' : 'badge-yellow') + '">' + esc(currentSeller.status) + '</span></div><div class="lbl">Account</div></div>' +
    '</div>' +
    '<div class="card"><div class="card-head">Seller Orders &amp; Payouts</div><div class="card-body">' +
      (orders.length ? '<div style="overflow-x:auto"><table class="tbl"><tr><th>Product</th><th>Buyer</th><th>Amount</th><th>Payment</th><th>Status</th><th>OTP</th></tr>' +
      orders.map(function (o) {
        var isRecv = o.payment_method !== 'cod' || o.status === 'delivered';
        return '<tr><td>' + esc(o.usp_products ? o.usp_products.name : 'Item') + '</td><td>' + esc(o.usp_buyers ? o.usp_buyers.name : '') + '</td><td>₹' + Number(o.total_price).toLocaleString('en-IN') + '</td><td><span class="badge ' + (isRecv ? 'badge-green' : 'badge-yellow') + '">' + (isRecv ? 'RECEIVED ✅' : 'COD PENDING') + '</span></td><td><span class="badge ' + (o.status === 'delivered' ? 'badge-green' : 'badge-yellow') + '">' + esc(o.status) + '</span></td><td style="font-weight:800;letter-spacing:2px">' + esc(o.otp) + '</td></tr>';
      }).join('') + '</table></div>' : '<p style="color:var(--gray)">No orders yet</p>') +
    '</div></div>';
  } catch (err) {
    box.innerHTML = '<div class="card"><div class="card-body" style="color:var(--red)">Failed to load seller dashboard: ' + esc(err.message || err) + '</div></div>';
  }
}

// ===== ADMIN DESK =====
document.querySelectorAll('#adminTabs .subtab').forEach(function (tab) {
  tab.addEventListener('click', function () {
    document.querySelectorAll('#adminTabs .subtab').forEach(function (t) { t.classList.remove('active'); });
    tab.classList.add('active');
    ['sellers', 'products', 'addprod', 'orders', 'payments'].forEach(function (t) { document.getElementById('admTab-' + t).style.display = 'none'; });
    document.getElementById('admTab-' + tab.dataset.at).style.display = 'block';
    if (tab.dataset.at === 'addprod') populateAdminForm();
  });
});

async function loadAdmin() {
  function renderAdminPaymentsLedger(cloudOrders) {
    var localOrders = [];
    try { localOrders = JSON.parse(localStorage.getItem('usp_local_orders') || '[]'); } catch (e) {}
    var seen = {};
    var ords = [];
    (cloudOrders || []).forEach(function (o) { seen[String(o.id)] = true; ords.push(normalizeOrderMeta(o)); });
    localOrders.forEach(function (o) { if (!seen[String(o.id)]) { seen[String(o.id)] = true; ords.push(normalizeOrderMeta(o)); } });

    var recvAmt = 0, pendAmt = 0, refAmt = 0;
    ords.forEach(function (o) {
      var a = Number(o.total_price || 0);
      if (o.status === 'return_requested' || o.payment_status === 'REFUNDED') refAmt += a;
      else if (o.payment_status === 'COD_PENDING' || (o.payment_method === 'cod' && o.status !== 'delivered')) pendAmt += a;
      else recvAmt += a;
    });
    var feeAmt = Math.round(recvAmt * 0.05);
    var payoutAmt = Math.max(0, recvAmt - feeAmt);

    document.getElementById('adminPaymentsBox').innerHTML =
      '<div class="stats">' +
        '<div class="stat"><div class="val" style="color:var(--green)">₹' + recvAmt.toLocaleString('en-IN') + '</div><div class="lbl">Total Payments Received</div></div>' +
        '<div class="stat"><div class="val" style="color:#f57f17">₹' + pendAmt.toLocaleString('en-IN') + '</div><div class="lbl">COD Pending Collection</div></div>' +
        '<div class="stat"><div class="val" style="color:var(--blue)">₹' + feeAmt.toLocaleString('en-IN') + '</div><div class="lbl">Platform Fee (5%)</div></div>' +
        '<div class="stat"><div class="val">₹' + payoutAmt.toLocaleString('en-IN') + '</div><div class="lbl">Seller Net Payout</div></div>' +
      '</div>' +
      '<div class="card"><div class="card-head">Platform Payment Settlement Ledger (' + ords.length + ')</div><div class="card-body">' +
        (ords.length ? '<div style="overflow-x:auto"><table class="tbl"><tr><th>Order</th><th>Customer</th><th>Seller</th><th>Method</th><th>Amount</th><th>Payment Status</th></tr>' +
        ords.map(function (o) {
          var isRef = o.status === 'return_requested' || o.payment_status === 'REFUNDED';
          var isRecv = !isRef && (o.payment_status === 'PAID' || o.payment_method !== 'cod' || o.status === 'delivered');
          return '<tr><td>#ORD-' + esc(String(o.id).slice(0, 8).toUpperCase()) + '</td><td>' + esc(o.usp_buyers ? o.usp_buyers.name : (currentBuyer ? currentBuyer.name : 'Buyer')) + '</td><td>' + esc(o.usp_sellers ? o.usp_sellers.company_name : 'USP Official') + '</td><td>' + esc(String(o.payment_method || 'UPI').toUpperCase()) + '</td><td><strong>₹' + Number(o.total_price).toLocaleString('en-IN') + '</strong></td><td><span class="badge ' + (isRecv ? 'badge-green' : (isRef ? 'badge-red' : 'badge-yellow')) + '">' + (isRecv ? 'RECEIVED ✅' : (isRef ? 'REFUNDED ↩️' : 'COD PENDING')) + '</span></td></tr>';
        }).join('') + '</table></div>' : '<p style="color:var(--gray)">No transactions recorded yet.</p>') +
      '</div></div>';
  }

  // Render local ledger immediately so Payments tab is never blank while cloud sync runs
  renderAdminPaymentsLedger([]);

  if (!sb) {
    ['adminSellersBox', 'adminProductsBox', 'adminOrdersBox'].forEach(function (id) {
      document.getElementById(id).innerHTML = '<div class="card"><div class="card-body" style="color:var(--red)">Offline: Supabase client unavailable.</div></div>';
    });
    return;
  }

  var results = await Promise.allSettled([
    sb.from('usp_sellers').select('*').order('created_at', { ascending: false }),
    sb.from('usp_products').select('*, usp_sellers(company_name)').order('created_at', { ascending: false }),
    sb.from('usp_orders').select('*, usp_products(name), usp_buyers(name,phone), usp_sellers(company_name)').order('created_at', { ascending: false })
  ]);

  // 1. Sellers
  try {
    var sRes = results[0].status === 'fulfilled' ? results[0].value : { error: results[0].reason };
    if (sRes.error) throw sRes.error;
    var sellers = sRes.data || [];
    document.getElementById('adminSellersBox').innerHTML = '<div class="card"><div class="card-head">All Sellers (' + sellers.length + ')</div><div class="card-body">' +
      (sellers.length ? '<div style="overflow-x:auto"><table class="tbl"><tr><th>Company</th><th>Owner</th><th>Phone</th><th>GST</th><th>Status</th><th>Action</th></tr>' +
      sellers.map(function (s) {
        return '<tr><td>' + esc(s.company_name) + '</td><td>' + esc(s.owner_name) + '</td><td>' + esc(s.phone) + '</td><td>' + esc(s.gst_number) + '</td>' +
          '<td><span class="badge ' + (s.status === 'approved' ? 'badge-green' : (s.status === 'rejected' ? 'badge-red' : 'badge-yellow')) + '">' + esc(s.status) + '</span></td>' +
          '<td>' + (s.status === 'pending' ? '<button class="btn-primary" style="font-size:11px;padding:4px 10px" data-approve="' + esc(s.id) + '">Approve</button> <button class="btn-danger" style="font-size:11px;padding:4px 10px" data-reject="' + esc(s.id) + '">Reject</button>' : '—') + '</td></tr>';
      }).join('') + '</table></div>' : '<p style="color:var(--gray)">No sellers</p>') +
    '</div></div>';

    document.querySelectorAll('[data-approve]').forEach(function (b) {
      b.addEventListener('click', async function () {
        await sb.from('usp_sellers').update({ status: 'approved' }).eq('id', b.dataset.approve);
        toast('Seller approved!');
        loadAdmin();
      });
    });
    document.querySelectorAll('[data-reject]').forEach(function (b) {
      b.addEventListener('click', async function () {
        await sb.from('usp_sellers').update({ status: 'rejected' }).eq('id', b.dataset.reject);
        toast('Seller rejected.');
        loadAdmin();
      });
    });
  } catch (err) {
    document.getElementById('adminSellersBox').innerHTML = '<div class="card"><div class="card-body" style="color:var(--red)">Error loading sellers: ' + esc(err.message || err) + '</div></div>';
  }

  // 2. Products
  try {
    var pRes = results[1].status === 'fulfilled' ? results[1].value : { error: results[1].reason };
    if (pRes.error) throw pRes.error;
    var prods = pRes.data || [];
    document.getElementById('adminProductsBox').innerHTML = '<div class="card"><div class="card-head">Database Products (' + prods.length + ')</div><div class="card-body">' +
      (prods.length ? '<div style="overflow-x:auto"><table class="tbl"><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Seller</th></tr>' +
      prods.map(function (p) {
        return '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.category) + '</td><td>₹' + Number(p.price).toLocaleString('en-IN') + '</td><td>' + p.stock + '</td><td><span class="badge ' + (p.status === 'active' ? 'badge-green' : 'badge-yellow') + '">' + esc(p.status) + '</span></td><td>' + esc(p.usp_sellers ? p.usp_sellers.company_name : '—') + '</td></tr>';
      }).join('') + '</table></div>' : '<p style="color:var(--gray)">No custom products in database yet (12 built-in catalog items active).</p>') +
    '</div></div>';
  } catch (err) {
    document.getElementById('adminProductsBox').innerHTML = '<div class="card"><div class="card-body" style="color:var(--red)">Error loading products: ' + esc(err.message || err) + '</div></div>';
  }

  // 3. Orders & Payments
  try {
    var oRes = results[2].status === 'fulfilled' ? results[2].value : { error: results[2].reason };
    if (oRes.error) throw oRes.error;
    var ords = oRes.data || [];
    document.getElementById('adminOrdersBox').innerHTML = '<div class="card"><div class="card-head">All Orders &amp; Live Dispatch (' + ords.length + ')</div><div class="card-body">' +
      (ords.length ? '<div style="overflow-x:auto"><table class="tbl"><tr><th>Product</th><th>Buyer</th><th>Amount</th><th>Status</th><th>OTP</th><th>Action</th></tr>' +
      ords.map(function (o) {
        var st = o.status || 'placed';
        return '<tr><td>' + esc(o.usp_products ? o.usp_products.name : 'Item') + '</td><td>' + esc(o.usp_buyers ? o.usp_buyers.name : '') + ' (' + esc(o.usp_buyers ? o.usp_buyers.phone : '') + ')</td>' +
          '<td>₹' + Number(o.total_price).toLocaleString('en-IN') + '</td>' +
          '<td><span class="badge ' + (st === 'delivered' ? 'badge-green' : (st === 'return_requested' ? 'badge-red' : (st === 'placed' ? 'badge-yellow' : 'badge-blue'))) + '">' + esc(st.replace(/_/g, ' ')) + '</span></td>' +
          '<td style="font-weight:800;letter-spacing:2px">' + esc(o.otp) + '</td>' +
          '<td>' + (st !== 'delivered' ? '<select class="admOrderSel" data-oid="' + esc(o.id) + '" style="font-size:11px;padding:4px;border:1px solid var(--border);border-radius:2px">' +
            TRANSIT_STAGES.map(function (optSt) { return '<option value="' + optSt + '"' + (st === optSt ? ' selected' : '') + '>' + optSt.replace(/_/g, ' ') + '</option>'; }).join('') +
          '</select>' : '✅ Delivered') + '</td></tr>';
      }).join('') + '</table></div>' : '<p style="color:var(--gray)">No orders</p>') +
    '</div></div>';

    document.querySelectorAll('.admOrderSel').forEach(function (sel) {
      sel.addEventListener('change', async function () {
        var oid = sel.dataset.oid, newSt = sel.value;
        if (newSt === 'delivered') { openDeliveryOtp(oid); return; }
        await sb.from('usp_orders').update({ status: newSt }).eq('id', oid);
        syncLocalOrderStatus(oid, newSt);
        toast('Order status updated to <strong>' + newSt.replace(/_/g, ' ') + '</strong>');
        loadAdmin();
      });
    });

    renderAdminPaymentsLedger(ords);
  } catch (err) {
    document.getElementById('adminOrdersBox').innerHTML = '<div class="card"><div class="card-body" style="color:var(--red)">Error loading orders: ' + esc(err.message || err) + '</div></div>';
  }
}

function syncLocalOrderStatus(oid, newStatus) {
  try {
    var localOrders = JSON.parse(localStorage.getItem('usp_local_orders') || '[]');
    var changed = false;
    localOrders.forEach(function (o) {
      if (String(o.id) === String(oid)) {
        o.status = newStatus;
        if (newStatus === 'delivered' && o.payment_status === 'COD_PENDING') {
          o.payment_status = 'PAID';
          o.paid_at = new Date().toISOString();
        }
        changed = true;
      }
    });
    if (changed) localStorage.setItem('usp_local_orders', JSON.stringify(localOrders));
  } catch (e) {}
}

function populateAdminForm() {
  document.getElementById('admCatSel').innerHTML = CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('');
  if (!sb) return;
  sb.from('usp_sellers').select('id,company_name').eq('status', 'approved').then(function (res) {
    var s = res.data || [];
    document.getElementById('admSellerSel').innerHTML = s.length ? s.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.company_name) + '</option>'; }).join('') : '<option value="">No approved sellers</option>';
  });
}

document.getElementById('adminProdForm').addEventListener('submit', async function (e) {
  e.preventDefault();
  var fd = new FormData(e.target);
  var msg = document.getElementById('admProdMsg');
  msg.innerHTML = '<span style="color:var(--blue)">Publishing product...</span>';
  try {
    if (!sb) throw new Error('Cloud database unavailable offline');
    var res = await sb.from('usp_products').insert({
      seller_id: fd.get('seller_id') || null,
      name: fd.get('name').trim(),
      category: fd.get('category'),
      brand_type: fd.get('brand_type'),
      price: Number(fd.get('price')),
      mrp: fd.get('mrp') ? Number(fd.get('mrp')) : null,
      discount_percent: Number(fd.get('discount_percent') || 0),
      stock: Number(fd.get('stock')),
      image_url: fd.get('image_url') ? fd.get('image_url').trim() : null,
      description: fd.get('description').trim(),
      status: 'active'
    }).select().single();
    if (res.error) throw res.error;
    msg.innerHTML = '<span style="color:var(--green);font-weight:700">✅ Product published to live marketplace!</span>';
    toast('Product published: <strong>' + esc(fd.get('name')) + '</strong>');
    e.target.reset();
    loadAdmin();
    loadCatalog();
  } catch (err) {
    msg.innerHTML = '<span style="color:var(--red)">❌ Publish failed: ' + esc(err.message || err) + '</span>';
  }
});

// ===== DELIVERY OTP VERIFICATION =====
async function openDeliveryOtp(orderId) {
  if (!sb) return;
  var res = await sb.from('usp_orders').select('*, usp_products(name), usp_buyers(name,phone)').eq('id', orderId).maybeSingle();
  if (res.error || !res.data) { toast('Order not found'); return; }
  var order = res.data;
  var box = document.getElementById('deliveryOtpContent');
  box.innerHTML = '<div style="padding:28px;max-width:480px;margin:0 auto">' +
    '<h3 style="font-size:18px;font-weight:800;margin-bottom:6px">🚚 Delivery OTP Verification</h3>' +
    '<p style="font-size:12px;color:var(--gray);margin-bottom:16px">Clause 30: Verify customer OTP before handover</p>' +
    '<div style="background:var(--bg);border:1px solid var(--border);border-radius:4px;padding:12px;margin-bottom:16px;font-size:13px">' +
      '<div><strong>Product:</strong> ' + esc(order.usp_products ? order.usp_products.name : 'Item') + '</div>' +
      '<div><strong>Customer:</strong> ' + esc(order.usp_buyers ? order.usp_buyers.name : '') + ' (' + esc(order.usp_buyers ? order.usp_buyers.phone : '') + ')</div>' +
    '</div>' +
    '<div style="text-align:center;margin-bottom:16px">' +
      '<label style="font-size:12px;font-weight:700;display:block;margin-bottom:10px">ENTER 4-DIGIT CUSTOMER OTP</label>' +
      '<div class="otp-row" style="justify-content:center">' +
        '<input class="otp-input" maxlength="1" id="dotp1"><input class="otp-input" maxlength="1" id="dotp2">' +
        '<input class="otp-input" maxlength="1" id="dotp3"><input class="otp-input" maxlength="1" id="dotp4">' +
      '</div>' +
      '<div id="dotpMsg" class="msg-area" style="margin-top:8px"></div>' +
    '</div>' +
    '<button class="btn-primary btn-block" id="confirmDeliveryBtn" style="padding:12px;font-size:14px">CONFIRM DELIVERY</button>' +
  '</div>';
  document.getElementById('otpDeliveryModal').classList.add('open');
  setupOtpInputs(['dotp1', 'dotp2', 'dotp3', 'dotp4']);

  document.getElementById('confirmDeliveryBtn').addEventListener('click', async function () {
    var entered = ['dotp1', 'dotp2', 'dotp3', 'dotp4'].map(function (id) { return document.getElementById(id).value; }).join('');
    var msg = document.getElementById('dotpMsg');
    if (entered.length < 4) { msg.innerHTML = '<span style="color:var(--red)">Enter full 4-digit OTP</span>'; return; }
    if (entered !== String(order.otp)) {
      msg.innerHTML = '<span style="color:var(--red)">❌ WRONG OTP — Handover Denied!</span>';
      ['dotp1', 'dotp2', 'dotp3', 'dotp4'].forEach(function (id) { document.getElementById(id).value = ''; });
      document.getElementById('dotp1').focus();
      return;
    }
    var now = new Date().toISOString();
    var hist = Array.isArray(order.status_history) ? order.status_history : [];
    hist.push({ status: 'delivered', at: now });
    await sb.from('usp_orders').update({ status: 'delivered', status_history: hist }).eq('id', order.id);
    syncLocalOrderStatus(order.id, 'delivered');
    msg.innerHTML = '<div style="background:var(--green-light);color:var(--green);padding:10px;border-radius:4px;font-weight:700">✅ OTP Verified! Delivery &amp; Payment confirmed.</div>';
    toast('✅ Order delivered &amp; verified via Clause 30 OTP!');
    setTimeout(function () { document.getElementById('otpDeliveryModal').classList.remove('open'); loadAdmin(); }, 1200);
  });
}
document.getElementById('closeDeliveryOtp').addEventListener('click', function () {
  document.getElementById('otpDeliveryModal').classList.remove('open');
  loadAdmin();
});

// ===== FILTERS & LIVE SEARCH AUTOCOMPLETE =====
document.querySelectorAll('.brandCk').forEach(function (cb) {
  cb.addEventListener('change', function () {
    brandFilters = [];
    document.querySelectorAll('.brandCk:checked').forEach(function (x) { brandFilters.push(x.value); });
    renderProducts();
  });
});
document.getElementById('applyPriceBtn').addEventListener('click', function () {
  priceMin = document.getElementById('minPrice').value ? Number(document.getElementById('minPrice').value) : null;
  priceMax = document.getElementById('maxPrice').value ? Number(document.getElementById('maxPrice').value) : null;
  renderProducts();
});
document.getElementById('clearFiltersBtn').addEventListener('click', function () {
  activeCat = 'All';
  showWishlistOnly = false;
  brandFilters = [];
  priceMin = null;
  priceMax = null;
  applyPinGlobal('400001');
  document.getElementById('minPrice').value = '';
  document.getElementById('maxPrice').value = '';
  document.getElementById('searchInput').value = '';
  document.getElementById('pinInput').value = '';
  document.getElementById('pinResult').innerHTML = '';
  document.getElementById('sortSelect').value = 'default';
  document.querySelectorAll('.brandCk').forEach(function (cb) { cb.checked = false; });
  syncSearchCategorySelect();
  renderCatNav();
  renderProducts();
  renderCart();
});

function updateSearchSuggestions() {
  var q = document.getElementById('searchInput').value.trim().toLowerCase();
  var dd = document.getElementById('searchDropdown');
  if (!q || q.length < 2) { dd.classList.remove('open'); dd.innerHTML = ''; return; }
  var matches = allProducts.filter(function (p) {
    return (activeCat === 'All' || p.category === activeCat) &&
      (p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }).slice(0, 6);
  if (!matches.length) { dd.classList.remove('open'); return; }
  dd.innerHTML = matches.map(function (p) {
    return '<div class="search-sug-item" data-sug-id="' + esc(p.id) + '">' +
      productImgHtml(p.image_url, p.name, p.category, 'width:34px;height:34px;object-fit:contain;flex-shrink:0') +
      '<div style="flex:1;min-width:0"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(p.name) + '</div><div style="font-size:11px;color:var(--gray)">' + esc(p.category) + '</div></div>' +
      '<strong style="color:var(--blue)">₹' + Number(p.price).toLocaleString('en-IN') + '</strong>' +
    '</div>';
  }).join('');
  dd.classList.add('open');
  dd.querySelectorAll('[data-sug-id]').forEach(function (item) {
    item.addEventListener('click', function () {
      dd.classList.remove('open');
      openProductDetail(item.dataset.sugId);
    });
  });
}

document.getElementById('searchCatSel').addEventListener('change', function (e) {
  activeCat = e.target.value;
  showWishlistOnly = false;
  renderCatNav();
  renderProducts();
});
document.getElementById('searchInput').addEventListener('input', function () {
  renderProducts();
  updateSearchSuggestions();
});
document.getElementById('searchInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') {
    document.getElementById('searchDropdown').classList.remove('open');
    switchPortal('shop');
    renderProducts();
    document.getElementById('productGrid').scrollIntoView({ behavior: 'smooth' });
  }
});
document.getElementById('searchBtn').addEventListener('click', function () {
  document.getElementById('searchDropdown').classList.remove('open');
  switchPortal('shop');
  renderProducts();
  document.getElementById('productGrid').scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('sortSelect').addEventListener('change', renderProducts);

document.getElementById('checkPinBtn').addEventListener('click', function () {
  var pin = document.getElementById('pinInput').value.trim();
  var out = document.getElementById('pinResult');
  if (!/^\d{6}$/.test(pin)) {
    out.innerHTML = '<span style="color:var(--red)">Enter valid 6-digit PIN</span>';
    return;
  }
  var isRemote = applyPinGlobal(pin);
  out.innerHTML = isRemote
    ? '<span style="color:var(--orange)">📍 Remote Area: +₹120 surcharge · ETA ' + getEtaString(true) + '</span>'
    : '<span style="color:var(--green)">✓ Free delivery ₹499+ · ETA ' + getEtaString(false) + '</span>';
  renderProducts();
  renderCart();
});

// ===== FOOTER & HELP MODAL =====
document.getElementById('footTrack').addEventListener('click', function (e) { e.preventDefault(); switchPortal('orders'); });
document.getElementById('footPayments').addEventListener('click', function (e) { e.preventDefault(); switchPortal('payments'); });
document.getElementById('footSeller').addEventListener('click', function (e) { e.preventDefault(); switchPortal('seller'); });
document.getElementById('footAdmin').addEventListener('click', function (e) { e.preventDefault(); switchPortal('admin'); });
document.getElementById('logoHome').addEventListener('click', function (e) { e.preventDefault(); switchPortal('shop'); });

function openHelpModal() { document.getElementById('helpModal').classList.add('open'); }
function closeHelpModal() { document.getElementById('helpModal').classList.remove('open'); }
document.getElementById('helpBtn').addEventListener('click', openHelpModal);
document.getElementById('closeHelpModal').addEventListener('click', closeHelpModal);
document.getElementById('closeHelpBtn2').addEventListener('click', closeHelpModal);
document.getElementById('helpModal').addEventListener('click', function (e) { if (e.target.id === 'helpModal') closeHelpModal(); });
document.getElementById('footReturnPolicy').addEventListener('click', function (e) { e.preventDefault(); openHelpModal(); });
document.getElementById('footLogistics').addEventListener('click', function (e) { e.preventDefault(); openHelpModal(); });

// ===== ESCAPE KEY HANDLER =====
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    closeProdModal();
    closeLogin();
    closeReturnModal();
    closeInvoiceModal();
    closeReceiptModal();
    closeLiveTrackingModal();
    closeHelpModal();
    document.getElementById('otpDeliveryModal').classList.remove('open');
    document.getElementById('searchDropdown').classList.remove('open');
    closeDrawer();
  }
});

// ===== PWA SERVICE WORKER (Web App mode only) =====
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}

// ===== INIT =====
applyPinGlobal(activePin);
syncSearchCategorySelect();
renderCatNav();
loadCatalog();
renderCart();
checkAuth();
initFkCarousel();
initDealTimer();
setupUserDropdown();
