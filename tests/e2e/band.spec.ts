import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The sound band (spec step 1.7) on the test pages.
const captions = { en: 'Listens on your Mac', pl: 'Słucha na Twoim Macu' };
const locales = ['en', 'pl'] as const;
const band = (page: Page) => page.locator('.sb');

const toBand = (page: Page) =>
  band(page).evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
const away = (page: Page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

/** How many attributes of the band were written in `ms`, and how often its centre line was. */
const writes = (page: Page, ms = 600) =>
  band(page).evaluate(
    (node, wait) =>
      new Promise<{ all: number; frames: number }>((resolve) => {
        const records: MutationRecord[] = [];
        const observer = new MutationObserver((list) => records.push(...list));
        observer.observe(node, { subtree: true, attributes: true });
        setTimeout(() => {
          observer.disconnect();
          const frames = records.filter((r) => (r.target as Element).matches('.ln'));
          resolve({ all: records.length, frames: frames.length });
        }, wait);
      }),
    ms,
  );
const expectMoving = (page: Page) =>
  expect.poll(async () => (await writes(page, 300)).all).toBeGreaterThan(0);
const expectStill = (page: Page) => expect.poll(async () => (await writes(page, 300)).all).toBe(0);

/** The heights and the centre line as they are drawn now. */
const frame = (page: Page) =>
  band(page).evaluate((node) => ({
    heights: [...node.querySelectorAll('rect')].map((r) => Math.round(r.getBBox().height)),
    line: node.querySelector('.ln')?.getAttribute('d'),
  }));
const tallest = async (page: Page) => Math.max(...(await frame(page)).heights);

const layoutShift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) =>
          resolve(
            list
              .getEntries()
              .reduce((sum, e) => sum + (e as unknown as { value: number }).value, 0),
          ),
        ).observe({ type: 'layout-shift', buffered: true });
        // No entry at all means that nothing has shifted.
        setTimeout(() => resolve(0), 500);
      }),
  );

/**
 * Presses the footer motion control without scrolling to it, so what is on screen stays there: Pause, or
 * Motion on when motion is paused. The icon button that these tests used to press is gone since step 1.4.
 * The group is named in the language of the page.
 */
const pressMotion = (page: Page, locale: 'en' | 'pl' = 'en') =>
  page.evaluate(
    (group) => {
      const paused = document.documentElement.dataset.motion === 'paused';
      const buttons = document.querySelectorAll<HTMLButtonElement>(
        `footer [role="group"][aria-label="${group}"] button`,
      );
      buttons[paused ? 0 : 1]?.click();
    },
    locale === 'en' ? 'Motion' : 'Animacje',
  );

for (const locale of locales) {
  test(`/${locale}/fixtures/: without JavaScript the band is one still frame`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`/${locale}/fixtures/`);
    await toBand(page);
    await expect(band(page).locator('.sb-cap')).toHaveText(captions[locale]);
    await expect(band(page)).toHaveAttribute('aria-hidden', 'true');
    await expect(band(page)).toHaveCSS('height', '168px');
    await expect(band(page).locator('rect')).toHaveCount(128);
    expect(await tallest(page)).toBeGreaterThan(40);
    await expect(band(page).locator('[style]')).toHaveCount(0);
    const before = await band(page).screenshot();
    await page.waitForTimeout(500);
    expect((await band(page).screenshot()).equals(before)).toBe(true);
    await context.close();
  });

  for (const theme of ['dark', 'light'] as const)
    test(`/${locale}/fixtures/ at 320 px, ${theme}: sings in a fixed box and shifts nothing`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(`/${locale}/fixtures/?theme=${theme}`);
      const slot = page.locator('.sb-slot');
      await expect(slot).toHaveCSS('height', '168px');
      await toBand(page);
      await expectMoving(page);
      await expect(slot).toHaveCSS('height', '168px');
      const boxes = await band(page).evaluate((node) => {
        const caption = node.querySelector('.sb-cap')!.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          captionInside: caption.left >= 0 && caption.right <= window.innerWidth,
        };
      });
      expect(boxes).toEqual({ overflow: 0, captionInside: true });
      // The bars take the accent of the theme.
      const [fill, accent] = await band(page).evaluate((node) => {
        const value = getComputedStyle(document.documentElement).getPropertyValue('--accent-fill');
        const context = document.createElement('canvas').getContext('2d')!;
        context.fillStyle = value.trim();
        const expected = context.fillStyle;
        context.fillStyle = getComputedStyle(node.querySelector('rect')!).fill;
        return [context.fillStyle, expected];
      });
      expect(fill).toBe(accent);
      const { violations } = await new AxeBuilder({ page }).include('.sb-slot').analyze();
      expect(violations).toEqual([]);
      expect(await layoutShift(page)).toBe(0);
    });
}

