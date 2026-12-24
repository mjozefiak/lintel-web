import { describe, expect, it } from 'vitest';
import { keepShortWords } from '@/lib/typography';

describe('keepShortWords', () => {
  it('ties a word of one letter to the word after it', () => {
    expect(keepShortWords('Od rozmowy do kliknięcia w czterech krokach')).toBe(
      'Od rozmowy do kliknięcia w\u00a0czterech krokach',
    );
    expect(keepShortWords('A i w domu')).toBe('A\u00a0i\u00a0w\u00a0domu');
    expect(keepShortWords('From a call to a click')).toBe('From a\u00a0call to a\u00a0click');
  });

  it('leaves longer words and the last letter of one alone', () => {
    expect(keepShortWords('Co opuszcza Maca')).toBe('Co opuszcza Maca');
    expect(keepShortWords('Plan B')).toBe('Plan B');
    expect(keepShortWords('Dla nas to jedno')).toBe('Dla nas to jedno');
  });
});
