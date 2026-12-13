import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Use an existing Playwright install; no browser tooling is shipped with the app.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefix = '/viewportlab/';
const server = http.createServer(async (request, response) => {
  try {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const relative = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname.slice(1);
    const filename = path.resolve(root, 'dist', relative || 'index.html');
    if (!filename.startsWith(path.resolve(root, 'dist') + path.sep)) throw Error('Invalid path');
    const data = await readFile(filename);
    const type = filename.endsWith('.png') ? 'image/png'
      : filename.endsWith('.webmanifest') ? 'application/manifest+json'
      : filename.endsWith('.js') ? 'text/javascript'
      : filename.endsWith('.json') ? 'application/json'
      : filename.endsWith('.svg') ? 'image/svg+xml'
      : 'text/html';
    response.setHeader('Content-Type', type);
    response.end(data);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}${prefix}`;
const browser = await chromium.launch();
const errors = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
const page = await context.newPage();
page.setDefaultTimeout(7000);
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const wait = () => page.waitForTimeout(420);
const sidebar = page.locator('.app-sidebar');
const screenshotDir = process.env.UI_SCREENSHOTS;

async function screenshot(name) {
  if (!screenshotDir) return;
  await mkdir(screenshotDir, { recursive: true });
  await page.screenshot({ path: path.join(screenshotDir, `${name}.png`) });
}

async function withinViewport(locator, description) {
  const bounds = await locator.boundingBox();
  const viewport = page.viewportSize();
  assert(bounds, `${description}: missing element`);
  assert(bounds.x >= -1 && bounds.y >= -1, `${description}: clipped at top/left ${JSON.stringify(bounds)}`);
  assert(bounds.x + bounds.width <= viewport.width + 1, `${description}: clipped at right`);
  assert(bounds.y + bounds.height <= viewport.height + 1, `${description}: clipped at bottom`);
}

async function indicatorMatches(containerSelector) {
  const difference = await page.locator(containerSelector).evaluate((container) => {
    const active = container.querySelector('[data-slide-active="true"]').getBoundingClientRect();
    const indicator = container.querySelector('.slide-indicator').getBoundingClientRect();
    return Math.max(Math.abs(active.x - indicator.x), Math.abs(active.y - indicator.y),
      Math.abs(active.width - indicator.width), Math.abs(active.height - indicator.height));
  });
  assert(difference < 1.1, `${containerSelector}: indicator displaced by ${difference}px`);
}

async function navigate(label) {
  if (page.viewportSize().width < 1024) {
    await page.getByRole('button', { name: 'Open navigation menu', exact: true }).click();
    await wait();
  }
  await sidebar.getByRole('button', { name: new RegExp(label) }).click();
  await wait();
}

async function closeModal() {
  const modal = page.locator('.modal-panel');
  await modal.locator('button[aria-label^="Close"]').first().click();
  await modal.waitFor({ state: 'detached' });
}

try {
  await page.goto(url);
  await page.getByText('No viewport cards yet', { exact: true }).waitFor();
  assert.equal(await page.locator('#workspace-target-url').inputValue(), '');
  assert.equal(await page.locator('.preview-card').count(), 0);
  const brand = await page.locator('.brand-icon').evaluate((img) => ({
    src: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight, complete: img.complete
  }));
  assert.equal(brand.complete, true, 'Brand logo did not load');
  assert.ok(brand.width > 0 && brand.height > 0, 'Brand logo is broken');
  const focusStyle = await page.evaluate(() => {
    const control = document.querySelector('.settings-rail-item, button');
    control.focus();
    const styles = getComputedStyle(control);
    return {
      outline: styles.outlineStyle,
      boxShadow: styles.boxShadow,
      tapHighlight: getComputedStyle(document.documentElement).webkitTapHighlightColor
    };
  });
  assert.equal(focusStyle.outline, 'none', 'Focus ring is still visible');
  assert.equal(focusStyle.tapHighlight, 'rgba(0, 0, 0, 0)', 'Touch highlight is still visible');

  await page.evaluate(() => {
    const save = (key, data) => localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, data }));
    save('bpd_v1_active_workspace', {
      targetUrl: 'https://www.youtube.com/', layout: 'grid', scaleMode: 'fit', zoom: 0.55,
      viewports: [
        { name: 'Phone test', width: 390, height: 844 },
        { name: 'Tablet test', width: 768, height: 1024 },
        { name: 'Desktop test', width: 1440, height: 900 }
      ]
    });
    save('bpd_v1_recent_urls', Array.from({ length: 18 }, (_, index) =>
      `https://site-${index}.example.test/a-long-path-for-testing-visible-url-history?example=${index}`));
  });
  await page.reload();
  await page.locator('.preview-card').first().waitFor();
  await wait();

  assert.equal(await sidebar.getByRole('button', { name: 'Collapse sidebar', exact: true }).count(), 1);
  for (const theme of ['Dark', 'Light', 'System']) {
    await sidebar.getByRole('radio', { name: `${theme} theme`, exact: true }).click();
    await wait();
    await indicatorMatches('.theme-switch-track');
    assert(await sidebar.locator('.theme-switch-btn[aria-checked="true"]').evaluate((button) => {
      const icon = button.querySelector('svg').getBoundingClientRect();
      return document.elementFromPoint(icon.x + icon.width / 2, icon.y + icon.height / 2)?.closest('button') === button;
    }), `${theme} theme icon is covered`);
  }
  await navigate('Device library');
  await indicatorMatches('.sidebar-nav');
  await page.locator('.pill-group').getByRole('button', { name: /^Phones/ }).click();
  await wait();
  await indicatorMatches('.pill-group');
  assert.equal(await page.locator('.pill-group .slide-indicator').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(255, 246, 194)');
  await page.locator('.device-library-grid input.check').first().check();
  for (const theme of ['Dark', 'Light']) {
    await sidebar.getByRole('radio', { name: `${theme} theme`, exact: true }).click();
    await wait();
    const colors = await page.locator('.device-library-grid input.check:checked').first().evaluate((el) => ({
      fill: getComputedStyle(el).backgroundColor,
      tick: getComputedStyle(el, '::before').borderLeftColor
    }));
    assert.equal(colors.fill, 'rgb(255, 213, 0)');
    assert.equal(colors.tick, 'rgb(22, 18, 0)');
  }
  await screenshot('device-library');
  await navigate('Workspace');
  const desktopSidebar = await sidebar.boundingBox();
  await sidebar.locator('.sidebar-target-btn').click();
  const desktopHistory = page.getByRole('menu', { name: 'Tested site history' });
  await desktopHistory.waitFor();
  const desktopHistoryBounds = await desktopHistory.boundingBox();
  assert(desktopHistoryBounds.x + desktopHistoryBounds.width <= desktopSidebar.x + desktopSidebar.width + 1, 'Desktop history exceeds the sidebar width');
  await page.keyboard.press('Escape');
  await sidebar.getByRole('button', { name: 'Collapse sidebar', exact: true }).click();
  await wait();
  await withinViewport(sidebar.locator('.theme-switch-track'), 'Collapsed theme controls');
  assert.equal(await sidebar.locator('.sidebar-toggle').count(), 1);
  await sidebar.getByRole('button', { name: 'Expand sidebar', exact: true }).click();
  await wait();

  // The menu must sit outside the card's overflow clip, with every action reachable.
  await page.locator('.preview-card').first().getByRole('button', { name: /^More actions/ }).click();
  await page.getByRole('menu', { name: /^Actions for/ }).waitFor();
  await withinViewport(page.getByRole('menu', { name: /^Actions for/ }), 'Card actions');
  await page.getByRole('menuitem', { name: 'Preview not loading?' }).click();
  await withinViewport(page.getByRole('dialog', { name: 'Why a preview may not load' }), 'Help popover');
  await page.getByRole('button', { name: 'Close help', exact: true }).click();
  await screenshot('workspace');
  console.log('PASS desktop controls, theme icons, sliding selections and unclipped card menus');

  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await wait();
    await navigate('Settings');
    await indicatorMatches('.sidebar-nav');
    await withinViewport(sidebar.locator('.sidebar-footer'), 'Desktop sidebar footer');
    assert.equal(await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth)), 0);
  }

  for (const viewport of [
    { width: 1023, height: 768 }, { width: 900, height: 600 },
    { width: 768, height: 700 }, { width: 390, height: 844 },
    { width: 320, height: 568 }, { width: 667, height: 375 }
  ]) {
    await page.setViewportSize(viewport);
    await wait();
    for (const label of ['Workspace', 'Device library', 'Saved workspaces', 'Settings']) {
      await navigate(label);
      assert.equal(await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth)), 0);
      assert.equal(await page.locator('.sidebar-toggle').count(), 0, 'Only the top hamburger should control the narrow sidebar');
      await withinViewport(page.getByRole('button', { name: 'Open navigation menu', exact: true }), 'Hamburger');
      const pageBeforeDrawer = await page.locator('.app-main').boundingBox();
      await page.getByRole('button', { name: 'Open navigation menu', exact: true }).click();
      await wait();
      const pageAfterDrawer = await page.locator('.app-main').boundingBox();
      assert(Math.abs(pageBeforeDrawer.x - pageAfterDrawer.x) < 1 && Math.abs(pageBeforeDrawer.width - pageAfterDrawer.width) < 1, 'Opening the drawer moved page content');
      assert.equal(await sidebar.locator('.nav-item').count(), 4);
      for (const item of await sidebar.locator('.nav-item').all()) {
        assert.equal(Math.round((await item.boundingBox()).height), 38, 'Navigation height changed by route');
      }
      await withinViewport(sidebar.locator('.sidebar-footer'), 'Drawer footer');
      await indicatorMatches('.sidebar-nav');
      const drawerBounds = await sidebar.boundingBox();
      await sidebar.locator('.sidebar-target-btn').click();
      const targetHistory = page.getByRole('menu', { name: 'Tested site history' });
      await targetHistory.waitFor();
      const historyBounds = await targetHistory.boundingBox();
      assert(historyBounds.x >= drawerBounds.x - 1 && historyBounds.x + historyBounds.width <= drawerBounds.x + drawerBounds.width + 1, 'History exceeds the sidebar width');
      await sidebar.locator('.sidebar-target-btn').click();
      const drawerOverflow = await sidebar.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
      assert.equal(drawerOverflow, false, `Sidebar overflow at ${viewport.width}px on ${label}`);
      await sidebar.getByRole('button', { name: 'Close navigation menu', exact: true }).click();
      await wait();
    }

    for (const name of ['Appearance', 'Preview', 'Privacy', 'Reset']) {
      const tab = page.getByRole('tab', { name, exact: true });
      await withinViewport(tab, `${name} settings tab`);
      await tab.click();
      await wait();
      await indicatorMatches('.settings-rail');
    }
    await page.getByRole('tab', { name: 'Appearance', exact: true }).click();
    await wait();
    await page.getByText('Install as an app', { exact: true }).waitFor();
    if (viewport.width === 390) await screenshot('mobile-settings');

    await page.getByRole('button', { name: 'History', exact: true }).click();
    const history = page.getByRole('menu', { name: 'Recently tested sites' });
    await history.waitFor();
    await withinViewport(history, 'History dropdown');
    await history.locator('button').last().scrollIntoViewIfNeeded();
    await withinViewport(history.locator('button').last(), 'Last history entry');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Open navigation menu', exact: true }).click();
    await wait();
    await sidebar.locator('.sidebar-workspace-tools summary').click();
    const tools = sidebar.locator('.stacked-workspace-tools');
    await tools.getByRole('button', { name: 'Compact', exact: true }).click();
    await wait();
    await tools.getByRole('button', { name: 'Grid', exact: true }).click();
    assert.equal(await tools.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false);
    if (viewport.width === 390) await screenshot('mobile-sidebar');
    await sidebar.getByRole('button', { name: 'Close navigation menu', exact: true }).click();
    console.log(`PASS all routes, sidebar, settings and history at ${viewport.width}x${viewport.height}`);
  }

  // Every modal body and action area must remain usable on a short screen.
  await page.setViewportSize({ width: 390, height: 420 });
  await navigate('Device library');
  await page.getByRole('button', { name: 'New custom viewport', exact: true }).click();
  await page.getByRole('dialog', { name: 'Create Custom Viewport' }).waitFor();
  await withinViewport(page.locator('.modal-panel'), 'Custom viewport dialog');
  await page.locator('#cvp-notes').scrollIntoViewIfNeeded();
  await withinViewport(page.locator('#cvp-notes'), 'Custom notes field');
  await withinViewport(page.getByRole('button', { name: 'Save & Add to Workspace' }), 'Custom submit');
  await page.mouse.click(1, 1);
  assert.equal(await page.locator('.modal-panel').count(), 1, 'Backdrop closed the dialog');
  await screenshot('short-custom-dialog');
  await closeModal();

  await page.getByRole('button', { name: 'Generators', exact: true }).click();
  await page.locator('.modal-panel').waitFor();
  await withinViewport(page.locator('.modal-panel'), 'Generators dialog');
  await page.getByRole('tab', { name: /Common CSS Widths/ }).click();
  const checked = page.locator('.modal-panel input[type="checkbox"]:checked').first();
  assert.equal(await checked.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(255, 213, 0)');
  await page.locator('.modal-footer button').last().scrollIntoViewIfNeeded();
  await withinViewport(page.locator('.modal-footer button').last(), 'Generator actions');
  await closeModal();

  await page.getByRole('button', { name: 'Add viewport', exact: true }).click();
  await page.locator('.modal-panel').waitFor();
  await withinViewport(page.locator('.modal-panel'), 'Device picker');
  await page.locator('.modal-panel .device-library-grid input').last().scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Close device picker', exact: true }).click();

  for (const action of ['Save', 'Share']) {
    await page.getByRole('button', { name: 'Open navigation menu', exact: true }).click();
    await wait();
    await sidebar.getByRole('button', { name: action, exact: true }).click();
    await page.locator('.modal-panel').waitFor();
    await withinViewport(page.locator('.modal-panel'), `${action} modal`);
    await withinViewport(page.locator('.modal-footer'), `${action} footer`);
    await closeModal();
  }

  await page.keyboard.press('Control+k');
  await page.getByRole('dialog', { name: 'Search and commands', exact: true }).waitFor();
  await withinViewport(page.locator('.modal-panel'), 'Command dialog');
  await page.locator('.command-results button').last().scrollIntoViewIfNeeded();
  await closeModal();

  await navigate('Workspace');
  await page.getByRole('button', { name: 'Clear cards', exact: true }).click();
  await withinViewport(page.getByRole('alertdialog'), 'Confirmation dialog');
  await withinViewport(page.getByRole('button', { name: 'Remove All', exact: true }), 'Confirmation action');
  await closeModal();

  await page.setViewportSize({ width: 667, height: 300 });
  await page.locator('.preview-card').first().getByRole('button', { name: /^More actions/ }).click();
  const shortMenu = page.getByRole('menu', { name: /^Actions for/ });
  await withinViewport(shortMenu, 'Short-height card menu');
  await shortMenu.getByRole('menuitem', { name: 'Remove card', exact: true }).scrollIntoViewIfNeeded();
  await withinViewport(shortMenu.getByRole('menuitem', { name: 'Remove card', exact: true }), 'Last card action');
  await page.keyboard.press('Escape');

  const touch = await browser.newContext({ viewport: { width: 390, height: 600 }, isMobile: true, hasTouch: true });
  const touchPage = await touch.newPage();
  touchPage.on('pageerror', (error) => errors.push(error.message));
  await touchPage.goto(url);
  await touchPage.getByRole('button', { name: 'Open navigation menu', exact: true }).tap();
  await touchPage.getByRole('radio', { name: 'Dark theme', exact: true }).tap();
  assert.equal(await touchPage.locator('html').getAttribute('data-theme'), 'dark');
  await touchPage.getByRole('button', { name: 'Close navigation menu', exact: true }).tap();
  await touchPage.getByRole('button', { name: 'History', exact: true }).tap();
  await touchPage.getByRole('menu', { name: 'Recently tested sites' }).waitFor();
  await touch.close();

  assert.deepEqual(errors, [], 'Unexpected browser errors');
  console.log('PASS short-height dialogs, solid yellow checkboxes, backdrop behavior and zero runtime errors');
} finally {
  await context.close();
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}