import { mayMove } from '@/lib/visible';
import type { Card } from './story';

/**
 * The pointer and the travelling chip of the story. They move with the Web Animations API, on
 * `transform` and `opacity` only, so no element ever gets a `style` attribute (ADR 0008). Where
 * nothing may move they do nothing.
 */
export function storyMotion(root: Element) {
  const running = new Set<Animation>();
  let pointer: { x: number; y: number; animation: Animation } | null = null;

  const find = <T extends Element = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector);

  /** Where `node` is, seen from the top left corner of the window of the demo. */
  const place = (node: Element) => {
    const box = find('.hero-win')!.getBoundingClientRect();
    const at = node.getBoundingClientRect();
    return { x: at.left - box.left, y: at.top - box.top, width: at.width, height: at.height };
  };
  const at = (x: number, y: number) => `translate(${x}px, ${y}px)`;

  const play = (node: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    const animation = node.animate(frames, options);
    running.add(animation);
    return animation;
  };

  return {
    /** Moves the pointer to a button. */
    point(card: Card, button: 'approve' | 'undo') {
      const target = find(`[data-card="${card}"] .hero-${button}`);
      const node = find('.hero-ptr');
      if (!target || !node || !mayMove()) return;
      const spot = place(target);
      const to = { x: spot.x + spot.width * 0.55, y: spot.y + spot.height * 0.6 };
      const from = pointer ?? { x: to.x + 48, y: to.y + 64 };
      const animation = play(
        node,
        [
          { transform: at(from.x, from.y), opacity: pointer ? 1 : 0 },
          { transform: at(to.x, to.y), opacity: 1 },
        ],
        { duration: 450, easing: 'cubic-bezier(.3, .7, .2, 1)', fill: 'forwards' },
      );
      pointer?.animation.cancel();
      pointer = { ...to, animation };
    },

    /** The press of the pointer. */
    click() {
      const arrow = find<SVGElement>('.hero-ptr svg');
      if (!arrow || !mayMove()) return;
      play(
        arrow,
        [{ transform: 'scale(1)' }, { transform: 'scale(.8)' }, { transform: 'scale(1)' }],
        { duration: 220 },
      );
    },

    /** A chip that travels from the sentence to its card. */
    fly(card: Card, label: string) {
      const line = find(`[data-line="${card}"] .hero-said`);
      const to = find(`[data-card="${card}"]`);
      const chip = find('.hero-fly');
      if (!line || !to || !chip || !mayMove()) return;
      chip.textContent = label;
      const from = place(line);
      const end = place(to);
      const start = at(from.x, from.y - 4);
      const goal = at(end.x + end.width - chip.offsetWidth - 16, end.y + 12);
      play(
        chip,
        [
          { transform: start, opacity: 0 },
          { transform: start, opacity: 1, offset: 0.15 },
          { transform: goal, opacity: 1, offset: 0.85 },
          { transform: goal, opacity: 0 },
        ],
        { duration: 800, easing: 'ease-in-out' },
      );
    },

    cancel() {
      for (const animation of running) animation.cancel();
      running.clear();
      pointer = null;
    },
  };
}

export type StoryMotion = ReturnType<typeof storyMotion>;
