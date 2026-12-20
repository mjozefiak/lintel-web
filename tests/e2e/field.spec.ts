import { expect, test, type Page } from '@playwright/test';

async function countFrames(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __raf: number };
    w.__raf = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => {
      w.__raf++;
      return raf(cb);
    };
  });
}
const frames = (page: Page) => page.evaluate(() => (window as unknown as { __raf: number }).__raf);
const inked = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('canvas.field');
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return 0;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let n = 0;
    for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 0) > 0) n++;
    return n;
  });

test.describe('hero field', () => {
  test('reduced motion draws one static frame and never starts a loop', async ({ browser }) => {
    const context = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    await countFrames(page);
    await page.goto('/en/');
    await page.waitForTimeout(2500);
    expect(await inked(page)).toBeGreaterThan(1000);
    const before = await frames(page);
    await page.mouse.move(400, 300);
    await page.mouse.move(600, 320);
    await page.waitForTimeout(800);
    expect(await frames(page)).toBe(before); // pointer moves start nothing
    await context.close();
  });

  test('animates, settles, and wakes up on the pointer', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await countFrames(page);
    await page.goto('/en/');
    await page.waitForTimeout(3000);
    expect(await inked(page)).toBeGreaterThan(1000);
    const settled = await frames(page);
    await page.waitForTimeout(800);
    expect(await frames(page)).toBe(settled); // idle: no frame is scheduled
    await page.mouse.move(500, 250);
    await page.mouse.move(700, 300, { steps: 8 });
    await page.waitForTimeout(300);
    expect(await frames(page)).toBeGreaterThan(settled);
    await context.close();
  });

  test('a stored pause draws one static frame and never starts a loop', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem('lintel-motion', 'paused'));
    await countFrames(page);
    await page.goto('/en/');
    await page.waitForTimeout(2500);
    expect(await inked(page)).toBeGreaterThan(1000);
    const before = await frames(page);
    await page.mouse.move(400, 300);
    await page.mouse.move(600, 320);
    await page.mouse.click(620, 330);
    await page.waitForTimeout(800);
    expect(await frames(page)).toBe(before);
    await context.close();
  });

  test('stops and starts again with the system setting while the page is open', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await countFrames(page);
    await page.goto('/en/');
    await page.waitForTimeout(3000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
    const stopped = await frames(page);
    await page.mouse.move(400, 300);
    await page.mouse.move(600, 320, { steps: 8 });
    await page.waitForTimeout(500);
    expect(await frames(page)).toBe(stopped);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
    await page.mouse.move(500, 250, { steps: 8 });
    await page.waitForTimeout(300);
    expect(await frames(page)).toBeGreaterThan(stopped);
    await context.close();
  });

  test('stays inside the frame budget on a 4x throttled CPU', async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'CPU throttling goes through the Chromium protocol');
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await page.goto('/en/');
    await page.waitForTimeout(2500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => {
      const w = window as unknown as { __blocking: number };
      w.__blocking = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.__blocking += Math.max(0, e.duration - 50);
      }).observe({ entryTypes: ['longtask'] });
    });
    for (let i = 0; i < 40; i++) {
      await page.mouse.move(300 + i * 18, 200 + Math.sin(i / 3) * 80);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(500);
    const blocking = await page.evaluate(
      () => (window as unknown as { __blocking: number }).__blocking,
    );
    expect(blocking).toBeLessThan(150);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await context.close();
  });
});
