import type { ModelsCopy } from '../en/models';

/** Strona Modele (krok 2.5). `demo` to napisy wyboru modelu i makiety ustawień, także dla home (D6). */
export const models: ModelsCopy = {
  meta: {
    title: 'Modele i ich trasy | Lintel',
    description: 'Zobacz modele w planach i sprawdź, co znaczą plakietki tras.',
  },
  title: 'Modele',
  answer:
    'Lokalnie, dopóki nie wybierzesz inaczej. Wolisz model w chmurze? Dostanie tekst, nigdy dźwięk.',
  browse: 'Przejrzyj modele według trasy. Sprawdź, co jest w planach.',
  steps: [
    { text: 'Wybierz grupę modeli.' },
    { text: 'Sprawdź plakietkę przy nazwie.' },
    { text: 'Odczytaj opis trasy w legendzie.' },
  ],
  routes: {
    title: 'Co oznaczają plakietki?',
    native: 'Bezpośrednio w Lintelu.',
    endpoint: 'Przez adres usługi.',
    coming: 'Na liście planowanych pozycji.',
  },
  followUps: 'Lokalne akcje po spotkaniu wymagają {memory} pamięci.',
  leavesCloud: 'Model w chmurze, jeśli go wybierzesz, dostanie tekst, nigdy dźwięk.',
  faq: [
    'models-choose',
    'models-cloud',
    'meeting-notes-encrypted',
    'dictations-encrypted',
    'mac',
    'free',
  ],
  demo: {
    legend: 'Notatki pisze',
    groups: {
      mac: { title: 'Na tym Macu', note: 'Transkrypt zostaje tutaj' },
      acc: { title: 'Twoje konto lub klucz API', note: 'Tylko gdy tak wybierzesz' },
      own: { title: 'Dowolny endpoint zgodny z OpenAI', note: 'Adres podajesz Ty' },
    },
    about: {
      'writer-llama-cpp': 'Wbudowany. Pobiera się i działa na tym Macu.',
      'writer-ollama': 'Lokalne modele, których już używasz.',
      'writer-lm-studio': 'Modele, które masz w LM Studio.',
      'writer-mlx': 'Modele przygotowane dla Apple silicon.',
      'writer-claude':
        'Przez własne konto Claude w zalogowanym programie claude albo z kluczem API Anthropic.',
      'writer-chatgpt': 'Z kluczem API OpenAI albo planem ChatGPT Plus lub Pro.',
      'writer-openrouter':
        'Z własnym kluczem API. Przekazuje tekst dalej firmie od wybranego modelu.',
      'writer-opencode': 'Przez Twoją konfigurację OpenCode.',
      'writer-endpoint': 'Twój serwer albo dowolna usługa z tym API. Podaj adres i swój klucz.',
    },
    keys: 'Gemini, Groq, Mistral i Grok łączysz własnym kluczem API.',
    window: 'Ustawienia · Spotkania',
    notesLabel: 'Notatki pisze',
    tidyLabel: 'Dyktowanie porządkuje',
    tidyHelp: 'Na poziomie Standardowym',
    builtin: 'Wbudowany model',
    endpoint: 'Twój endpoint',
    where: {
      local: 'Transkrypt zostaje na tym Macu. Model działa tutaj.',
      own: 'Transkrypt trafia tylko pod adres, który podasz. Jeśli to adres na tym Macu, zostaje tutaj.',
      to: {
        'writer-claude':
          'Transkrypt trafia do Claude’a przez konto albo klucz API, który wybierzesz.',
        'writer-chatgpt':
          'Transkrypt trafia do OpenAI przez konto albo klucz API, który wybierzesz.',
        'writer-gemini': 'Transkrypt trafia do Google przez klucz API, który podasz.',
        'writer-groq': 'Transkrypt trafia do firmy Groq przez klucz API, który podasz.',
        'writer-openrouter':
          'Transkrypt trafia do OpenRoutera, a on przekazuje go firmie od wybranego modelu.',
        'writer-mistral': 'Transkrypt trafia do firmy Mistral przez klucz API, który podasz.',
        'writer-grok': 'Transkrypt trafia do xAI przez klucz API, który podasz.',
      },
    },
    skip: 'Pomiń',
    replay: 'Powtórz',
  },
};
