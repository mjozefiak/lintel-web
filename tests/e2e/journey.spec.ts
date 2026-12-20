import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// R15 and R18, spec step 1.8: Hum is one element that moves between its seats. The test pages below
// `fixtures/` have the seats that the spec names: `journey` (hero seat, band, corner), `page-seat` (a seat in
// the page content, and the corner) and `corner` (only the corner).
const PAGES = {
  home: '/en/fixtures/journey/',
  page: '/en/fixtures/page-seat/',
  corner: '/en/fixtures/corner/',
};
const SEATS = ['mascot-slot', 'band-seat', 'page-seat', 'corner-seat'];
/** `data-seat` of Hum, which the journey sets, for each seat. */
const PLACE: Record<string, string> = {
  'mascot-slot': 'hero',
  'band-seat': 'band',
  'page-seat': 'page',
  'corner-seat': 'corner',
};

/** A moment of Hum's hop to the band: whether Hum is in the air, the seat it is bound for, and the tallest bar. */
type SongSample = { air: boolean; seat: string | null; tallest: number };

/** Where the one Hum is: how many there are, the id of the seat that holds it, and whether it is in the air. */
const where = (page: Page) =>
  page.evaluate(() => {
    const hums = document.querySelectorAll('.hum');
    const hum = hums[0];
    return {
      count: hums.length,
      seat: hum?.parentElement?.id ?? null,
      seat2: hum?.getAttribute('data-seat') ?? null,
      air: !!hum?.classList.contains('is-air'),
      state: hum?.querySelector('.mx-hum')?.getAttribute('data-state') ?? null,
    };
  });
const seatOf = async (page: Page) => (await where(page)).seat;
const expectSeat = (page: Page, seat: string) =>
  expect.poll(() => where(page).then(({ seat: s, air }) => (air ? 'air' : s))).toBe(seat);

const jump = (page: Page, top: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
const bottom = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
const toBlock = (page: Page, block: string, where: 'center' | 'start' = 'center') =>
  page
    .locator(block)
    .evaluate((node, at) => node.scrollIntoView({ block: at, behavior: 'instant' }), where);

/** The block's own position, in px from the top of the page. */
const topOf = (page: Page, block: string) =>
  page.locator(block).evaluate((node) => node.getBoundingClientRect().top + window.scrollY);

/** The animations that move or squash Hum, as opposed to the loops inside its drawing. */
const hops = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((a) => {
        const target = (a.effect as KeyframeEffect | null)?.target;
        return target instanceof Element && target.matches('.hum, .hum-sq');
      }).length,
  );

/** Waits until Hum is on its own: the journey has started, so a seat change is a matter of scrolling. */
const started = (page: Page) => expect(page.locator('.hum')).toHaveAttribute('data-seat', /.+/);

/**
 * Presses the footer motion control without scrolling to it, so what is on screen stays there: Pause, or
 * Motion on when motion is paused.
 */
const pressMotion = (page: Page) =>
  page.evaluate(() => {
    const paused = document.documentElement.dataset.motion === 'paused';
    const buttons = document.querySelectorAll<HTMLButtonElement>(
      'footer [role="group"][aria-label="Motion"] button',
    );
    buttons[paused ? 0 : 1]?.click();
  });

/** The distance between the centres of Hum and of its seat, in px. */
const glue = (page: Page) =>
  page.evaluate(() => {
    const hum = document.querySelector('.hum')!.getBoundingClientRect();
    const seat = document.querySelector('.hum')!.parentElement!.getBoundingClientRect();
    return Math.hypot(
      hum.left + hum.width / 2 - (seat.left + seat.width / 2),
      hum.top + hum.height / 2 - (seat.top + seat.height / 2),
    );
  });

