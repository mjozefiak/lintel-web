import { expect, test, type Page } from '@playwright/test';

// R18, spec step 1.8: Hum never covers a focused control. The tests press Tab to reach a control, and then
// scroll so that Hum has to change seats: Hum must not fly over the control, and must not take a seat that lies
// on it. The test pages are those of `journey.spec.ts` (`/en/fixtures/{journey,page-seat}/`) and the Polish one
// (`/pl/fixtures/journey/`, the texts of the Polish home: the home of v7 has no Hum before step 2.7).
const HOME = '/en/fixtures/journey/';
const PAGE = '/en/fixtures/page-seat/';
const PL = '/pl/fixtures/journey/';

type Seen = {
  /** Frames in which Hum was in the air. */
  air: number;
  /** Frames in which Hum, in the air, overlapped the element with the focus. */
  overAir: number;
  /**
   * Frames in which Hum, in a seat of the content that it came to since the last `reset` (or after a flight),
   * overlapped the element with the focus. Not those in which it sat still in the seat it was in while the
   * page scrolled past a control that does not scroll with it (`fixed`).
   */
  overSeat: number;
  /** Where the centre of Hum was, frame by frame, while it was in the air. */
  trace: Array<[number, number]>;
};

/**
 * Looks at every frame: whether Hum is in the air, and whether it overlaps the element that has the focus. The
 * back-to-top button itself is left out (Hum is its face), and so is the corner, which steps aside by itself
 * (`data-away`, checked where it matters). `__r18.reset()` starts counting again.
 */
