import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CornerHum, PageSeat } from '@/components/hum/Seat';
import {
  chooseSeat,
  flightFor,
  hopKeyframes,
  humBoxes,
  SEAT_IDS,
  type Focus,
  type Place,
  type SeatBox,
} from '@/components/hum/journey';
import { Footer } from '@/components/shell/Footer';
import { footer } from '@/content/nav';
import { RING, overlaps, type Box } from '@/lib/overlap';

// Where Hum belongs (spec step 1.8): the same hysteresis as the v7 prototype, for two content seats (hero and
// band), one (the page), or none. Numbers are px in a viewport 800 px high, with a 64 px header.
const VH = 800;
const view = (y: number) => ({ y, height: VH });
const seat = (place: SeatBox['place'], centre: number, size = 100): SeatBox => ({
  place,
  top: centre - size / 2,
  bottom: centre + size / 2,
});
/** The hero seat at `heroTop` and the band seat with its centre at `band`. */
const home = (heroTop: number, band: number) => [
  { place: 'hero', top: heroTop, bottom: heroTop + 100 } as const,
  seat('band', band),
];

describe('chooseSeat', () => {
  it('puts Hum in the corner when the page has no seat of its own', () => {
    for (const place of ['corner', 'page'] as const)
      for (const y of [0, 500, 5000]) expect(chooseSeat(place, [], view(y))).toBe('corner');
  });

  describe('a page with one seat', () => {
    const page = (centre: number) => [seat('page', centre)];
    it('leaves for the corner when the seat is above 130 px from the top, and stays out until 190 px', () => {
      expect(chooseSeat('page', page(130), view(900))).toBe('page');
      expect(chooseSeat('page', page(129), view(900))).toBe('corner');
      expect(chooseSeat('corner', page(189), view(900))).toBe('corner');
      expect(chooseSeat('corner', page(190), view(900))).toBe('page');
    });
    it('keeps Hum in the seat when it is far below, and when the page is not scrolled', () => {
      expect(chooseSeat('page', page(2000), view(0))).toBe('page');
      expect(chooseSeat('page', page(400), view(300))).toBe('page');
    });
    it('does not go anywhere else: one seat and the corner', () => {
      for (const centre of [-500, 0, 129, 400, 1500])
        expect(['page', 'corner']).toContain(chooseSeat('page', page(centre), view(500)));
    });
  });

  describe('home: hero, band, corner', () => {
    it('leaves the hero only after the visitor has scrolled', () => {
      expect(chooseSeat('hero', home(100, 500), view(0))).toBe('hero');
      expect(chooseSeat('hero', home(100, 500), view(16))).toBe('hero');
      expect(chooseSeat('hero', home(100, 500), view(17))).toBe('band');
    });
    it('goes down to the band when its seat is 60 px clear of the bottom of the screen', () => {
      expect(chooseSeat('hero', home(100, VH - 61), view(300))).toBe('band');
      expect(chooseSeat('hero', home(100, VH - 60), view(300))).toBe('hero');
    });
    it('goes down early when Hum is about to slide under the header', () => {
      // The hero seat is within 28 px of the header, and the band is a little below the screen.
      expect(chooseSeat('hero', home(91, VH + 29), view(300))).toBe('band');
      expect(chooseSeat('hero', home(92, VH + 29), view(300))).toBe('hero');
      expect(chooseSeat('hero', home(91, VH + 30), view(300))).toBe('hero');
    });
    it('goes back up when the band is more than 60 px below the screen, or the visitor is at the top', () => {
      expect(chooseSeat('band', home(-200, VH + 60), view(300))).toBe('band');
      expect(chooseSeat('band', home(-200, VH + 61), view(300))).toBe('hero');
      expect(chooseSeat('band', home(-200, 500), view(5))).toBe('hero');
      expect(chooseSeat('band', home(-200, 500), view(6))).toBe('band');
    });
    it('goes back up once the hero seat is clear of the header and the band is nearly out of reach', () => {
      expect(chooseSeat('band', home(135, VH - 9), view(300))).toBe('hero');
      expect(chooseSeat('band', home(134, VH - 9), view(300))).toBe('band');
      expect(chooseSeat('band', home(135, VH - 10), view(300))).toBe('band');
    });
    it('leaves the band for the corner under the header, with the same two edges as a page seat', () => {
      expect(chooseSeat('band', home(-900, 130), view(2000))).toBe('band');
      expect(chooseSeat('band', home(-900, 129), view(2000))).toBe('corner');
      expect(chooseSeat('corner', home(-900, 189), view(2000))).toBe('corner');
      expect(chooseSeat('corner', home(-900, 190), view(2000))).toBe('band');
    });
    it('returns from the corner to the hero when the page is scrolled back to the top', () => {
      expect(chooseSeat('corner', home(100, 500), view(0))).toBe('hero');
      expect(chooseSeat('corner', home(-300, 500), view(700))).toBe('band');
    });
    it('has no gap: wherever it goes from, the same scroll position gives one answer after a hop', () => {
      for (let y = 0; y < 3000; y += 7) {
        // A page of 1000 px of hero, the band at 1400 and 1000 px after it, scrolled by y.
        const seats = home(-y + 100, 1400 - y);
        for (const from of ['hero', 'band', 'corner'] as Place[]) {
          const there = chooseSeat(from, seats, view(y));
          expect(chooseSeat(there, seats, view(y)), `${from} at ${y}`).toBe(there);
        }
      }
    });
  });

  describe('after the back-to-top button', () => {
    it('waits in the corner until the first seat is in view, then goes straight to it', () => {
      // The seat is below the header (top over 56) and wholly on the screen (bottom under its height).
      expect(chooseSeat('corner', home(40, 900), view(1200), true)).toBe('corner');
      expect(chooseSeat('corner', home(56, 900), view(1200), true)).toBe('corner');
      expect(chooseSeat('corner', home(57, 900), view(1200), true)).toBe('hero');
      expect(chooseSeat('corner', home(699, 2000), view(1200), true)).toBe('hero');
      expect(chooseSeat('corner', home(700, 2000), view(1200), true)).toBe('corner');
      // Or the page is at the very top, whatever the seat says.
      expect(chooseSeat('corner', home(-500, 900), view(2), true)).toBe('corner');
      expect(chooseSeat('corner', home(-500, 900), view(1), true)).toBe('hero');
    });
  });
});