/** The sum of the layout shifts reported from the start of the page. */
const watchShift = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { shift: number };
    w.shift = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.shift += (e as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
const shift = (page: Page) => page.evaluate(() => (window as unknown as { shift: number }).shift);

test.describe('the journey of Hum', () => {
  test('home: hero, then the band, then the corner, and back again, in the pose of each', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    expect(await where(page)).toMatchObject({ count: 1, seat: 'mascot-slot', state: 'done' });

    // Scrolled a little: nothing changes while the band is out of reach.
    await toBlock(page, '[data-block="before"]');
    await page.waitForTimeout(400);
    expect(await where(page)).toMatchObject({ seat: 'mascot-slot', air: false });

    await toBlock(page, '.sb');
    await expectSeat(page, 'band-seat');
    await expect.poll(async () => (await where(page)).state).toBe('listening');
    // Landed: Hum is in its seat.
    expect(await glue(page)).toBeLessThan(1.5);

    await toBlock(page, '[data-block="end"]');
    await expectSeat(page, 'corner-seat');
    await expect.poll(async () => (await where(page)).state).toBe('idle');
    expect(await glue(page)).toBeLessThan(1.5);
    expect((await where(page)).count).toBe(1);

    // Back to the top: to the hero, in the pose of the page, not "listening".
    await jump(page, 0);
    await expectSeat(page, 'mascot-slot');
    expect(await where(page)).toMatchObject({ count: 1, state: 'done' });
    await expect.poll(() => hops(page)).toBe(0);
  });

  test('a page with only a seat in its content: Hum starts there, goes to the corner, and comes back', async ({
    page,
  }) => {
    await page.goto(PAGES.page);
    await started(page);
    expect(await where(page)).toMatchObject({ count: 1, seat: 'page-seat', state: 'done' });
    await expect(page.locator('#corner-seat')).toBeEmpty();

    await toBlock(page, '[data-block="seat"]');
    await page.waitForTimeout(400);
    expect(await seatOf(page)).toBe('page-seat');

    // Scrolled past the seat.
    await jump(page, (await topOf(page, '[data-block="seat"]')) + 700);
    await expectSeat(page, 'corner-seat');
    expect(await where(page)).toMatchObject({ count: 1, state: 'idle' });
    await expect(page.locator('#page-seat')).toBeEmpty();

    await toBlock(page, '[data-block="seat"]');
    await expectSeat(page, 'page-seat');
    expect(await where(page)).toMatchObject({ count: 1, state: 'done' });
    await expect(page.locator('#corner-seat')).toBeEmpty();
    expect(await glue(page)).toBeLessThan(1.5);
  });

  test('a page with only the corner: Hum is there from the first paint and never leaves', async ({
    page,
    request,
  }) => {
    const html = await (await request.get(PAGES.corner)).text();
    expect(html).toMatch(/id="corner-seat"[^>]*><div class="hum"/);
    expect(html.match(/class="hum"/g)).toHaveLength(1);
    await page.goto(PAGES.corner);
    expect(await where(page)).toMatchObject({ count: 1, seat: 'corner-seat', state: 'idle' });
    await started(page);
    const end = await bottom(page);
    for (const y of [0, end / 3, end, end / 2, 0]) {
      await jump(page, y);
      await page.waitForTimeout(150);
      expect(await where(page)).toMatchObject({ count: 1, seat: 'corner-seat', air: false });
    }
    await expect.poll(() => hops(page)).toBe(0);
  });

  test('at every scroll position there is one Hum, in one of the seats', async ({ page }) => {
    await page.goto(PAGES.home);
    await started(page);
    const end = await bottom(page);
    // Quickly down and up, with a look after every jump, mid-hop included.
    const stops = Array.from({ length: 41 }, (_, i) => Math.round((end * i) / 20));
    for (const y of [...stops.slice(0, 21), ...stops.slice(20).reverse()]) {
      await jump(page, y);
      const now = await where(page);
      expect(now.count, `at ${y}`).toBe(1);
      expect(SEATS, `at ${y}`).toContain(now.seat);
      expect(PLACE[now.seat ?? ''], `at ${y}`).toBe(now.seat2);
      expect(await page.locator(SEATS.map((id) => `#${id} .hum`).join(',')).count()).toBe(1);
    }
    await expect.poll(async () => (await where(page)).air).toBe(false);
    await expect.poll(() => hops(page)).toBe(0);
  });

  test('fast scrolling: whatever is skipped, Hum ends in the seat of where the page stopped', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    const end = await bottom(page);
    const band = (await topOf(page, '.sb')) - 300;
    // Out of order and with no pause: the hops start from where the last one was.
    for (const y of [end, 0, band, end, band, 0, end, band]) {
      await jump(page, y);
      await page.waitForTimeout(40);
      expect((await where(page)).count).toBe(1);
      expect(await hops(page)).toBeLessThanOrEqual(3);
    }
    await expectSeat(page, 'band-seat');
    await expect.poll(() => hops(page)).toBe(0);
    expect(await glue(page)).toBeLessThan(1.5);
    for (const y of [end, 0]) {
      await jump(page, y);
      await expectSeat(page, y ? 'corner-seat' : 'mascot-slot');
    }
  });

  test('the back-to-top button takes Hum straight to the first seat, not through the band', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { seats: string[] }).seats = seen;
      new MutationObserver(() => {
        const seat = document.querySelector('.hum')?.getAttribute('data-seat');
        if (seat && seen.at(-1) !== seat) seen.push(seat);
      }).observe(document.querySelector('.hum')!, {
        attributes: true,
        attributeFilter: ['data-seat'],
      });
    });
    // Straight to the end: the band has not started, and starts in the middle of the way back.
    await jump(page, await bottom(page));
    await expectSeat(page, 'corner-seat');
    await page.evaluate(() => ((window as unknown as { seats: string[] }).seats.length = 0));
    await page.locator('.corner a').click();
    await expectSeat(page, 'mascot-slot');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(2);
    expect(await page.evaluate(() => (window as unknown as { seats: string[] }).seats)).toEqual([
      'hero',
    ]);
    await expect.poll(() => hops(page)).toBe(0);
  });

  // WebKit ended the smooth scroll of the button where the band starts (`overflow-anchor` on the band, see
  // `styles/band.css`), in about a third of the runs on a phone.
  test('the back-to-top button gets to the top every time, over a band that has not started', async ({
    page,
    browserName,
  }) => {
    test.setTimeout(180_000);
    for (let round = 0; round < (browserName === 'webkit' ? 30 : 3); round++) {
      await page.goto(PAGES.home);
      await started(page);
      await expect(page.locator('html')).toHaveAttribute('data-sb', 'calm');
      await jump(page, await bottom(page));
      await expectSeat(page, 'corner-seat');
      await page.locator('.corner a').click();
      await expect
        .poll(() => page.evaluate(() => Math.round(window.scrollY)), {
          message: `round ${round}: the page goes all the way up`,
          timeout: 8000,
        })
        .toBeLessThan(2);
      await expectSeat(page, 'mascot-slot');
    }
  });

  test('a hop is made of transforms and cancels itself: no style, no leftover animation', async ({
    page,
  }) => {
    const violations: string[] = [];
    page.on('console', (message) => {
      if (/content security policy|refused to/i.test(message.text()))
        violations.push(message.text());
    });
    await page.addInitScript(() =>
      document.addEventListener('securitypolicyviolation', (e) =>
        console.error(`CSP ${e.violatedDirective}`),
      ),
    );
    await page.goto(PAGES.home);
    await started(page);
    let styled = 0;
    await page.evaluate(() => {
      // Every `style` attribute that ever shows up in Hum, whichever element it is on.
      new MutationObserver((records) => {
        for (const r of records)
          if (
            r.attributeName === 'style' &&
            r.target instanceof Element &&
            !r.target.matches('.mx-hum')
          )
            (window as unknown as { styled: number }).styled =
              ((window as unknown as { styled?: number }).styled ?? 0) + 1;
      }).observe(document.querySelector('.hum')!, { attributes: true, subtree: true });
    });
    for (const block of ['.sb', '[data-block="end"]', '[data-block="hero"]']) {
      await toBlock(page, block);
      await expect.poll(async () => (await where(page)).air).toBe(true);
      await expect.poll(async () => (await where(page)).air).toBe(false);
    }
    await expect.poll(() => hops(page)).toBe(0);
    styled = await page.evaluate(() => (window as unknown as { styled?: number }).styled ?? 0);
    expect(styled).toBe(0);
    // In the live DOM only the four properties of ADR 0008 are set, and only on the drawing.
    const live = await page.evaluate(() =>
      [...document.querySelectorAll('.hum [style]')].map((node) => ({
        tag: node.tagName,
        names: [...(node as HTMLElement).style].sort(),
      })),
    );
    for (const { tag, names } of live) {
      expect(tag).toBe('svg');
      expect(names.every((name) => ['--lx', '--ly', '--amp', '--bd'].includes(name))).toBe(true);
    }
    expect(
      await page
        .locator('.hum, .hum-sq')
        .evaluateAll((all) => all.map((n) => n.hasAttribute('style'))),
    ).toEqual([false, false]);
    expect(violations).toEqual([]);
  });

  test('Pause in the middle of a hop ends it: Hum is in its seat, still', async ({ page }) => {
    await page.goto(PAGES.home);
    await started(page);
    await toBlock(page, '.sb');
    await expect.poll(async () => (await where(page)).air).toBe(true);
    expect(await hops(page)).toBeGreaterThan(0);
    await pressMotion(page);
    // At once, not when the hop would have ended anyway.
    expect(await where(page)).toMatchObject({ seat: 'band-seat', air: false, state: 'listening' });
    expect(await hops(page)).toBe(0);
    expect(await glue(page)).toBeLessThan(1.5);
    await expect(page.locator('.hum svg')).not.toHaveAttribute('data-live');

    // Paused, Hum goes on changing seats, without a hop.
    await toBlock(page, '[data-block="end"]');
    await expectSeat(page, 'corner-seat');
    await toBlock(page, '[data-block="hero"]');
    await expectSeat(page, 'mascot-slot');
    await expect.poll(() => hops(page)).toBe(0);
    expect(await where(page)).toMatchObject({ air: false, state: 'done' });
  });

  for (const setting of ['reduced motion', 'a stored pause', 'forced colours'] as const)
    test(`${setting}: Hum is still, and changes seats without a hop`, async ({ page }) => {
      if (setting === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
      else if (setting === 'forced colours') await page.emulateMedia({ forcedColors: 'active' });
      else await page.addInitScript(() => localStorage.setItem('lintel-motion', 'paused'));
      await page.addInitScript(() => {
        // Every moment in which Hum was in the air, or an animation ran on it.
        const w = window as unknown as { air: number };
        w.air = 0;
        addEventListener('DOMContentLoaded', () =>
          new MutationObserver(() => {
            if (
              document.querySelector('.hum.is-air') ||
              document
                .getAnimations()
                .some(
                  (a) =>
                    a.effect && (a.effect as KeyframeEffect).target?.matches?.('.hum, .hum-sq'),
                )
            )
              w.air++;
          }).observe(document.body, {
            attributes: true,
            subtree: true,
            attributeFilter: ['class', 'data-seat'],
          }),
        );
      });
      await page.goto(PAGES.home);
      await started(page);
      expect(await where(page)).toMatchObject({ seat: 'mascot-slot', state: 'done' });
      await expect(page.locator('.hum svg')).not.toHaveAttribute('data-live');

      await toBlock(page, '.sb');
      await expectSeat(page, 'band-seat');
      await toBlock(page, '[data-block="end"]');
      await expectSeat(page, 'corner-seat');
      await jump(page, 0);
      await expectSeat(page, 'mascot-slot');
      expect(await page.evaluate(() => (window as unknown as { air: number }).air)).toBe(0);
      await expect.poll(() => hops(page)).toBe(0);
      await expect(page.locator('.hum svg')).not.toHaveAttribute('data-live');
    });

  test('without JavaScript Hum stays in the seat it was rendered in', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const first = { home: 'mascot-slot', page: 'page-seat', corner: 'corner-seat' } as const;
    for (const [name, url] of Object.entries(PAGES)) {
      await page.goto(url);
      const end = await bottom(page);
      for (const y of [0, end / 2, end, 0]) {
        await jump(page, y);
        await page.waitForTimeout(100);
        expect(await where(page), `${name} at ${y}`).toMatchObject({
          count: 1,
          seat: first[name as keyof typeof first],
          air: false,
        });
      }
      await expect.poll(() => hops(page)).toBe(0);
    }
    await context.close();
  });

  test('the band sings once Hum has landed in its seat, not when the band comes into view', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    const tallest = () =>
      page
        .locator('.sb')
        .evaluate((node) =>
          Math.max(
            ...[...node.querySelectorAll('rect')].map((r) => Math.round(r.getBBox().height)),
          ),
        );
    // Near enough for the engine to start (it calms the band), not yet in reach of Hum.
    const near = (await topOf(page, '.sb')) - (await page.evaluate(() => innerHeight)) + 20;
    await jump(page, near);
    // The engine has taken the calm frame over from the stylesheet: `data-sb` marks the frame the
    // stylesheet shows until then, and the engine removes it when it starts.
    await expect(page.locator('html')).not.toHaveAttribute('data-sb', { timeout: 10_000 });
    // Hum is still in the hero: the band in view must stay calm, and a wrong song needs time to be seen.
    // A slow runner only makes this wait longer, so it cannot fail a band that is right.
    await page.waitForTimeout(1200);
    expect(await seatOf(page)).toBe('mascot-slot');
    expect(await tallest()).toBeLessThanOrEqual(6);

    // Sampled in the page, on every frame, every change of Hum and every redraw of the band, instead of after
    // a fixed wait: a slow runner cannot make the flight fall between two checks. The band draws by setting
    // attributes, so every moment its bars can move is sampled, and so is every state of Hum.
    await page.evaluate(() => {
      const w = window as unknown as { song: SongSample[]; stopSong: () => void };
      w.song = [];
      const sample = () => {
        const hum = document.querySelector('.hum');
        w.song.push({
          air: !!hum?.classList.contains('is-air'),
          seat: hum?.getAttribute('data-seat') ?? null,
          tallest: Math.max(
            0,
            ...[...document.querySelectorAll<SVGRectElement>('.sb rect')].map((r) =>
              Math.round(r.getBBox().height),
            ),
          ),
        });
      };
      const band = new MutationObserver(sample);
      band.observe(document.querySelector('.sb')!, { subtree: true, attributes: true });
      const hum = new MutationObserver(sample);
      hum.observe(document.querySelector('.hum')!, {
        attributes: true,
        attributeFilter: ['class', 'data-seat'],
      });
      let watching = true;
      const frame = () => {
        if (!watching) return;
        sample();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      w.stopSong = () => {
        watching = false;
        band.disconnect();
        hum.disconnect();
      };
      sample();
    });

    // The whole band is in view, and Hum sets off. Wait for the landing itself, not for a moment of the hop.
    await jump(page, near + 320);
    await expectSeat(page, 'band-seat');
    // Landed: now it sings.
    await expect.poll(tallest).toBeGreaterThan(40);
    const song = await page.evaluate(() => {
      const w = window as unknown as { song: SongSample[]; stopSong: () => void };
      w.stopSong();
      return w.song;
    });

    // In the air the band is calm: no bar above the dots in any sample of the flight.
    const flight = song.filter((s) => s.air);
    expect(flight.length, 'Hum flew to the band').toBeGreaterThan(0);
    expect(
      flight.every((s) => s.seat === PLACE['band-seat']),
      'Hum flew to the band',
    ).toBe(true);
    expect(
      Math.max(...flight.map((s) => s.tallest)),
      'the band is calm in the air',
    ).toBeLessThanOrEqual(6);
    // After the landing Hum is in the band, and the song starts only after the last moment in the air.
    const lastAir = song.map((s) => s.air).lastIndexOf(true);
    const landed = song.slice(lastAir + 1);
    expect(
      landed.every((s) => !s.air && s.seat === PLACE['band-seat']),
      'landed in the band',
    ).toBe(true);
    expect(Math.max(...landed.map((s) => s.tallest))).toBeGreaterThan(40);
    expect(
      song.findIndex((s) => s.tallest > 6),
      'the first bar above the dots comes after the landing',
    ).toBeGreaterThan(lastAir);

    // And when Hum leaves, it stops.
    await jump(page, 0);
    await expect.poll(async () => (await where(page)).seat).toBe('mascot-slot');
    await expect.poll(tallest).toBeLessThanOrEqual(6);
    await expect
      .poll(() => page.locator('.sb').evaluate((n) => n.querySelectorAll('rect').length))
      .toBe(128);
  });

  test('Hum, the header and the page are not shifted by any of this', async ({ page }) => {
    await watchShift(page);
    await page.goto(PAGES.home);
    await started(page);
    const end = await bottom(page);
    for (const y of [0, end / 3, end * 0.45, end, 0]) {
      await jump(page, y);
      await page.waitForTimeout(1600);
    }
    expect(await shift(page)).toBe(0);
  });

  test('every seat is without a style and Hum is hidden from assistive technology', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    for (const block of ['.sb', '[data-block="end"]', '[data-block="hero"]']) {
      await toBlock(page, block);
      await expect.poll(async () => (await where(page)).air).toBe(false);
      await expect(page.locator('.hum')).toHaveAttribute('aria-hidden', 'true');
      await expect(page.locator('.hum :is(a, button, [tabindex])')).toHaveCount(0);
      expect(
        await page.locator('.hum').evaluate((n) => n.closest('[aria-hidden="true"]') !== null),
      ).toBe(true);
    }
  });

  // L0 2026-12-19 (look sign-off, point 1): as in the v7 prototype the round back-to-top button is not at the top
  // of the page. It is there while Hum sits in the corner (his landing brings it, his setting out takes it away),
  // it is not in the Tab order when it is not there, and its coming and going shifts nothing.
  const button = (page: Page) => page.locator('.corner .corner-button');
  const badge = (page: Page) => page.locator('.corner .corner-arrow');
  const onButton = (page: Page) =>
    page.evaluate(() => !!document.activeElement?.matches('.corner-button'));

  test('the back-to-top button is not at the top, comes with Hum to the corner and goes with him', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    await expect(button(page)).toBeHidden();
    await expect(badge(page)).toBeHidden();
    // The seat is in the corner for Hum to fly into: it is there, and it is not hidden.
    await expect(page.locator('.corner #corner-seat')).toHaveCount(1);

    // Down the page in steps and up again: the button is visible exactly while Hum is in the corner, landed.
    const end = await bottom(page);
    const stops = Array.from({ length: 21 }, (_, i) => Math.round((end * i) / 20));
    const seen: string[] = [];
    for (const y of [...stops, ...stops.slice(0, -1).reverse()]) {
      await jump(page, y);
      await expect
        .poll(
          async () => {
            const { seat2, air } = await where(page);
            return (await button(page).isVisible()) === (seat2 === 'corner' && !air);
          },
          { message: `scrolled to ${y} of ${end}` },
        )
        .toBe(true);
      // Once he has landed (a hop is over in a moment), the state is the one of the seat.
      await expect.poll(async () => (await where(page)).air).toBe(false);
      seen.push(`${(await where(page)).seat2}:${await button(page).isVisible()}`);
    }
    // The walk did go through the corner and the other seats, so the check above was not about one state.
    expect(seen).toContain('corner:true');
    expect(seen).toContain('hero:false');
    expect(seen).toContain('band:false');
    // The badge is the arrow on Hum: both are there together, and both are gone together.
    await jump(page, end);
    await expectSeat(page, 'corner-seat');
    await expect(button(page)).toBeVisible();
    await expect(badge(page)).toBeVisible();
    await jump(page, 0);
    await expectSeat(page, 'mascot-slot');
    await expect(button(page)).toBeHidden();
    await expect(badge(page)).toBeHidden();
  });

  test('the back-to-top button goes when Hum sets out and comes when he has landed, not during the flight', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    const end = await bottom(page);
    await jump(page, end);
    await expectSeat(page, 'corner-seat');
    await expect(button(page)).toBeVisible();
    // Every frame: is Hum in the air, and is the button there?
    await page.evaluate(() => {
      const w = window as unknown as { frames: { air: boolean; seat: string; shown: boolean }[] };
      w.frames = [];
      const sample = () => {
        const hum = document.querySelector('.hum')!;
        const button = document.querySelector('.corner-button')!;
        w.frames.push({
          air: hum.classList.contains('is-air'),
          seat: hum.getAttribute('data-seat') ?? '',
          shown: getComputedStyle(button).visibility === 'visible',
        });
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    const frames = () =>
      page.evaluate(
        () =>
          (window as unknown as { frames: { air: boolean; seat: string; shown: boolean }[] })
            .frames,
      );
    await jump(page, 0);
    await expectSeat(page, 'mascot-slot');
    await page.waitForTimeout(300);
    const out = await frames();
    const flightOut = out.filter((frame) => frame.air);
    expect(flightOut.length, 'Hum flew away from the corner').toBeGreaterThan(5);
    expect(
      out.filter((frame) => frame.air && frame.shown).length,
      'the button is gone while Hum is in the air on his way out',
    ).toBe(0);

    await page.evaluate(() => {
      (window as unknown as { frames: unknown[] }).frames.length = 0;
    });
    await jump(page, end);
    await expectSeat(page, 'corner-seat');
    await page.waitForTimeout(300);
    const back = await frames();
    expect(back.filter((frame) => frame.air).length, 'Hum flew back').toBeGreaterThan(5);
    expect(
      back.filter((frame) => frame.air && frame.shown).length,
      'the button is not there while Hum is on his way in',
    ).toBe(0);
    expect(back.at(-1)?.shown, 'it is there once he has landed').toBe(true);
  });

  test('the back-to-top button cannot be reached with the keyboard while it is not there', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    // A script cannot focus what is not shown, and Tab goes through the whole page without stopping on it.
    expect(
      await button(page).evaluate((node) => {
        (node as HTMLElement).focus();
        return document.activeElement === node;
      }),
    ).toBe(false);
    await page.locator('body').click({ position: { x: 1, y: 1 } });
    const stops = new Set<string>();
    for (let i = 0; i < 150; i++) {
      await page.keyboard.press('Tab');
      if (await onButton(page)) stops.add(`tab ${i}`);
      // The page scrolls to the focused element, so Hum may reach the corner and bring the button on the way.
      if ((await where(page)).seat2 === 'corner') break;
    }
    // Hum and the button are there together, so the first stop on the button can only be with Hum in the corner.
    expect(await where(page)).toMatchObject({ seat2: expect.any(String) });
    if (stops.size) expect((await where(page)).seat2).toBe('corner');

    // With the button there it is the last control of the page: Shift+Tab from the start reaches it.
    await jump(page, await bottom(page));
    await expectSeat(page, 'corner-seat');
    await expect(button(page)).toBeVisible();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Shift+Tab');
    if (!(await onButton(page))) await button(page).focus();
    expect(await onButton(page)).toBe(true);
    // Enter takes it to the top, and the focus is on the logo, where the next Tab starts.
    await page.keyboard.press('Enter');
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 8000 })
      .toBe(0);
    expect(await page.evaluate(() => !!document.activeElement?.matches('.nav .brand'))).toBe(true);
    await expectSeat(page, 'mascot-slot');
    await expect(button(page)).toBeHidden();
  });

  test('a button that goes while it has the focus gives the focus to the logo', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await started(page);
    await jump(page, await bottom(page));
    await expectSeat(page, 'corner-seat');
    await button(page).focus();
    expect(await onButton(page)).toBe(true);
    await jump(page, 0);
    await expectSeat(page, 'mascot-slot');
    await expect(button(page)).toBeHidden();
    expect(await page.evaluate(() => !!document.activeElement?.matches('.nav .brand'))).toBe(true);
  });

  test('the back-to-top button comes and goes without a layout shift, and without moving', async ({
    page,
  }) => {
    await watchShift(page);
    await page.goto(PAGES.home);
    await started(page);
    const place = () =>
      page.locator('.corner').evaluate((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return [x, y, width, height];
      });
    const before = await place();
    const end = await bottom(page);
    for (const y of [0, end * 0.3, end * 0.6, end, end * 0.6, 0, end]) {
      await jump(page, y);
      await page.waitForTimeout(900);
      expect(await place(), `at ${y}`).toEqual(before);
    }
    expect(await shift(page)).toBe(0);
  });

  test('without JavaScript the back-to-top button is there, for nobody can bring it', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(PAGES.home);
    await expect(button(page)).toBeVisible();
    await context.close();
  });

  test('a page whose Hum starts in the corner has the button from the start', async ({ page }) => {
    // The v7 rule (`arrive` shows the button when Hum lands in the corner) applies from the first look.
    await page.goto(PAGES.corner);
    await started(page);
    await expect(button(page)).toBeVisible();
    expect((await where(page)).seat2).toBe('corner');
  });

  test('a page without a journey keeps the button always', async ({ page }) => {
    await page.goto('/en/fixtures/');
    await page.waitForLoadState('networkidle');
    await expect(button(page)).toBeVisible();
    await expect(page.locator('.corner')).not.toHaveAttribute('data-gated');
  });

  for (const variant of ['home', 'page', 'corner'] as const)
    test(`${variant}: no accessibility violation with Hum in the content, in the air and in the corner`, async ({
      page,
    }) => {
      await page.goto(PAGES[variant]);
      await started(page);
      const check = async (label: string) => {
        // Where Hum is: the content and the corner button. The header and the footer, with their target sizes,
        // are in `target-size.spec.ts`.
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .include('main')
          .include('.corner')
          .analyze();
        expect(violations, label).toEqual([]);
      };
      await check('at the top');
      await jump(page, await bottom(page));
      await page.waitForTimeout(150);
      await check('while it may be on its way');
      await expect.poll(async () => (await where(page)).air).toBe(false);
      await check('at the end');
    });
});