const watch = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __r18: Seen & { reset(): void } };
    let origin: string | null = null;
    let moved = false;
    w.__r18 = {
      air: 0,
      overAir: 0,
      overSeat: 0,
      trace: [],
      reset() {
        Object.assign(w.__r18, { air: 0, overAir: 0, overSeat: 0, trace: [] });
        origin = document.querySelector('.hum')?.parentElement?.id ?? null;
        moved = false;
      },
    };
    const frame = () => {
      const hum = document.querySelector('.hum');
      const sq = document.querySelector('.hum-sq');
      const focus = document.activeElement;
      const air = !!hum?.classList.contains('is-air');
      const seat = hum?.parentElement?.id ?? null;
      if (origin === null) origin = seat;
      if (air || seat !== origin) moved = true;
      if (air && hum) {
        w.__r18.air++;
        const box = hum.getBoundingClientRect();
        w.__r18.trace.push([box.left + box.width / 2, box.top + box.height / 2]);
      }
      if (hum && sq && focus && focus !== document.body && focus !== document.documentElement) {
        const h = sq.getBoundingClientRect();
        const f = focus.getBoundingClientRect();
        const hit =
          f.width > 0 &&
          h.left < f.right &&
          h.right > f.left &&
          h.top < f.bottom &&
          h.bottom > f.top;
        if (hit && !focus.closest('.corner')) {
          if (air) w.__r18.overAir++;
          else if (moved && !hum.closest('#corner-seat')) w.__r18.overSeat++;
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
const seen = (page: Page) => page.evaluate(() => (window as unknown as { __r18: Seen }).__r18);
const reset = (page: Page) =>
  page.evaluate(() => (window as unknown as { __r18: { reset(): void } }).__r18.reset());

const where = (page: Page) =>
  page.evaluate(() => {
    const hums = document.querySelectorAll('.hum');
    const hum = hums[0];
    return {
      count: hums.length,
      seat: hum?.parentElement?.id ?? null,
      air: !!hum?.classList.contains('is-air'),
    };
  });
const expectSeat = (page: Page, seat: string) =>
  expect.poll(() => where(page).then(({ seat: s, air }) => (air ? 'air' : s))).toBe(seat);
const started = (page: Page) => expect(page.locator('.hum')).toHaveAttribute('data-seat', /.+/);
const jump = (page: Page, top: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
const bottom = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
const toBlock = (page: Page, block: string, at: 'center' | 'start' = 'center') =>
  page
    .locator(block)
    .evaluate((node, where) => node.scrollIntoView({ block: where, behavior: 'instant' }), at);
const active = (page: Page) =>
  page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '');

const onLogo = (page: Page) =>
  page.evaluate(() => !!document.activeElement?.matches('.nav .brand'));

type Place = { x: number; y: number; size: number };

/**
 * A button that the test puts where it wants it: `fixed`, at a place on the screen, or on the page, over the box
 * of `over`. It is the first focusable element, so one Tab reaches it. (`tabindex` so that WebKit tabs to it.)
 */
const addProbe = (page: Page, how: { fixed: Place } | { over: string }) =>
  page.evaluate((how) => {
    const probe = document.createElement('button');
    probe.id = 'probe';
    probe.type = 'button';
    probe.tabIndex = 0;
    probe.textContent = 'Probe';
    const set = (name: string, value: string) => probe.style.setProperty(name, value);
    set('position', 'fixed' in how ? 'fixed' : 'absolute');
    set('z-index', '1');
    set('margin', '0');
    set('padding', '0');
    set('box-sizing', 'border-box');
    set('background', 'canvas');
    set('color', 'canvastext');
    set('border', '2px solid');
    if ('fixed' in how) {
      const { x, y, size } = how.fixed;
      set('left', `${x - size / 2}px`);
      set('top', `${y - size / 2}px`);
      set('width', `${size}px`);
      set('height', `${size}px`);
    } else {
      const box = document.querySelector(how.over)!.getBoundingClientRect();
      set('left', `${box.left + window.scrollX}px`);
      set('top', `${box.top + window.scrollY}px`);
      set('width', `${box.width}px`);
      set('height', `${box.height}px`);
    }
    document.body.prepend(probe);
  }, how);

/**
 * The scroll position at which Hum sets off from the hero seat to the band seat of the journey page, just past
 * the point where the band is in reach.
 */
const trigger = (page: Page) =>
  page.evaluate(() => {
    const band = document.querySelector('#band-seat')!.getBoundingClientRect();
    return Math.round(band.top + band.height / 2 + window.scrollY - window.innerHeight + 80);
  });

test.describe('Hum never covers a focused control (R18)', () => {
  test('a control on the way: Hum does not fly over it, it changes seats at once', async ({
    page,
  }) => {
    await watch(page);
    // 1. Nothing has the focus: the hop is flown, and we learn where it goes.
    await page.goto(HOME);
    await started(page);
    const y = await trigger(page);
    await jump(page, y);
    await expectSeat(page, 'band-seat');
    const free = await seen(page);
    expect(free.air, 'a hop is flown when nothing has the focus').toBeGreaterThan(20);
    expect(free.trace.length).toBeGreaterThan(20);
    const [x0, y0] = free.trace[Math.floor(free.trace.length / 2)]!;

    // 2. A control in the middle of that path has the focus (Tab): no flight, and Hum is in the band seat.
    await page.goto(HOME);
    await started(page);
    await addProbe(page, { fixed: { x: x0, y: y0, size: 120 } });
    await page.keyboard.press('Tab');
    expect(await active(page)).toBe('probe');
    await reset(page);
    await jump(page, y);
    await expectSeat(page, 'band-seat');
    await page.waitForTimeout(1500);
    const crossed = await seen(page);
    expect(crossed.air, 'no flight over the focused control').toBe(0);
    expect(crossed.overAir).toBe(0);
    expect(crossed.overSeat).toBe(0);
    expect(await active(page)).toBe('probe');
    expect(await page.locator('.hum').count()).toBe(1);

    // 3. The same control, but elsewhere on the screen: the hop is flown. Hum does not give up flying for any
    // focus, only for one in its way.
    await page.goto(HOME);
    await started(page);
    await addProbe(page, {
      fixed: { x: 60, y: await page.evaluate(() => innerHeight - 90), size: 80 },
    });
    await page.keyboard.press('Tab');
    expect(await active(page)).toBe('probe');
    await reset(page);
    await jump(page, y);
    await expectSeat(page, 'band-seat');
    const clear = await seen(page);
    expect(clear.air).toBeGreaterThan(20);
    expect(clear.overAir).toBe(0);
  });

  test('a focus that arrives in the middle of a hop ends the hop, in the seat', async ({
    page,
  }) => {
    await watch(page);
    await page.goto(HOME);
    await started(page);
    const y = await trigger(page);
    await jump(page, y);
    await expectSeat(page, 'band-seat');
    const trace = (await seen(page)).trace;
    const [x0, y0] = trace[Math.floor(trace.length / 2)]!;

    await page.goto(HOME);
    await started(page);
    await addProbe(page, { fixed: { x: x0, y: y0, size: 120 } });
    // Hum is in the air, and the visitor tabs to the control that lies on its path. (The probe has no focus
    // yet, so the hop is flown.)
    await jump(page, y);
    await expect.poll(async () => (await where(page)).air).toBe(true);
    await reset(page);
    await page.keyboard.press('Tab');
    expect(await active(page)).toBe('probe');
    // At once, not when the hop would have ended anyway (it takes well over half a second).
    await expect.poll(async () => (await where(page)).air, { timeout: 400 }).toBe(false);
    expect(await where(page)).toMatchObject({ seat: 'band-seat', count: 1 });
    await page.waitForTimeout(1200);
    const after = await seen(page);
    expect(after.overAir).toBe(0);
    expect(after.overSeat).toBe(0);
  });

  test('a seat that lies on the focused control is not taken until the focus moves', async ({
    page,
  }) => {
    await watch(page);
    await page.goto(PAGE);
    await started(page);
    // Past the seat: Hum is in the corner.
    await jump(page, await bottom(page));
    await expectSeat(page, 'corner-seat');
    await reset(page);
    // A control over the seat of the page (it lies on it, as an element of a bad layout would), reached by Tab.
    // The browser scrolls it into view, and the seat with it.
    await addProbe(page, { over: '#page-seat' });
    await page.keyboard.press('Tab');
    expect(await active(page)).toBe('probe');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const seat = document.querySelector('#page-seat')!.getBoundingClientRect();
          return seat.top > 64 && seat.bottom < innerHeight;
        }),
      )
      .toBe(true);
    await page.waitForTimeout(1500);
    // Hum waited in the corner: the seat is in view and Hum did not go to it.
    expect(await where(page)).toMatchObject({ seat: 'corner-seat', air: false, count: 1 });
    let now = await seen(page);
    expect(now.air).toBe(0);
    expect(now.overSeat).toBe(0);
    expect(await active(page)).toBe('probe');

    // The focus moves on: the seat is free, and Hum goes there.
    await page.keyboard.press('Tab');
    expect(await active(page)).not.toBe('probe');
    await expectSeat(page, 'page-seat');
    now = await seen(page);
    expect(now.overAir).toBe(0);
    expect(now.overSeat).toBe(0);
    expect(await where(page)).toMatchObject({ seat: 'page-seat', count: 1 });
  });

  test('the back-to-top button with the focus: Hum leaves it and comes back to it', async ({
    page,
  }) => {
    await watch(page);
    await page.goto(HOME);
    await started(page);
    const end = await bottom(page);
    await jump(page, end);
    await expectSeat(page, 'corner-seat');
    // Shift+Tab from the start of the page wraps to the last control, which is the button; where it does not,
    // the button is focused by script. The result is the same.
    await page.keyboard.press('Shift+Tab');
    if (!(await page.evaluate(() => !!document.activeElement?.closest('.corner'))))
      await page.locator('.corner-button').focus();
    expect(await page.evaluate(() => !!document.activeElement?.closest('.corner'))).toBe(true);
    // Hum is the face of the button: it stays, and the button does not step aside from it.
    await page.waitForTimeout(300);
    await expect(page.locator('.corner')).not.toHaveAttribute('data-away');
    await expect(page.locator('#corner-seat .hum')).toHaveCount(1);

    // To the top: Hum leaves. As in v7 the button goes with him, and since a button that is gone cannot hold the
    // focus, the focus goes to the logo, where the next Tab starts. R18 then holds for the logo: Hum does not fly
    // over it or land on it (he may be there at once instead of flying, as his path may lead across the logo).
    // He comes back when the page is at the end again, and the button with him; the focus stays on the logo.
    await reset(page);
    await jump(page, 0);
    await expectSeat(page, 'mascot-slot');
    await expect(page.locator('.corner-button')).toBeHidden();
    expect(await onLogo(page)).toBe(true);
    let now = await seen(page);
    expect(now.overAir, 'Hum does not cover the logo in the air').toBe(0);
    expect(now.overSeat, 'nor in his seat').toBe(0);
    await reset(page);
    await jump(page, end);
    await expectSeat(page, 'corner-seat');
    await expect(page.locator('.corner-button')).toBeVisible();
    await expect(page.locator('.corner')).not.toHaveAttribute('data-away');
    expect(await onLogo(page)).toBe(true);
    now = await seen(page);
    expect(now.overAir).toBe(0);
    expect(now.overSeat).toBe(0);
  });

  test('the corner steps aside from a control it would cover, and Hum goes with it', async ({
    page,
  }) => {
    await watch(page);
    await page.goto(HOME);
    await started(page);
    await jump(page, await bottom(page));
    await expectSeat(page, 'corner-seat');
    // A control under the button.
    const corner = await page.locator('.corner').boundingBox();
    expect(corner).not.toBeNull();
    await addProbe(page, {
      fixed: { x: corner!.x + corner!.width / 2, y: corner!.y + corner!.height / 2, size: 60 },
    });
    await page.keyboard.press('Tab');
    expect(await active(page)).toBe('probe');
    await expect(page.locator('.corner')).toHaveAttribute('data-away', '');
    await expect
      .poll(() => page.locator('.corner').evaluate((n) => getComputedStyle(n).opacity))
      .toBe('0');
    // Hum goes back up and down with the control focused: still one Hum, and the corner stays aside when
    // Hum comes to it.
    await jump(page, 0);
    await expectSeat(page, 'mascot-slot');
    await jump(page, await bottom(page));
    await expectSeat(page, 'corner-seat');
    await expect(page.locator('.corner')).toHaveAttribute('data-away', '');
    expect(await page.locator('.hum').count()).toBe(1);
  });
});