test('nothing is drawn before the page has loaded', async ({ page }) => {
  // An image that takes a while holds `load` back, long after the page has hydrated.
  await page.route('**/slow.png', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fulfill({ status: 204 });
  });
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { bandWrites: seen });
    new MutationObserver((records) => {
      for (const { target } of records)
        if (target instanceof Element && target.closest('.sb')) seen.push(document.readyState);
    }).observe(document, { subtree: true, attributes: true });
    // On screen before the page has loaded, so a band that did not wait would be seen writing.
    addEventListener('DOMContentLoaded', () => {
      const image = new Image();
      image.src = '/slow.png';
      document.body.append(image);
      document.querySelector('.sb')?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  });
  await page.goto('/en/fixtures/');
  await toBand(page);
  await expectMoving(page);
  const states = await page.evaluate(
    () => (window as unknown as { bandWrites: string[] }).bandWrites,
  );
  expect(new Set(states)).toEqual(new Set(['complete']));
  expect(await layoutShift(page)).toBe(0);
});

test('a calm row of dots until it is seen, and its code arrives only then', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(request.url());
  });
  await page.goto('/en/fixtures/');
  await expect(page.locator('html')).toHaveAttribute('data-sb', 'calm');
  await expect(band(page).locator('rect').first()).toHaveCSS('height', '4px');
  await expect(band(page).locator('.sb-path')).toHaveCSS('opacity', '0');
  // Longer than load and idle need.
  await page.waitForTimeout(2000);
  expect((await writes(page)).all).toBe(0);
  const loaded = scripts.length;

  await toBand(page);
  await expect.poll(() => tallest(page)).toBeGreaterThan(20);
  await expect(page.locator('html')).not.toHaveAttribute('data-sb');
  await expect(band(page).locator('.sb-path')).toHaveCSS('opacity', '1');
  expect(scripts.length).toBeGreaterThan(loaded);
});

test('draws at most 30 times a second, and stops off screen', async ({ page }) => {
  await page.goto('/en/fixtures/');
  await toBand(page);
  await expectMoving(page);
  const { frames } = await writes(page, 1000);
  expect(frames).toBeGreaterThan(5);
  expect(frames).toBeLessThanOrEqual(32);

  await away(page);
  await expectStill(page);
  expect((await writes(page, 1000)).all).toBe(0);
  await toBand(page);
  await expectMoving(page);
});

test('stops in a hidden tab', async ({ page }) => {
  await page.goto('/en/fixtures/');
  await toBand(page);
  await expectMoving(page);
  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await setHidden(true);
  await expectStill(page);
  await setHidden(false);
  await expectMoving(page);
});

test('stops when paused, and stays still on the next page', async ({ page }) => {
  await page.goto('/en/fixtures/');
  // Where the box of the band is on the page, and how tall. The footer control under it is not measured:
  // its pressed button is semibold, so with some fonts it changes width.
  const slot = () =>
    page
      .locator('.sb-slot')
      .evaluate((node) => [(node as HTMLElement).offsetTop, (node as HTMLElement).offsetHeight]);
  const box = await slot();
  await toBand(page);
  await expectMoving(page);
  await pressMotion(page);
  await expectStill(page);
  const frozen = await frame(page);
  await page.waitForTimeout(300);
  expect(await frame(page)).toEqual(frozen);
  await pressMotion(page);
  await expectMoving(page);

  await pressMotion(page);
  await page.reload();
  await expect(page.locator('html')).not.toHaveAttribute('data-sb');
  await toBand(page);
  expect(await tallest(page)).toBeGreaterThan(40);
  await page.waitForTimeout(2000);
  expect((await writes(page)).all).toBe(0);
  await pressMotion(page);
  await expectMoving(page);
  expect(await slot()).toEqual(box);
});

// Under both settings a page stands in its final state.
const settings = {
  'reduced motion': [{ reducedMotion: 'reduce' }, { reducedMotion: 'no-preference' }],
  'forced colours': [{ forcedColors: 'active' }, { forcedColors: 'none' }],
} as const;

for (const [setting, [on, off]] of Object.entries(settings))
  test(`${setting}: the still frame, and nothing is scheduled`, async ({ page }) => {
    await page.emulateMedia(on);
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window);
      Object.assign(window, { frameRequests: 0 });
      window.requestAnimationFrame = (run) => {
        (window as unknown as { frameRequests: number }).frameRequests++;
        return request(run);
      };
    });
    await page.goto('/en/fixtures/');
    await toBand(page);
    await page.waitForTimeout(2000);
    await expect(band(page).locator('.sb-path')).toHaveCSS('opacity', '1');
    const still = await frame(page);
    expect(Math.max(...still.heights)).toBeGreaterThan(40);
    const requests = () =>
      page.evaluate(() => (window as unknown as { frameRequests: number }).frameRequests);
    const before = await requests();
    expect((await writes(page)).all).toBe(0);
    expect(await requests()).toBe(before);

    // The setting changes while the page is open: it sings, then goes back to the same still frame.
    await page.emulateMedia(off);
    await expectMoving(page);
    await page.emulateMedia(on);
    await expectStill(page);
    expect(await frame(page)).toEqual(still);
  });

