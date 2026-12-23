/**
 * The Models page (step 2.5). `demo` holds the texts of the model picker and the settings picture, which
 * home shows too (D6). The product names and route badges are not here: they come from `content/catalog.ts`.
 */
export const models = {
  meta: {
    title: 'Models and Their Routes | Lintel',
    description: 'See which models are planned and what the route badges mean.',
  },
  title: 'Models',
  answer:
    'Local until you choose otherwise. Prefer a cloud model? It gets the text, never the audio.',
  browse: 'Browse models by route. See what’s planned.',
  steps: [
    { text: 'Choose a model group.' },
    { text: 'Check the badge next to the name.' },
    { text: 'Look up the route in the badge guide.' },
  ],
  routes: {
    title: 'What the badges mean',
    native: 'Directly in Lintel.',
    endpoint: 'Through the service’s URL.',
    coming: 'On the list of planned options.',
  },
  /** Under the picker, on this page only. `{memory}` is the fact `local-follow-up-memory`. */
  followUps: 'Local follow-ups require {memory} of memory.',
  /** What a cloud account or key receives. The other two groups repeat the lines of the picture. */
  leavesCloud: 'A cloud model, if you choose one, gets the text, never the audio.',
  faq: [
    'models-choose',
    'models-cloud',
    'meeting-notes-encrypted',
    'dictations-encrypted',
    'mac',
    'free',
  ],
  demo: {
    legend: 'Notes are written by',
    groups: {
      mac: { title: 'On this Mac', note: 'The transcript stays here' },
      acc: { title: 'Your account or API key', note: 'Only when you choose it' },
      own: { title: 'Any OpenAI-compatible endpoint', note: 'You set the address' },
    },
    /** By product id; the same words as `description` in the catalogue (checked by a test). */
    about: {
      'writer-llama-cpp': 'Built in. Downloads and runs on this Mac.',
      'writer-ollama': 'The local models you already run.',
      'writer-lm-studio': 'The models you keep in LM Studio.',
      'writer-mlx': 'Models made for Apple silicon.',
      'writer-claude':
        'Through your own Claude account in the signed-in claude CLI, or with an Anthropic API key.',
      'writer-chatgpt': 'With an OpenAI API key, or a ChatGPT Plus or Pro plan.',
      'writer-openrouter':
        'With your own API key. It passes the text on to the chosen model’s company.',
      'writer-opencode': 'Through your own OpenCode setup.',
      'writer-endpoint':
        'Your own server, or any service with this API. Add its address and your key.',
    },
    /** Under the account group: the providers whose cards say nothing of their own. */
    keys: 'Gemini, Groq, Mistral and Grok take your own API key.',
    window: 'Settings · Meetings',
    notesLabel: 'Notes are written by',
    tidyLabel: 'Tidy up dictation with',
    tidyHelp: 'Standard level',
    builtin: 'Built-in model',
    endpoint: 'Your endpoint',
    where: {
      local: 'The transcript stays on this Mac. The model runs here.',
      own: 'The transcript goes only to the address you set, because you chose it. If that is on this Mac, it stays here.',
      /** By product id, for each model that a company runs: whole sentences, so that each name is in the right case. */
      to: {
        'writer-claude': 'The transcript goes to Claude through the account or API key you chose.',
        'writer-chatgpt': 'The transcript goes to OpenAI through the account or API key you chose.',
        'writer-gemini': 'The transcript goes to Google through the API key you add.',
        'writer-groq': 'The transcript goes to Groq through the API key you add.',
        'writer-openrouter':
          'The transcript goes to OpenRouter, which passes it on to the chosen model’s company.',
        'writer-mistral': 'The transcript goes to Mistral through the API key you add.',
        'writer-grok': 'The transcript goes to xAI through the API key you add.',
      },
    },
    skip: 'Skip',
    replay: 'Replay',
  },
};

export type ModelsCopy = typeof models;