// The Polish test page has the texts of the Polish home, which are not the length of the English ones, and
// real controls: the button of the hero and the questions of the FAQ.
test.describe('Hum on the page with Polish copy', () => {
  test('is in the right seat at every stop, covers no focused control, and shifts nothing', async ({
    page,
    browserName,
  }) => {
    await watch(page);
    await page.addInitScript(() => {
      const w = window as unknown as { shifts: string[] };
      w.shifts = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          const { value, sources, hadRecentInput } = e as unknown as {
            value: number;
            sources: Array<{ node?: Element }>;
            hadRecentInput: boolean;
          };
          // As in the definition of CLS: a shift right after a key press (the skip link, which appears on
          // the first Tab) does not count.
          if (hadRecentInput) continue;
          w.shifts.push(
            `${value} at ${Math.round(e.startTime)} ms: ${sources.map((s) => s.node?.nodeName + '.' + (s.node as Element | undefined)?.className).join(', ')}`,
          );
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(PL);
    await started(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page.locator('h1')).toHaveText('Rozmawiaj. Lintel zapisze.');
    expect(await where(page)).toMatchObject({ count: 1, seat: 'mascot-slot' });

    const noSideScroll = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      );
    expect(await noSideScroll()).toBe(true);

    const stop = async (block: string, seat: string, label: string) => {
      await toBlock(page, block);
      await expectSeat(page, seat);
      expect(await where(page), label).toMatchObject({ count: 1, air: false });
      expect(await noSideScroll(), `${label}: no sideways scroll`).toBe(true);
    };

    // Hero, band, the FAQ and the end, the way down; then the way up, with the focus on real controls.
    await stop('[data-block="before"]', 'mascot-slot', 'before the band');
    await stop('.sb', 'band-seat', 'the band');
    await stop('[data-block="end"]', 'corner-seat', 'the end');

    // Tab from the start of the page to the button of the hero (link) and then on to a question of the FAQ.
    await jump(page, 0);
    await expectSeat(page, 'mascot-slot');
    await page.locator('#h-page').scrollIntoViewIfNeeded();
    // WebKit, like Safari, tabs to form controls only; Option+Tab (Alt+Tab here) goes to links as well.
    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    const reach = async (selector: string) => {
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press(key);
        if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector))
          return;
      }
      throw new Error(`Tab did not reach ${selector}`);
    };
    await reach('main .btn.btn-primary');
    await reset(page);
    // Down past the band and to the end, and up again, with the focus on the button of the hero.
    for (const [block, seat] of [
      ['.sb', 'band-seat'],
      ['[data-block="end"]', 'corner-seat'],
      ['[data-block="hero"]', 'mascot-slot'],
    ] as const) {
      await toBlock(page, block);
      await expectSeat(page, seat);
      expect(await noSideScroll(), block).toBe(true);
    }
    await reach('details > summary');
    await reset(page);
    for (const [block, seat] of [
      ['[data-block="end"]', 'corner-seat'],
      ['[data-block="faq"]', 'corner-seat'],
      ['.sb', 'band-seat'],
      ['[data-block="hero"]', 'mascot-slot'],
    ] as const) {
      await toBlock(page, block);
      await expectSeat(page, seat);
    }
    const after = await seen(page);
    expect(after.overAir, 'Hum in the air covered the focused control').toBe(0);
    expect(after.overSeat, 'Hum in a seat covered the focused control').toBe(0);

    await page.waitForTimeout(1600);
    expect(await page.evaluate(() => (window as unknown as { shifts: string[] }).shifts)).toEqual(
      [],
    );
    expect(await where(page)).toMatchObject({ count: 1, air: false, seat: 'mascot-slot' });
  });

  test('the published Polish home has no Hum yet: the day it gets one, this test moves to it', async ({
    request,
  }) => {
    // Step 2.7 builds the home of v7. Until then `/pl/` is the home of the old design and has no seat for Hum,
    // so the journey with Polish copy is tested on the test page above. When `/pl/` gets Hum, run the test
    // above on it (and remove this one).
    const html = await (await request.get('/pl/')).text();
    expect(html).not.toMatch(/class="hum"/);
    expect(html).not.toMatch(/id="(mascot-slot|band-seat|page-seat|corner-seat)"/);
  });
});
