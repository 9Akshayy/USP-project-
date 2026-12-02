const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync, spawn } = require('child_process');
const { startServer } = require('../server');

const ROOT = path.resolve(__dirname, '..');

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    }).on('error', reject);
  });
}

function findBrowser() {
  const candidates = [
    path.join(process.env['ProgramFiles'] || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(process.env['ProgramFiles'] || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe')
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'JS evaluation failed');
    }
    return res.result ? res.result.value : undefined;
  }

  close() {
    this.ws.close();
  }
}

async function runBrowserE2E(baseUrl) {
  const browserPath = findBrowser();
  assert.ok(browserPath, 'Chrome or Edge browser not found for E2E test');

  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'usp-e2e-'));
  const debugPort = 9222 + Math.floor(Math.random() * 500);
  const child = spawn(
    browserPath,
    [
      '--headless=new',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${tmpProfile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--window-size=1280,840',
      baseUrl
    ],
    { stdio: 'ignore' }
  );

  let cdp = null;
  try {
    let target = null;
    for (let i = 0; i < 40; i++) {
      try {
        const resp = await fetch(`http://127.0.0.1:${debugPort}/json`);
        const list = await resp.json();
        target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (target) break;
      } catch (_) {}
      await new Promise((r) => setTimeout(r, 250));
    }
    assert.ok(target, 'Timed out waiting for headless browser CDP target');

    cdp = new CDPClient(target.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 840,
      deviceScaleFactor: 1,
      mobile: false
    });

    // Wait for page + initial catalog load
    for (let i = 0; i < 30; i++) {
      const ready = await cdp.eval(`document.readyState === 'complete' && document.querySelectorAll('.product-card').length >= 12`);
      if (ready) break;
      await new Promise((r) => setTimeout(r, 250));
    }

    const desktopResult = await cdp.eval(`(async function() {
      const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

      // 1. Initial Storefront & Amazon/Flipkart hybrid sections
      const cards = document.querySelectorAll('.product-card');
      assert(cards.length >= 12, 'Expected >=12 product cards, got ' + cards.length);
      assert(document.querySelectorAll('.az-box').length === 4, 'Expected 4 Amazon-style showcase boxes');
      assert(!document.getElementById('userMenuWrap').classList.contains('logged-in'), 'User menu should not be logged-in initially');
      assert(!document.getElementById('loginModal').classList.contains('open'), 'Login modal should not block startup');

      // 2. Category filter, Sidebar sync & Search Dropdown autocomplete
      document.querySelector('.cat-item[data-c="Watches"]').click();
      const watchCards = document.querySelectorAll('.product-card');
      assert(watchCards.length >= 2, 'Expected >=2 Watches cards, got ' + watchCards.length);
      assert(document.querySelector('input[name="catR"][value="Watches"]').checked, 'Sidebar category radio did not sync');

      // 3. Search, Sort & Clear All
      const sInput = document.getElementById('searchInput');
      sInput.value = 'Stainless';
      sInput.dispatchEvent(new Event('input'));
      assert(document.querySelectorAll('.product-card').length >= 1, 'Search Stainless failed');
      assert(document.getElementById('searchDropdown').classList.contains('open'), 'Search autocomplete dropdown did not open');
      document.getElementById('clearFiltersBtn').click();
      assert(document.querySelectorAll('.product-card').length >= 12, 'Clear filters failed');
      document.getElementById('sortSelect').value = 'price_asc';
      document.getElementById('sortSelect').dispatchEvent(new Event('change'));

      // 4. Wishlist toggle & Wishlist view
      document.querySelector('.btn-wish').click();
      assert(document.getElementById('dropdownWishCount').textContent === '1', 'Wishlist count did not increment');

      // 5. PIN code remote & standard check
      document.getElementById('pinInput').value = '795001';
      document.getElementById('checkPinBtn').click();
      assert(document.getElementById('pinResult').textContent.includes('120'), 'Remote PIN surcharge missing');
      document.getElementById('pinInput').value = '400001';
      document.getElementById('checkPinBtn').click();
      assert(document.getElementById('pinResult').textContent.includes('Free delivery'), 'Standard PIN message missing');

      // 6. Product Detail Modal + Review Submission + Recently Viewed + Add to Cart
      document.querySelector('.product-card').click();
      assert(document.getElementById('prodModal').classList.contains('open'), 'Product modal did not open');
      assert(document.querySelector('.prod-detail-grid') !== null, 'Responsive prod-detail-grid missing');
      assert(document.getElementById('recentSection').style.display === 'block', 'Recently viewed strip did not show');
      document.getElementById('revTitle').value = 'Solid Build';
      document.getElementById('revBody').value = 'Works great on delivery!';
      document.getElementById('writeReviewForm').dispatchEvent(new Event('submit', { cancelable: true }));
      assert(document.getElementById('prodReviewsList').textContent.includes('Solid Build'), 'Submitted review did not render');
      document.getElementById('detailPinInput').value = '400001';
      document.getElementById('detailPinBtn').click();
      assert(document.getElementById('detailPinMsg').textContent.includes('Standard Delivery'), 'Detail modal PIN check failed');
      document.getElementById('mdAddCart').click();
      assert(!document.getElementById('prodModal').classList.contains('open'), 'Product modal did not close');
      assert(document.getElementById('cartDrawer').classList.contains('open'), 'Cart drawer did not open');
      assert(document.getElementById('cartBadge').textContent === '1', 'Cart badge should be 1');

      // 7. Cart qty +/- & Checkout 4-step Payment Gateway Accordion
      document.querySelector('[data-inc="0"]').click();
      assert(document.getElementById('cartBadge').textContent === '2', 'Cart qty increment failed');
      document.getElementById('checkoutBtn').click();
      assert(document.querySelectorAll('.co-step').length === 4, 'Expected 4 checkout steps');
      assert(document.querySelectorAll('.pay-card').length === 4, 'Expected 4 payment method options');
      document.querySelector('.pay-card[data-pay="card"]').click();
      assert(document.getElementById('payCardNum') !== null, 'Card payment panel did not render');
      document.querySelector('.pay-card[data-pay="upi"]').click();
      assert(document.getElementById('payUpiId') !== null, 'UPI payment panel did not render');
      assert(document.getElementById('placeOrderBtn') !== null, 'Place Order button missing');
      document.getElementById('closeDrawer').click();

      // 8. Help Modal & Floating Button Geometry
      const helpRect = document.getElementById('helpBtn').getBoundingClientRect();
      assert(helpRect.width > 50 && helpRect.height > 25 && helpRect.right <= window.innerWidth, 'Floating help button geometry invalid');
      document.getElementById('helpBtn').click();
      assert(document.getElementById('helpModal').classList.contains('open'), 'Help modal did not open');
      document.getElementById('closeHelpBtn2').click();

      // 9. Orders, Live Tracking Simulation (COD -> PAID), Payment Receipt, Tax Invoice & 7-Day Return Modal
      localStorage.setItem('usp_auth_buyer', JSON.stringify({ id: 'usr_test', name: 'Test Buyer', email: 'test@usp.com', phone: '9876543210', address: 'Mumbai' }));
      localStorage.setItem('usp_local_orders', JSON.stringify([{
        id: 'ORD999999',
        awb: 'INPOST999999IN',
        buyer_id: 'usr_test',
        product_id: 'd1',
        quantity: 1,
        total_price: 1499,
        status: 'out_for_delivery',
        otp: '4321',
        payment_method: 'cod',
        payment_status: 'COD_PENDING',
        transaction_id: 'COD2026999999',
        delivery_address: 'Mumbai - 400001',
        created_at: new Date().toISOString(),
        status_history: [{ status: 'placed', at: new Date().toISOString() }, { status: 'out_for_delivery', at: new Date().toISOString() }],
        usp_products: { name: 'Classic Stainless Steel Watch', category: 'Watches', image_url: '' },
        usp_sellers: { company_name: 'USP Official Store' }
      }]));
      checkAuth();
      assert(document.getElementById('userMenuWrap').classList.contains('logged-in'), 'Logged-in class missing');
      switchPortal('orders');
      await new Promise((r) => setTimeout(r, 400));
      assert(document.getElementById('myOrdersBox').textContent.includes('Classic Stainless Steel Watch'), 'Order item name missing');

      document.querySelector('[data-track-oid="ORD999999"]').click();
      assert(document.getElementById('liveTrackModal').classList.contains('open'), 'Live tracking modal did not open');
      assert(document.getElementById('liveTrackContent').textContent.includes('INPOST999999IN'), 'AWB missing in live tracking');
      document.getElementById('advanceLiveTrackBtn').click();
      await new Promise((r) => setTimeout(r, 300));
      assert(document.getElementById('liveTrackContent').textContent.includes('PAID'), 'COD did not auto-flip to PAID on delivery');
      document.getElementById('closeLiveTrackModal').click();

      document.querySelector('[data-receipt-oid="ORD999999"]').click();
      assert(document.getElementById('receiptModal').classList.contains('open'), 'Payment receipt modal did not open');
      assert(document.getElementById('receiptContent').textContent.includes('PAYMENT RECEIVED'), 'Receipt missing PAYMENT RECEIVED');
      document.getElementById('closeReceiptBtn2').click();

      switchPortal('payments');
      await new Promise((r) => setTimeout(r, 300));
      assert(document.getElementById('myPaymentsBox').textContent.includes('RECEIVED'), 'Payments portal missing received transaction');

      switchPortal('orders');
      await new Promise((r) => setTimeout(r, 300));
      document.querySelector('[data-invoice-oid="ORD999999"]').click();
      assert(document.getElementById('invoiceModal').classList.contains('open'), 'Invoice modal did not open');
      assert(document.getElementById('invoiceContent').textContent.includes('Classic Stainless Steel Watch'), 'Invoice item name missing');
      document.getElementById('closeInvoiceBtn2').click();

      document.querySelector('[data-return-oid="ORD999999"]').click();
      assert(document.getElementById('returnModal').classList.contains('open'), 'Return modal did not open');
      assert(document.getElementById('returnOrderInfo').textContent.includes('Classic Stainless Steel Watch'), 'Return modal item missing');
      document.getElementById('closeReturnModal').click();

      // 10. Seller Portal & Admin Desk + Admin Payments Ledger
      document.querySelector('.portal-tab[data-p="seller"]').click();
      assert(document.getElementById('view-seller').classList.contains('active'), 'Seller portal did not activate');
      document.querySelector('.portal-tab[data-p="admin"]').click();
      assert(document.getElementById('view-admin').classList.contains('active'), 'Admin desk did not activate');
      await new Promise((r) => setTimeout(r, 1200));
      const admText = document.getElementById('adminSellersBox').textContent;
      assert(admText.includes('Sellers') || admText.includes('No sellers'), 'Admin sellers box did not render: ' + admText);
      document.querySelector('#adminTabs .subtab[data-at="payments"]').click();
      assert(document.getElementById('adminPaymentsBox').textContent.includes('Total Payments Received'), 'Admin payments ledger did not render');

      // Reset to shop & clean up
      document.querySelector('.portal-tab[data-p="shop"]').click();
      logout();
      localStorage.clear();
      return { ok: true, cards: cards.length, desktopOverflow: document.documentElement.scrollWidth > window.innerWidth };
    })();`);

    assert.strictEqual(desktopResult.ok, true);
    assert.strictEqual(desktopResult.desktopOverflow, false, 'Desktop viewport has horizontal overflow');
    console.log('   OK Desktop E2E passed:', JSON.stringify(desktopResult));

    // Check mobile viewport responsiveness (390x844)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise((r) => setTimeout(r, 200));
    const mobileOverflow = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth`);
    assert.strictEqual(mobileOverflow, false, 'Mobile viewport (390px) has horizontal overflow');
    console.log('   OK Mobile viewport responsiveness (390x844) passed');

    // Check for any uncaught runtime exceptions
    const runtimeExceptions = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
    assert.strictEqual(runtimeExceptions.length, 0, 'Uncaught JS exceptions: ' + JSON.stringify(runtimeExceptions));
    console.log('   OK Zero uncaught runtime JS exceptions');
  } finally {
    if (cdp) cdp.close();
    await new Promise((res) => {
      let done = false;
      const finish = () => { if (!done) { done = true; res(); } };
      child.once('exit', finish);
      child.kill();
      setTimeout(finish, 2000);
    });
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (_) {}
  }
}

async function run() {
  console.log('1. Checking JS syntax & JSON validity...');
  for (const rel of ['desktop.js', 'main.js', 'preload.js', 'server.js', 'web/app.js', 'web/sw.js']) {
    execFileSync(process.execPath, ['--check', path.join(ROOT, rel)]);
    console.log('   OK syntax:', rel);
  }
  JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  JSON.parse(fs.readFileSync(path.join(ROOT, 'web/manifest.json'), 'utf8'));
  console.log('   OK JSON: package.json, web/manifest.json');

  console.log('2. Verifying Web App server endpoints...');
  const server = await startServer(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    const routes = [
      ['/', 'text/html', 'USP Bazaar'],
      ['/styles.css', 'text/css', '.help-btn'],
      ['/app.js', 'application/javascript', 'loadCatalog'],
      ['/manifest.json', 'application/json', 'USP Bazaar'],
      ['/sw.js', 'application/javascript', 'CACHE_NAME'],
      ['/icon.svg', 'image/svg+xml', '<svg'],
      ['/health', 'application/json', '"status":"ok"']
    ];
    for (const [route, expectedType, snippet] of routes) {
      const r = await fetchUrl(baseUrl + route);
      assert.strictEqual(r.status, 200, `${route} returned ${r.status}`);
      assert.ok(r.headers['content-type'].includes(expectedType), `${route} wrong content-type: ${r.headers['content-type']}`);
      assert.ok(r.body.includes(snippet), `${route} missing expected content`);
      console.log(`   OK GET ${route} (${r.status})`);
    }

    console.log('3. Running Headless Chromium E2E UI & flow verification...');
    await runBrowserE2E(baseUrl);
  } finally {
    await new Promise((res) => server.close(res));
  }

  console.log('ALL CHECKS PASSED!');
}

run().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
