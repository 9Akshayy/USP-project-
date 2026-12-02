const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { startServer } = require('./server');

function findBrowser() {
  const candidates = [
    path.join(process.env['ProgramFiles'] || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env['LOCALAPPDATA'] || '', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(process.env['ProgramFiles'] || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe')
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

async function launchDesktopApp() {
  const server = await startServer(0, '127.0.0.1');
  const { port } = server.address();
  const appUrl = `http://127.0.0.1:${port}/`;

  // Prefer Electron if binary is installed locally
  const electronExe = path.join(__dirname, 'node_modules', 'electron', 'dist', 'electron.exe');
  if (fs.existsSync(electronExe)) {
    const child = spawn(electronExe, ['.'], { cwd: __dirname, stdio: 'inherit' });
    child.on('exit', (code) => {
      server.close(() => process.exit(code || 0));
    });
    return;
  }

  const browser = findBrowser();
  if (!browser) {
    console.log(`No Chromium desktop shell found. Open ${appUrl} in your browser.`);
    return;
  }

  const profileDir = path.join(
    process.env.LOCALAPPDATA || path.join(__dirname, '.app-profile'),
    'USP-Bazaar-Desktop'
  );
  fs.mkdirSync(profileDir, { recursive: true });

  console.log(`Launching USP Bazaar Desktop App (${path.basename(browser)}) -> ${appUrl}`);
  const child = spawn(
    browser,
    [
      `--app=${appUrl}`,
      `--user-data-dir=${profileDir}`,
      '--window-size=1280,840',
      '--no-first-run',
      '--no-default-browser-check'
    ],
    { stdio: 'ignore' }
  );

  child.on('exit', (code) => {
    server.close(() => process.exit(code || 0));
  });
}

launchDesktopApp().catch((err) => {
  console.error('Failed to launch USP Bazaar Desktop App:', err);
  process.exit(1);
});