/** The vertical offset of each frame of a travel; `none` is the seat itself. */
const rises = (frames: Keyframe[]) =>
  frames.map((k) =>
    k.transform === 'none'
      ? 0
      : Number(/translate\([^,]+,(-?[\d.]+)px/.exec(String(k.transform))?.[1]),
  );

describe('hopKeyframes', () => {
  const hop = hopKeyframes(300, -400, 0.5, true, 200, false);

  it('starts where Hum was and ends in the seat', () => {
    expect(hop.move[0]).toEqual({
      transform: 'translate(-300.0px,400.0px) scale(0.500)',
      offset: 0,
    });
    expect(hop.move.at(-1)).toEqual({ transform: 'none', offset: 1 });
    expect(hop.body[0]?.transform).toBe('none');
    expect(hop.body.at(-1)).toMatchObject({ transform: 'none', offset: 1 });
  });
  it('goes through the seat at touchdown, and rises first', () => {
    const touchdown = hop.land / hop.total;
    const at = hop.move.find((k) => Math.abs((k.offset ?? 0) - touchdown) < 1e-9);
    expect(at?.transform).toBe('translate(0.0px,0.0px) scale(1.000)');
    expect(hop.land).toBeLessThan(hop.total);
    // The peak is above the start: the path first goes up (negative y), by at most the room it has.
    const ys = rises(hop.move);
    expect(Math.min(...ys.slice(1, -1)) - ys[0]!).toBeLessThan(0);
  });
  it('is a valid animation: offsets rise from 0 to 1, in both layers', () => {
    for (const frames of [hop.move, hop.body]) {
      const offsets = frames.map((k) => k.offset as number);
      expect(offsets[0]).toBe(0);
      expect(offsets.at(-1)).toBe(1);
      for (let i = 1; i < offsets.length; i++)
        expect(offsets[i]).toBeGreaterThanOrEqual(offsets[i - 1]!);
    }
  });
  it('crouches before it jumps from a seat only, and drops without a peak under the header', () => {
    const cold = hopKeyframes(300, -400, 0.5, false, 200, false);
    expect(hop.total).toBe(cold.total + 170);
    expect(hop.body.some((k) => k.transform === 'scale(1.2,.74)')).toBe(true);
    expect(cold.body.some((k) => k.transform === 'scale(1.2,.74)')).toBe(false);
    const drop = hopKeyframes(0, 300, 1, false, 0, true);
    const ys = rises(drop.move);
    // Falling out from under the header never goes above where it began.
    expect(Math.min(...ys.slice(1))).toBeGreaterThanOrEqual(ys[0]! - 0.1);
  });
  it('stays within the room above: no peak higher than the room, and never below 14 px', () => {
    const peak = (room: number) => {
      const frames = hopKeyframes(0, 0, 1, false, room, false).move;
      return -Math.min(...rises(frames));
    };
    expect(peak(30)).toBeLessThanOrEqual(30 + 1);
    expect(peak(0)).toBeLessThanOrEqual(15);
    expect(peak(1000)).toBeLessThanOrEqual(96 + 1);
    expect(peak(1000)).toBeGreaterThan(40);
  });
});

describe('hopKeyframes: the path as numbers', () => {
  it('is the travel of the animation, point by point, and ends in the seat', () => {
    for (const ground of [true, false]) {
      const hop = hopKeyframes(300, -400, 0.5, ground, 200, false);
      const parsed = hop.move
        .filter((k) => k.transform !== 'none')
        .map((k) =>
          /translate\((-?[\d.]+)px,(-?[\d.]+)px\) scale\(([\d.]+)\)/.exec(String(k.transform)),
        )
        .map((m) => ({ x: Number(m![1]), y: Number(m![2]), s: Number(m![3]) }));
      expect(hop.path).toHaveLength(parsed.length);
      for (const [i, step] of hop.path.entries()) {
        expect(step.x).toBeCloseTo(parsed[i]!.x, 0);
        expect(step.y).toBeCloseTo(parsed[i]!.y, 0);
        expect(step.s).toBeCloseTo(parsed[i]!.s, 2);
      }
      expect(hop.path[0]).toEqual({ x: -300, y: 400, s: 0.5 });
      expect(hop.path.at(-1)!.x).toBeCloseTo(0, 6);
      expect(hop.path.at(-1)!.y).toBeCloseTo(0, 6);
      expect(hop.path.at(-1)!.s).toBeCloseTo(1, 6);
    }
  });
});

// Hum never covers a focused control (requirement R18, spec step 1.8). Numbers are px on a screen 1200 wide:
// the seat is 96 px square, Hum flew in from up and to the right.
describe('flightFor', () => {
  const to: Box = { left: 600, top: 400, right: 696, bottom: 496 };
  const hop = hopKeyframes(-400, 250, 1, true, 200, false);
  const boxes = humBoxes(to, hop.path);
  /** A box of `size` px around the point (x, y). */
  const at = (x: number, y: number, size = 40): Box => ({
    left: x - size / 2,
    top: y - size / 2,
    right: x + size / 2,
    bottom: y + size / 2,
  });
  const centre = (box: Box) => at((box.left + box.right) / 2, (box.top + box.bottom) / 2);
  const focus = (box: Box, own = false): Focus => ({ box, own });
  const fly = (f: Focus | null, seat: Place = 'band') => flightFor(f, seat, to, hop.path);

  it('hops when nothing has the focus', () => {
    expect(fly(null)).toBe('hop');
    expect(fly(null, 'corner')).toBe('hop');
  });
  it('hops when the focus is away from the path and from the seat', () => {
    for (const box of [at(100, 700), at(1100, 700), at(300, 60), at(648, 700)])
      expect(fly(focus(box))).toBe('hop');
  });

  describe('under the path', () => {
    it('does not fly over a focused element: it changes seats at once, whatever the seat', () => {
      // The middle of the flight, and each point of it.
      for (const box of boxes.slice(1, -2)) {
        expect(fly(focus(centre(box)))).toBe('jump');
        expect(fly(focus(centre(box)), 'corner')).toBe('jump');
        expect(fly(focus(centre(box)), 'hero')).toBe('jump');
      }
    });
    it('also under the start, where Hum was', () => {
      expect(fly(focus(centre(boxes[0]!)))).toBe('jump');
    });
    it('notices a small element between two points of the path', () => {
      // A long, fast hop: the steps are far apart, and the element is in none of the boxes of the points.
      const far = [
        { x: -600, y: 0, s: 1 },
        { x: 0, y: 0, s: 1 },
      ];
      const middle = at(648 - 300, 448, 10);
      expect(overlaps(middle, humBoxes(to, far)[0]!)).toBe(false);
      expect(overlaps(middle, humBoxes(to, far)[1]!)).toBe(false);
      expect(flightFor(focus(middle), 'band', to, far)).toBe('jump');
    });
    it('allows for the squash and stretch of the jump: Hum is judged 30% larger than its seat', () => {
      const end = humBoxes(to, [{ x: 0, y: 0, s: 1 }])[0]!;
      const grow = (end.right - end.left - 96) / 2;
      expect(grow).toBeCloseTo(14.4, 6);
      // An element `distance` px above the seat: on it (a landing on it is `stay`), within the ring of its
      // focus (`stay`), within the stretch of Hum (the landing is without a flight), and clear of all that.
      const above = (distance: number) =>
        flightFor(
          focus({ left: 620, right: 680, top: to.top - distance - 10, bottom: to.top - distance }),
          'band',
          to,
          [{ x: 0, y: 0, s: 1 }],
        );
      expect(above(-20)).toBe('stay');
      expect(above(RING - 1)).toBe('stay');
      expect(above(RING + 1)).toBe('jump');
      expect(above(grow + RING - 1)).toBe('jump');
      expect(above(grow + RING + 1)).toBe('hop');
    });
    it('with no path only the landing is judged', () => {
      expect(flightFor(focus(centre(boxes[8]!)), 'band', to, [])).toBe('hop');
    });
  });

  describe('under the landing', () => {
    it('does not take a content seat that lies on the focused element', () => {
      for (const seat of ['hero', 'band', 'page'] as const)
        expect(fly(focus(at(648, 448)), seat)).toBe('stay');
      // Also when it only touches the seat: the focus ring is in the way.
      expect(fly(focus({ ...at(0, 0), left: 696, right: 740, top: 420, bottom: 460 }))).toBe(
        'stay',
      );
    });
    it('keeps the room of the focus ring', () => {
      const beside = (gap: number): Box => ({
        left: to.left - gap - 40,
        right: to.left - gap,
        top: 430,
        bottom: 470,
      });
      expect(fly(focus(beside(RING - 1)), 'page')).toBe('stay');
      // Past the ring it is the squash of the landing that would reach it: no flight, but Hum lands.
      expect(fly(focus(beside(RING + 1)), 'page')).toBe('jump');
      expect(fly(focus(beside(40)), 'page')).toBe('hop');
    });
    it('goes to the corner without a flight: the button steps aside when it would cover the focus', () => {
      expect(fly(focus(at(648, 448)), 'corner')).toBe('jump');
    });
  });

  describe('the back-to-top button itself', () => {
    it('hops from it and back to it: Hum is the face of that button', () => {
      expect(fly(focus(at(648, 448), true), 'corner')).toBe('hop');
      expect(fly(focus(centre(boxes[0]!), true), 'band')).toBe('hop');
      expect(fly(focus(centre(boxes[8]!), true), 'hero')).toBe('hop');
    });
  });
});

describe('the seats in the markup', () => {
  const ids = Object.values(SEAT_IDS);

  it('has a page seat with the one Hum in it, hidden from assistive technology, without style', () => {
    const html = renderToStaticMarkup(h(PageSeat, { state: 'done' }));
    expect(html.match(/id="page-seat"/g)).toHaveLength(1);
    expect(html.match(/class="hum"/g)).toHaveLength(1);
    expect(html).toMatch(/^<div id="page-seat" class="hum-seat" aria-hidden="true">/);
    expect(html).toContain('data-state="done"');
    expect(html).not.toMatch(/\sstyle=/);
  });

  it('has four distinct seat ids', () => {
    expect(new Set(ids).size).toBe(4);
    expect(ids.sort()).toEqual(['band-seat', 'corner-seat', 'mascot-slot', 'page-seat']);
  });

  const render = (cornerSeat?: React.ReactNode) =>
    renderToStaticMarkup(h(Footer, { locale: 'en', page: 'legal', columns: footer, cornerSeat }));

  it('leaves the corner seat empty unless the page puts Hum there', () => {
    expect(render()).toContain(
      '<div id="corner-seat" class="corner-seat" aria-hidden="true"></div>',
    );
    expect(render().match(/class="hum"/g)).toBeNull();
  });

  it('renders Hum in the corner for a page without another seat, still, in the pose of the corner', () => {
    const html = render(h(CornerHum, {}));
    expect(html).toMatch(
      /<div id="corner-seat" class="corner-seat" aria-hidden="true"><div class="hum" aria-hidden="true">/,
    );
    expect(html.match(/class="hum"/g)).toHaveLength(1);
    expect(html).toContain('data-state="idle"');
    expect(html).not.toMatch(/\sstyle=/);
    expect(html).not.toContain('data-live');
  });
});
