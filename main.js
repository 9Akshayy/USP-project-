const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const path = require('path');

let mainWindow = null;

const IS_TEST_MODE = process.env.USP_TEST_MODE === '1';

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 380,
    minHeight: 600,
    show: !IS_TEST_MODE,
    title: 'USP Bazaar — Official Marketplace',
    backgroundColor: '#f1f3f6',
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'web', 'index.html'));

  if (IS_TEST_MODE) {
    const pageErrors = [];
    mainWindow.webContents.on('console-message', (_e, level, message) => {
      if (level >= 3) pageErrors.push('ConsoleError: ' + message);
    });
    mainWindow.webContents.on('did-fail-load', (_e, code, desc) => {
      console.error('did-fail-load:', code, desc);
      app.exit(1);
    });
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        // Wait briefly for initial catalog render
        await new Promise((r) => setTimeout(r, 1500));
        const report = await mainWindow.webContents.executeJavaScript(`(async function() {
          const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
          assert(window.uspDesktop && window.uspDesktop.isElectron === true, 'uspDesktop bridge missing');

          // 1. Catalog loaded
          const cards = document.querySelectorAll('.product-card');
          assert(cards.length >= 12, 'Expected >=12 product cards, got ' + cards.length);

          // 2. Logged-out dropdown should NOT be marked logged-in
          assert(!document.getElementById('userMenuWrap').classList.contains('logged-in'), 'Should not be logged-in initially');

          // 3. Category filter
          document.querySelector('.cat-item[data-c="Watches"]').click();
          const watchCards = document.querySelectorAll('.product-card');
          assert(watchCards.length >= 2, 'Expected >=2 watch cards, got ' + watchCards.length);

          // 4. Search + Clear
          const sInput = document.getElementById('searchInput');
          sInput.value = 'Stainless';
          sInput.dispatchEvent(new Event('input'));
          assert(document.querySelectorAll('.product-card').length >= 1, 'Search Stainless failed');
          document.getElementById('clearFiltersBtn').click();
          assert(document.querySelectorAll('.product-card').length >= 12, 'Clear filters failed');

          // 5. PIN code remote & standard
          document.getElementById('pinInput').value = '795001';
          document.getElementById('checkPinBtn').click();
          assert(document.getElementById('pinResult').textContent.includes('120'), 'Remote PIN surcharge missing');
          document.getElementById('pinInput').value = '411001';
          document.getElementById('checkPinBtn').click();
          assert(document.getElementById('pinResult').textContent.includes('Free delivery'), 'Standard PIN message missing');

          // 6. Product Detail Modal + Add to Cart + Cart Drawer
          document.querySelector('.product-card').click();
          assert(document.getElementById('prodModal').classList.contains('open'), 'Product modal did not open');
          assert(document.querySelector('.prod-detail-grid') !== null, 'Responsive prod-detail-grid missing');
          document.getElementById('mdAddCart').click();
          assert(!document.getElementById('prodModal').classList.contains('open'), 'Product modal did not close after Add to Cart');
          assert(document.getElementById('cartDrawer').classList.contains('open'), 'Cart drawer did not open');
          assert(document.getElementById('cartBadge').textContent === '1', 'Cart badge should be 1');

          // 7. Checkout 4-Step Accordion
          document.getElementById('checkoutBtn').click();
          assert(document.querySelectorAll('.co-step').length === 4, 'Expected 4 checkout steps');
          assert(document.getElementById('placeOrderBtn') !== null, 'Place Order button missing');
          document.getElementById('closeDrawer').click();

          // 8. Help Modal
          document.getElementById('helpBtn').click();
          assert(document.getElementById('helpModal').classList.contains('open'), 'Help modal did not open');
          const helpRect = document.getElementById('helpBtn').getBoundingClientRect();
          assert(helpRect.width > 40 && helpRect.height > 20, 'Help button styling missing');
          document.getElementById('closeHelpBtn2').click();

          // 9. Orders, Invoice & Return Modal (using clean temporary localStorage fixture)
          localStorage.setItem('usp_auth_buyer', JSON.stringify({ id: 'usr_test', name: 'Test Buyer', email: 'test@usp.com', phone: '9876543210', address: 'Mumbai' }));
          localStorage.setItem('usp_local_orders', JSON.stringify([{
            id: 'ORD999999',
            buyer_id: 'usr_test',
            product_id: 'd1',
            quantity: 1,
            total_price: 1499,
            status: 'delivered',
            otp: '4321',
            payment_method: 'upi',
            delivery_address: 'Mumbai - 400001',
            created_at: new Date().toISOString(),
            usp_products: { name: 'Classic Stainless Steel Watch', category: 'Watches', image_url: '' },
            usp_sellers: { company_name: 'USP Official Store' }
          }]));
          checkAuth();
          assert(document.getElementById('userMenuWrap').classList.contains('logged-in'), 'Logged-in state not applied');
          showMyOrders();
          await new Promise((r) => setTimeout(r, 300));
          assert(document.getElementById('myOrdersBox').textContent.includes('Classic Stainless Steel Watch'), 'Order item name missing');

          // Invoice modal check
          document.querySelector('[data-invoice-oid="ORD999999"]').click();
          assert(document.getElementById('invoiceModal').classList.contains('open'), 'Invoice modal did not open');
          assert(document.getElementById('invoiceContent').textContent.includes('Classic Stainless Steel Watch'), 'Invoice product name missing');
          document.getElementById('closeInvoiceBtn2').click();

          // Return modal check
          document.querySelector('[data-return-oid="ORD999999"]').click();
          assert(document.getElementById('returnModal').classList.contains('open'), 'Return modal did not open');
          assert(document.getElementById('returnOrderInfo').textContent.includes('Classic Stainless Steel Watch'), 'Return modal product missing');
          document.getElementById('closeReturnModal').click();

          // 10. Seller & Admin Portal tabs
          document.querySelector('.portal-tab[data-p="seller"]').click();
          assert(document.getElementById('view-seller').classList.contains('active'), 'Seller view did not activate');
          document.querySelector('.portal-tab[data-p="admin"]').click();
          assert(document.getElementById('view-admin').classList.contains('active'), 'Admin view did not activate');

          // Clean up test state
          localStorage.removeItem('usp_auth_buyer');
          localStorage.removeItem('usp_local_orders');
          localStorage.removeItem('usp_cart');
          return { ok: true, cardCount: cards.length };
        })();`);
        if (pageErrors.length) {
          throw new Error('Renderer errors detected:\n' + pageErrors.join('\n'));
        }
        console.log('Electron E2E assertions passed:', JSON.stringify(report));
        app.exit(0);
      } catch (err) {
        console.error('Electron E2E test failed:', err);
        app.exit(1);
      }
    });
  }

  // Open external links safely in the user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:')) {
        shell.openExternal(url);
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function buildMenu() {
  const template = [
    {
      label: 'App',
      submenu: [
        {
          label: 'Home (Shop)',
          accelerator: 'CmdOrCtrl+H',
          click: () => {
            if (mainWindow) mainWindow.webContents.executeJavaScript("document.querySelector('[data-p=\"shop\"]')?.click()");
          }
        },
        {
          label: 'My Orders',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            if (mainWindow) mainWindow.webContents.executeJavaScript("document.querySelector('[data-p=\"orders\"]')?.click()");
          }
        },
        { type: 'separator' },
        {
          label: 'Print Page / Invoice',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            if (mainWindow) mainWindow.webContents.print();
          }
        },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        { role: 'toggleDevTools' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'USP Helpline & Support',
          click: () => {
            if (mainWindow) mainWindow.webContents.executeJavaScript("document.getElementById('helpBtn')?.click()");
          }
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle('print-page', async () => {
  if (mainWindow) {
    mainWindow.webContents.print();
    return true;
  }
  return false;
});

app.whenReady().then(() => {
  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
