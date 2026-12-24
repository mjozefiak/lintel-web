import type { HubCopy } from '../../copy';

export const vsHub: HubCopy = {
  meta: {
    title: 'Porównaj Lintela',
    description: 'Lintel obok innych aplikacji, ze źródłem i datą sprawdzenia każdego faktu.',
  },
  title: 'Porównaj Lintela',
  answer: 'Zestawienie z innymi aplikacjami, z datą sprawdzenia każdego faktu.',
  method: {
    title: 'Jak sprawdzamy fakty',
    points: [
      'Fakty o innych aplikacjach bierzemy z ich oficjalnych stron.',
      'Każdy fakt ma źródło i datę sprawdzenia.',
      'Po 90 dniach dostajemy przypomnienie, żeby sprawdzić go ponownie.',
      'Czego nie możemy potwierdzić, tego nie ma w tabeli.',
    ],
  },
  lists: { vs: 'Jeden na jeden', alternatives: 'Alternatywy', best: 'Najlepsze na Maca' },
  faq: ['free', 'compare-bot', 'models-cloud', 'mac'],
};
