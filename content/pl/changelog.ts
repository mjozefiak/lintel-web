import type { ChangelogCopy } from '../en/changelog';

/** Strona Lista zmian (krok 3.3). Zasady tekstów: `content/en/changelog.ts`. */
export const changelog: ChangelogCopy = {
  meta: {
    title: 'Lista zmian Lintela',
    description: 'Co nowego w każdej wersji Lintela na Maca.',
  },
  name: 'Lista zmian',
  title: 'Lista zmian',
  lead: 'Co nowego w każdej wersji.',
  summaries: {
    '0.1.0-beta.4': [
      'Limity historii dyktowania działają też, gdy historia jest wyłączona.',
      'Historię dyktowania wyczyścisz także po jej wyłączeniu.',
      'Wyszukiwanie nie gubi już plików po przerwanym skanowaniu.',
      'Pliki dodane tuż przed startem Lintela są teraz w wyszukiwaniu.',
      'Notatki ze spotkania mówią, ile punktów Lintel pominął po sprawdzeniu.',
      'Skasowana notatka nie zostaje już na ekranie.',
    ],
    '0.1.0-beta.3': [
      'Lintel rozpoznaje rozmówców także w długich spotkaniach, do 3 godzin.',
      'Gdy zamkniesz Lintela podczas nagrywania, dźwięk spotkania zostaje zapisany.',
      'Escape przy starcie dyktowania zostawia mikrofon wyłączony.',
      'Cofnięcie zmiany w notatce jest teraz zapisywane.',
      'Strony Ustawień przełączysz też przez VoiceOver i Sterowanie głosem.',
      'Lintel dokładniej wyjaśnia, co dostaje Anthropic, gdy wybierzesz Claude.',
    ],
    '0.1.0-beta.2': [
      'Każde spotkanie ma zakładkę na Twoje własne notatki.',
      'Notatki ze spotkań dzielą się na tematy, decyzje i następne kroki.',
      'Przy włączonych notatkach Lintel może podpisać rozmówców imionami z rozmowy.',
      'Lintel sam rozpoznaje język spotkania.',
      'Notatki są pogrupowane według dni, z podglądem obok listy.',
      'Po włączeniu lekkie porządkowanie usuwa z dyktowania „yyy” i „eee”.',
    ],
    '0.1.0-beta.1': [
      'Jeden skrót otwiera panel do wyszukiwania i uruchamiania aplikacji.',
      'W tym samym panelu znajdziesz pliki po nazwie.',
      'Z historii schowka wkleisz ponownie to, co już wcześniej skopiowano.',
      'Po włączeniu dyktowania mówisz, a tekst trafia tam, gdzie piszesz.',
      'Po włączeniu Spotkań nagrasz siebie i innych, z podziałem na rozmówców.',
      'Notatki ze spotkania może napisać model na Twoim Macu.',
    ],
  },
  notes: 'Pełny opis wydania',
  empty: 'Opisy zmian pojawią się tutaj po następnym wydaniu.',
  releases: 'Wszystkie wydania',
  faq: [],
};
