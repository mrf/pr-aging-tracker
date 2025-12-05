const { app, Tray, Menu, shell, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const gh = require('./gh');

let tray = null;
let config = null;
let refreshInterval = null;

// Color emoji mapping for menu items
const colorEmoji = {
  green: '\u{1F7E2}',   // Green circle
  yellow: '\u{1F7E1}',  // Yellow circle
  orange: '\u{1F7E0}',  // Orange circle
  red: '\u{1F534}'      // Red circle
};

/**
 * Load configuration from config.json
 */
function loadConfig() {
  const configPath = path.join(__dirname, 'config.json');
  try {
    const data = fs.readFileSync(configPath, 'utf8');
    config = JSON.parse(data);
  } catch (err) {
    console.error('Failed to load config.json:', err.message);
    config = {
      repos: [],
      refreshIntervalMinutes: 5,
      thresholds: { yellow: 1, orange: 4, red: 7 }
    };
  }
}

/**
 * Get the icon path for a given color
 */
function getIconPath(color) {
  return path.join(__dirname, 'assets', `icon-${color}.png`);
}

/**
 * Create a native image for the tray icon
 */
function createTrayIcon(color) {
  const iconPath = getIconPath(color);
  if (fs.existsSync(iconPath)) {
    const icon = nativeImage.createFromPath(iconPath);
    // Resize for menu bar (16x16 on most systems, 22x22 on some)
    return icon.resize({ width: 16, height: 16 });
  }
  // Fallback: create a simple colored icon using template
  return nativeImage.createEmpty();
}

/**
 * Build the context menu from PR data
 */
function buildMenu(prs) {
  const menuItems = [];

  // Header
  const prCount = prs.length;
  menuItems.push({
    label: prCount === 0 ? 'No Open PRs' : `Your Open PRs (${prCount})`,
    enabled: false
  });
  menuItems.push({ type: 'separator' });

  // Sort PRs by age (oldest first)
  const sortedPRs = [...prs].sort((a, b) => {
    const ageA = gh.calculateAgeDays(a.createdAt);
    const ageB = gh.calculateAgeDays(b.createdAt);
    return ageB - ageA;
  });

  // PR items
  for (const pr of sortedPRs) {
    const ageDays = gh.calculateAgeDays(pr.createdAt);
    const color = gh.getColorStatus(ageDays, config.thresholds);
    const ageStr = gh.formatAge(ageDays);
    const emoji = colorEmoji[color];
    const draft = pr.isDraft ? '[Draft] ' : '';
    const repoShort = pr.repo.split('/').pop();

    menuItems.push({
      label: `${emoji} ${draft}${pr.title}  ${ageStr}  #${pr.number}  (${repoShort})`,
      click: () => {
        shell.openExternal(pr.url);
      }
    });
  }

  if (prs.length > 0) {
    menuItems.push({ type: 'separator' });
  }

  // Actions
  menuItems.push({
    label: '\u21BB Refresh',
    click: () => {
      refreshPRs();
    }
  });

  menuItems.push({ type: 'separator' });

  menuItems.push({
    label: 'Quit',
    click: () => {
      app.quit();
    }
  });

  return Menu.buildFromTemplate(menuItems);
}

/**
 * Refresh PR data and update the tray
 */
async function refreshPRs() {
  if (!config || config.repos.length === 0) {
    tray.setContextMenu(buildMenu([]));
    return;
  }

  try {
    const prs = await gh.getAllMyPRs(config.repos);

    // Determine worst color for tray icon
    const colors = prs.map(pr => {
      const ageDays = gh.calculateAgeDays(pr.createdAt);
      return gh.getColorStatus(ageDays, config.thresholds);
    });

    const worstColor = prs.length > 0 ? gh.getWorstColor(colors) : 'green';

    // Update tray icon
    const icon = createTrayIcon(worstColor);
    tray.setImage(icon);

    // Update tray title (shows next to icon on macOS)
    tray.setTitle(prs.length > 0 ? String(prs.length) : '');

    // Update tooltip
    tray.setToolTip(`PR Aging Tracker - ${prs.length} open PRs`);

    // Update menu
    tray.setContextMenu(buildMenu(prs));

  } catch (err) {
    console.error('Failed to refresh PRs:', err.message);
  }
}

/**
 * Initialize the app
 */
function createTray() {
  loadConfig();

  // Create tray with initial icon
  const icon = createTrayIcon('green');
  tray = new Tray(icon);
  tray.setToolTip('PR Aging Tracker - Loading...');

  // Initial context menu
  tray.setContextMenu(buildMenu([]));

  // Initial refresh
  refreshPRs();

  // Set up refresh interval
  const intervalMs = (config.refreshIntervalMinutes || 5) * 60 * 1000;
  refreshInterval = setInterval(refreshPRs, intervalMs);
}

// Hide dock icon on macOS (menu bar apps don't need dock presence)
if (process.platform === 'darwin') {
  app.dock.hide();
}

app.whenReady().then(createTray);

app.on('window-all-closed', () => {
  // Don't quit on window close - we're a menu bar app
});

app.on('before-quit', () => {
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
});
