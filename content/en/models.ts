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
      'writer-chatgpt': 'With your own OpenAI API key through your endpoint.',
      'writer-opencode': 'Through your own OpenCode setup.',
      'writer-gemini': 'With your own Gemini API key through your endpoint.',
      'writer-endpoint':
        'Your own server, or any service with this API. Add its address and your key.',
    },
    window: 'Settings · Meetings',
    notesLabel: 'Notes are written by',
    tidyLabel: 'Tidy up dictation with',
    tidyHelp: 'Standard level',
    builtin: 'Built-in model',
    endpoint: 'Your endpoint',
    where: {
      local: 'The transcript stays on this Mac. The model runs here.',
      cloud: 'The transcript goes to {model} through the account or API key you chose.',
      own: 'The transcript goes only to the address you set, because you chose it. If that is on this Mac, it stays here.',
    },
    /** The one model of the picture whose `where` line names it, in the form that the sentence needs. */
    cloudModel: 'Claude',
    skip: 'Skip',
    replay: 'Replay',
  },
};

export type ModelsCopy = typeof models;
