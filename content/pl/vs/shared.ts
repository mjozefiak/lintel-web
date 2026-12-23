import type { CompareCopy } from '../../copy';

export const compare: CompareCopy = {
  table: {
    title: 'Obok siebie',
    topic: 'Temat',
    source: 'Źródło',
    rows: {
      processing: {
        label: 'Przetwarzanie',
        lintel: 'Domyślnie na Twoim Macu. Możesz wybrać model w chmurze.',
      },
      storage: { label: 'Gdzie są notatki', lintel: 'Na Twoim Macu, zaszyfrowane.' },
      audio: { label: 'Dźwięk spotkań', lintel: 'Zaszyfrowany. Domyślnie znika po transkrypcji.' },
      bot: { label: 'Bot na spotkaniu', lintel: 'Do rozmowy nie dołącza bot.' },
      dictation: { label: 'Dyktowanie', lintel: 'Mowa rozpoznawana na Twoim Macu.' },
      platforms: { label: 'Urządzenia', lintel: 'Mac z Apple silicon, macOS 26 lub nowszy.' },
      price: { label: 'Cena', lintel: 'Za darmo.' },
      licence: { label: 'Licencja', lintel: 'MIT, otwarty kod.' },
      polish: { label: 'Język polski', lintel: 'Rozpoznaje polski w spotkaniach.' },
      account: { label: 'Konto', lintel: 'Bez konta.' },
    },
  },
  sources: { title: 'Źródła', checked: 'sprawdzone' },
  related: 'Inne porównania',
  all: 'Wszystkie porównania',
};
