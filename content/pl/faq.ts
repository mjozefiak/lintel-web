import type { faq as en } from '../en/faq';

/** Strona z pytaniami (krok 3.7). Pytania i odpowiedzi są w `content/pl/answers.ts`. */
export const faq: typeof en = {
  meta: {
    title: 'Pytania o Lintela: cena, Mac, prywatność',
    description:
      'Odpowiedzi o Lintelu: cena i licencja, obsługiwane komputery Mac, spotkania, prywatność, modele i aplikacje.',
  },
  title: 'Pytania i odpowiedzi',
  lead: 'Krótko o cenie, komputerach Mac, spotkaniach, prywatności, modelach i aplikacjach.',
  groups: {
    price: 'Cena i licencja',
    macs: 'Komputery Mac',
    meetings: 'Spotkania',
    privacy: 'Prywatność',
    apps: 'Modele i aplikacje',
  },
};
