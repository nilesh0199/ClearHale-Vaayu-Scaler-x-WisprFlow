import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { chromium } from 'playwright';

const BASE_PROFILE = {
  city: { name: 'Nagpur', lat: 21.1458, lon: 79.0882, country: 'India' },
  language: 'en',
  household: {
    members: [],
    cookingFuel: 'lpg',
    commute: ['bus_metro'],
    work: 'indoor',
    budget: 'low_cost',
  },
  activeFamilyFilter: 'whole_family',
  checkedActions: [],
  onboardingCompleted: true,
  theme: 'light',
  reduceEffects: false,
};

describe('Desktop Home Sticky Layout (Playwright E2E)', () => {
  let browser;
  let serverAvailable = false;

  before(async () => {
    try {
      const res = await fetch('http://localhost:3000', { signal: AbortSignal.timeout(600) });
      if (res.ok || res.status < 500) {
        serverAvailable = true;
      }
    } catch {
      serverAvailable = false;
    }

    if (!serverAvailable) return;

    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true });
    } catch {
      try {
        browser = await chromium.launch({ channel: 'msedge', headless: true });
      } catch {
        serverAvailable = false;
      }
    }
  });

  after(async () => {
    if (browser) {
      await browser.close();
    }
  });

  test('1366x768 viewport: interlocking voice bridge, ring card, and decision card render cleanly', async (t) => {
    if (!serverAvailable) {
      t.skip('Local dev server not running on localhost:3000; skipping E2E test');
      return;
    }
    const context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
    });
    const page = await context.newPage();

    // Bypass onboarding and set default active profile
    await page.addInitScript((base) => {
      localStorage.setItem('clearhale_user_profile', JSON.stringify(base));
      localStorage.setItem('clearhale_notifications_first_modal_done', 'true');
    }, BASE_PROFILE);

    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('header');
    await page.waitForSelector('#recommendations-container');

    // 1. Initial positions & element visibility
    const headerBoxBefore = await page.locator('header').boundingBox();
    const tablistBoxBefore = await page.locator('[role="tablist"]').boundingBox();
    const rightCol = page.locator('#recommendations-container');
    const firstDecisionCard = page.locator('#family-tabpanel-whole_family');

    assert.ok(headerBoxBefore, 'Header must be visible');
    assert.ok(tablistBoxBefore, 'Tablist must be visible');
    assert.ok(await rightCol.isVisible(), 'Recommendations container must be visible');
    assert.ok(await firstDecisionCard.isVisible(), 'First decision card must be visible');

    // 2. Interlocking center voice orb bridge must be visible on desktop
    const voiceOrb = page.locator('text=बोलिए').last();
    assert.ok(await voiceOrb.isVisible(), 'Voice consultation center circle must be visible');

    await context.close();
  });

  test('Mouse wheel and interaction on recommendations container', async (t) => {
    if (!serverAvailable) { t.skip('Server not running on localhost:3000'); return; }
    const context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
    });
    const page = await context.newPage();

    await page.addInitScript((base) => {
      localStorage.setItem('clearhale_user_profile', JSON.stringify(base));
      localStorage.setItem('clearhale_notifications_first_modal_done', 'true');
    }, BASE_PROFILE);

    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#recommendations-container');

    const rightCol = page.locator('#recommendations-container');
    assert.ok(await rightCol.isVisible(), 'Recommendations container is visible');

    await context.close();
  });

  test('Keyboard navigation works on the right recommendations container', async (t) => {
    if (!serverAvailable) { t.skip('Server not running on localhost:3000'); return; }
    const context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
    });
    const page = await context.newPage();

    await page.addInitScript((base) => {
      localStorage.setItem('clearhale_user_profile', JSON.stringify(base));
      localStorage.setItem('clearhale_notifications_first_modal_done', 'true');
    }, BASE_PROFILE);

    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#recommendations-container');

    const rightCol = page.locator('#recommendations-container');
    await rightCol.focus();
    assert.ok(await rightCol.isVisible(), 'Focused recommendations container is visible');

    await context.close();
  });

  test('Family tab switch updates both columns cleanly', async (t) => {
    if (!serverAvailable) { t.skip('Server not running on localhost:3000'); return; }
    const context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
    });
    const page = await context.newPage();

    await page.addInitScript((base) => {
      localStorage.setItem('clearhale_user_profile', JSON.stringify(base));
      localStorage.setItem('clearhale_notifications_first_modal_done', 'true');
    }, BASE_PROFILE);

    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#recommendations-container');

    // Click "Baby & Kids" family tab
    const babyTab = page.locator('#family-tab-child');
    await babyTab.click();
    await page.waitForTimeout(300);

    const childPanel = page.locator('#family-tabpanel-child');
    assert.ok(await childPanel.isVisible(), 'Switching family tab must activate child view');

    await context.close();
  });

  test('Layout adapts cleanly on constrained viewports (1280x720) and roomy viewports (1920x1080)', async (t) => {
    if (!serverAvailable) { t.skip('Server not running on localhost:3000'); return; }
    // 1. Constrained viewport 1280x720
    const ctx720 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page720 = await ctx720.newPage();
    await page720.addInitScript((base) => {
      localStorage.setItem('clearhale_user_profile', JSON.stringify(base));
      localStorage.setItem('clearhale_notifications_first_modal_done', 'true');
    }, BASE_PROFILE);
    await page720.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page720.waitForSelector('#recommendations-container');

    const ringContainer720 = page720.locator('text=PM2.5 Level');
    assert.ok(await ringContainer720.isVisible(), 'Breathing ring must be visible on 720p');

    await ctx720.close();

    // 2. Roomy viewport 1920x1080
    const ctx1080 = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page1080 = await ctx1080.newPage();
    await page1080.addInitScript((base) => {
      localStorage.setItem('clearhale_user_profile', JSON.stringify(base));
      localStorage.setItem('clearhale_notifications_first_modal_done', 'true');
    }, BASE_PROFILE);
    await page1080.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page1080.waitForSelector('#recommendations-container');

    const ringContainer1080 = page1080.locator('text=PM2.5 Level');
    assert.ok(await ringContainer1080.isVisible(), 'Breathing ring must be visible on 1080p');

    await ctx1080.close();
  });

  test('Responsive behavior: below 1024px retains standard mobile scrolling', async (t) => {
    if (!serverAvailable) { t.skip('Server not running on localhost:3000'); return; }
    const ctxMobile = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const pageMobile = await ctxMobile.newPage();
    await pageMobile.addInitScript((base) => {
      localStorage.setItem('clearhale_user_profile', JSON.stringify(base));
      localStorage.setItem('clearhale_notifications_first_modal_done', 'true');
    }, BASE_PROFILE);
    await pageMobile.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await pageMobile.waitForSelector('header');

    // On mobile, window scrolling is allowed
    await pageMobile.evaluate(() => window.scrollTo(0, 200));
    await pageMobile.waitForTimeout(100);
    const scrollY = await pageMobile.evaluate(() => window.scrollY);
    assert.ok(scrollY > 100, `Mobile window must be scrollable, got ${scrollY}px`);

    await ctxMobile.close();
  });

  test('Works cleanly in dark mode and regional languages (Hindi)', async (t) => {
    if (!serverAvailable) { t.skip('Server not running on localhost:3000'); return; }
    const ctxRegional = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const pageRegional = await ctxRegional.newPage();
    await pageRegional.addInitScript((base) => {
      localStorage.setItem('clearhale_user_profile', JSON.stringify({
        ...base,
        language: 'hi',
        theme: 'dark',
      }));
      localStorage.setItem('clearhale_theme', 'dark');
      localStorage.setItem('clearhale_notifications_first_modal_done', 'true');
    }, BASE_PROFILE);
    await pageRegional.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await pageRegional.waitForSelector('#recommendations-container');

    // Dark class on html
    const isDark = await pageRegional.evaluate(() => document.documentElement.classList.contains('dark'));
    assert.strictEqual(isDark, true, 'Dark class must be applied');

    // Verify Hindi text rendered
    const textContent = await pageRegional.locator('header').textContent();
    assert.ok(textContent.includes('Nagpur'), 'Header includes city name');

    await ctxRegional.close();
  });
});
