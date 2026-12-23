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
      platforms: {
        label: 'Urządzenia',
        lintel: 'Mac z Apple silicon, macOS 26 lub nowszy. Nie ma wersji na Windows ani telefon.',
      },
      actions: {
        label: 'Dalsze kroki',
        lintel: 'Przygotowuje mail, zaproszenie i zgłoszenie. Ty zatwierdzasz.',
      },
      price: { label: 'Cena', lintel: 'Za darmo.' },
      licence: { label: 'Licencja', lintel: 'MIT, otwarty kod.' },
      polish: { label: 'Język polski', lintel: 'Rozpoznaje polski w spotkaniach.' },
      account: { label: 'Konto', lintel: 'Bez konta.' },
    },
  },
  why: {
    title: 'Dlaczego Lintel',
    items: [
      { title: 'Na Twoim Macu', text: 'Domyślnie transkrypcja i notatki powstają na Twoim Macu.' },
      { title: 'Bez konta', text: 'Używasz Lintela bez rejestracji i logowania.' },
      { title: 'Bez bota', text: 'Lintel nagrywa na Twoim Macu, bez bota w rozmowie.' },
      { title: 'Za darmo', text: 'Lintel nic nie kosztuje, nie ma też subskrypcji.' },
      { title: 'Otwarty kod', text: 'Kod na licencji MIT każdy może przeczytać i zmienić.' },
      { title: 'Po polsku', text: 'Rozpoznaje polski w spotkaniach na Twoim Macu.' },
    ],
  },
  sources: { title: 'Źródła', checked: 'sprawdzone' },
  related: 'Inne porównania',
  all: 'Wszystkie porównania',
};
