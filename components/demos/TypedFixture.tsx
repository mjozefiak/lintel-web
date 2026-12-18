'use client';

import { useEffect, useRef } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { playInView, type Beat } from '@/lib/sequence';
import { SplitText } from './SplitText';

/**
 * Only for the test pages: the smallest demo that uses the start order, the sequence helper and
 * `SplitText` together. It types its text once when it comes into view.
 */
export function TypedFixture({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const characters = [...box.querySelectorAll('.c')];
    const beats = (): Beat[] => [
      [0, () => characters.forEach((c) => c.classList.add('h'))],
      ...characters.map((c): Beat => [60, () => c.classList.remove('h')]),
    ];
    let stop = () => {};
    const withdraw = startInOrder('demos', () => {
      stop = playInView(box, beats);
    });
    return () => {
      withdraw();
      stop();
    };
  }, []);
  return (
    <p ref={ref} data-testid="typed">
      <SplitText text={text} />
    </p>
  );
}