// The spec's performance check: a phone profile with the processor slowed four times.
test('task time on a slowed phone: nothing while stopped, short tasks while singing', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'measured once, on the phone profile');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const taskSeconds = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics');
    return metrics.find((m) => m.name === 'TaskDuration')!.value;
  };
  /** Milliseconds of main-thread tasks per second, and every task over 50 ms. */
  const measure = async (ms = 3000) => {
    await page.evaluate(() => {
      const long: number[] = [];
      const observer = new PerformanceObserver((list) =>
        long.push(...list.getEntries().map((e) => e.duration)),
      );
      observer.observe({ type: 'longtask' });
      Object.assign(window, { longTasks: { long, observer } });
    });
    const [start, from] = [await taskSeconds(), Date.now()];
    await page.waitForTimeout(ms);
    const perSecond = ((await taskSeconds()) - start) / ((Date.now() - from) / 1000);
    const long = await page.evaluate(() => {
      const { long, observer } = (
        window as unknown as { longTasks: { long: number[]; observer: PerformanceObserver } }
      ).longTasks;
      observer.disconnect();
      return long.map(Math.round);
    });
    return { msPerSecond: Math.round(perSecond * 1000), long };
  };

  await page.goto('/en/fixtures/');
  await page.waitForTimeout(3000);
  const notSeen = await measure();
  await toBand(page);
  await expectMoving(page);
  await page.waitForTimeout(2000);
  const singing = await measure();
  const { frames } = await writes(page, 1000);
  await pressMotion(page);
  await page.waitForTimeout(500);
  const paused = await measure();
  await pressMotion(page);
  await away(page);
  await page.waitForTimeout(1000);
  const offScreen = await measure();

  const result = JSON.stringify({ notSeen, singing, framesPerSecond: frames, paused, offScreen });
  console.log(`band task time at 4x CPU: ${result}`);
  info.annotations.push({ type: 'task-time', description: result });
  for (const stopped of [notSeen, paused, offScreen])
    expect(stopped.msPerSecond).toBeLessThan(singing.msPerSecond / 4);
  // One slow task can come from a busy test machine; a heavy frame would make nearly all of them slow.
  expect(singing.long.length).toBeLessThanOrEqual(3);
});

// WebKit ends a smooth scroll that is on its way when the element it uses as the anchor of the scroll
// position changes its drawing, and the band is that element while it is the first thing on screen
// (`overflow-anchor: none` on `.sb-slot`, `styles/band.css`). The back-to-top button and the links to a
// section start smooth scrolls like these; `journey.spec.ts` (step 1.8) goes up from the corner over a band that
// has not started.
const SMOOTH = 300;

/** Scrolls `SMOOTH` px smoothly (down, or up) and reports where the page stopped. */
async function smoothScroll(page: Page, direction: 1 | -1) {
  const start = await page.evaluate(() => Math.round(window.scrollY));
  await page.evaluate(
    ({ sign, distance }) =>
      window.scrollTo({ top: window.scrollY + sign * distance, behavior: 'smooth' }),
    { sign: direction, distance: SMOOTH },
  );
  let last = -1;
  let still = 0;
  for (let step = 0; step < 80; step++) {
    await page.waitForTimeout(50);
    const y = await page.evaluate(() => Math.round(window.scrollY));
    if (Math.abs(y - start - direction * SMOOTH) <= 1) return 'arrived';
    still = y === last ? still + 1 : 0;
    last = y;
    if (still >= 6) return `stopped ${y - start} px from the start`;
  }
  return 'too slow';
}

test('the band that changes its drawing does not stop a smooth scroll over it', async ({
  page,
  browserName,
}) => {
  test.setTimeout(120_000);
  const rounds = browserName === 'webkit' ? 30 : 2;
  for (const direction of [1, -1] as const)
    for (let round = 0; round < rounds; round++) {
      await page.goto('/en/fixtures/');
      await expect(band(page)).toBeVisible();
      // The band is the first thing on screen, 20 px of it under the top edge.
      await page.evaluate(() => {
        const top = document.querySelector('.sb')!.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top - 20, behavior: 'instant' });
      });
      await page.waitForTimeout(100);
      // Down needs the room: on a wide screen the band is near the end of this page.
      const room = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight - window.scrollY,
      );
      if (direction === 1 && room < SMOOTH + 1) continue;
      // Its ribbon is drawn and wiped on every frame while the scroll runs, which the engine does when the
      // band starts, stops or sings.
      await page.evaluate(() => {
        const ribbon = document.querySelector('.sb .rib')!;
        const drawn = ribbon.getAttribute('d')!;
        let frame = 0;
        const flip = () => {
          if (frame >= 120) return;
          ribbon.setAttribute('d', frame++ % 2 ? drawn : '');
          requestAnimationFrame(flip);
        };
        flip();
      });
      expect(await smoothScroll(page, direction), `round ${round}, direction ${direction}`).toBe(
        'arrived',
      );
    }
});
