import { en } from '@/content/en';
import { pl } from '@/content/pl';
import type { Messages } from '@/content/messages';
import { locales, type Locale } from '@/content/pages';

export { locales, type Locale };
export const defaultLocale: Locale = 'en';

const catalog: Record<Locale, Messages> = { en, pl };

export function getMessages(locale: Locale): Messages {
  return catalog[locale];
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'pl' : 'en';
}
