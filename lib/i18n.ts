import { en } from '@/content/en';
import { pl } from '@/content/pl';
import type { Messages } from '@/content/messages';

export const locales = ['en', 'pl'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

const catalog: Record<Locale, Messages> = { en, pl };

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function getMessages(locale: Locale): Messages {
  return catalog[locale];
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'pl' : 'en';
}
