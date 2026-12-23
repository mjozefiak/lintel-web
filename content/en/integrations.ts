/**
 * The Integrations page (step 2.6). `demo` holds the texts of the moving strip, the name cards and the
 * connect picture, which home shows too (D6). The product names and route badges are not here: they come
 * from `content/catalog.ts`.
 */
export const integrations = {
  meta: {
    title: 'Integrations and Automations | Lintel',
    description: 'See planned integrations and automations. Find out what each route badge means.',
  },
  title: 'Integrations',
  answer: 'Explore planned connections. The badges next to each name describe its route.',
  steps: [
    { text: 'Find a name in the list.' },
    { text: 'Check the badge next to it.' },
    { text: 'Look up the route in the badge guide.' },
  ],
  routes: {
    title: 'What the badges mean',
    native: 'Directly in Lintel.',
    zapier: 'An action set up in Zapier.',
    webhook: 'Through an automation URL.',
    coming: 'On the list of planned options.',
  },
  trademarks: 'Trademarks',
  faq: ['meeting-notes-encrypted', 'license', 'mac', 'free'],
  demo: {
    /** The call apps: Lintel records a call, it does not integrate with the app. */
    calls: 'Records your calls',
    followups: 'Your follow-ups',
    automations: 'Automations',
    also: 'Other apps',
    /** By product id; the same words as `description` in the catalogue (checked by a test). */
    about: {
      'capture-zoom': 'Calls in the Zoom app',
      'capture-google-meet': 'Calls in your browser',
      'capture-microsoft-teams': 'Calls in the Teams app',
      'actions-connector-gmail': 'Sends from your address',
      'actions-connector-google-calendar': 'Invites from your account',
      'actions-connector-microsoft': 'Mail and calendar',
      'actions-connector-calendar-mac': 'Calendar on this Mac',
      'actions-connector-mail-draft': 'Opens as a draft',
      'actions-connector-linear': 'Issues in your team',
      'actions-connector-jira': 'Creates tickets in Jira Cloud',
      'actions-connector-asana': 'Tasks in your projects',
      'actions-connector-hubspot': 'Notes and tasks on a contact',
      'actions-connector-salesforce': 'Notes and tasks on a record',
      'actions-connector-slack': 'A message to a channel',
      'actions-connector-notion': 'Creates a page through a configured Zapier action',
      'actions-connector-zapier': 'Runs the actions you set up in Zapier',
      'actions-connector-make': 'Trigger a Make scenario through a webhook',
      'actions-connector-n8n': 'Trigger an n8n workflow through a webhook',
      'actions-connector-webhook': 'Sends a card to your own URL',
      'actions-connector-mcp': 'A curated list of MCP servers',
    },
    connect: 'Connect',
    connected: 'Connected',
    /** The accessible name of the control of one card. */
    connectName: 'Connect {name}',
    pause: 'Pause animation',
    resume: 'Resume animation',
    skip: 'Skip',
    replay: 'Replay',
  },
};

export type IntegrationsCopy = typeof integrations;
