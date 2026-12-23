import type { Claim, ClaimStatus } from './claims.ts';
// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { findRouteFact, routeFacts, type RouteFact } from './facts.ts';

// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { verifyEvidence, type EvidenceContext } from './evidence.ts';

export const routes = ['native', 'zapier', 'webhook', 'endpoint', 'coming'] as const;
export type CatalogRoute = (typeof routes)[number];
export type Routed = Exclude<CatalogRoute, 'native' | 'coming'>;
type CatalogGroup = 'mac' | 'acc' | 'own' | 'calls' | 'cards' | 'automations' | 'also';

export type CatalogProduct = {
  name: string;
  id: string;
  group: CatalogGroup;
  route: CatalogRoute;
  /** Stage of native support. A launch route can cover the name earlier. */
  stage: 1 | 2 | 3;
  logo?: readonly [slug: string, className: string];
  icon?: string;
  text?: string;
  fact?: string;
  polishName?: string;
  /** Canonical name, aliases, alternate spellings and inflections used in discovery copy. */
  forms: readonly string[];
  /**
   * Polish stem patterns for discovery: `*` stands for any run of letters (a case ending).
   * Keep the brand in the pattern so ordinary words without it do not alarm.
   */
  polishStems?: readonly string[];
  /** Reason this name already appears in visible copy, independently of discovery eligibility. */
  shownOnPage?: string;
  ignoreWords?: readonly { word: string; inText: string; reason: string }[];
  description?: Readonly<Record<'en' | 'pl', string>>;
  /**
   * The published app release that was read and did not have this product. While it is set, the name
   * carries the `coming` badge everywhere and stays out of JSON-LD and `llms.txt`; `route`, `stage` and
   * the claim status stay as they are. Delete it when a release has the product.
   */
  notInRelease?: string;
  /** Why a native name is not `shipped` yet; it becomes the catalogue claim's note. */
  native?: { status: 'shipped' | 'shipped-at-launch'; verifiedIn?: string; note?: string };
};

function product(
  name: string,
  id: string,
  group: CatalogGroup,
  route: CatalogRoute,
  stage: CatalogProduct['stage'],
  details: Partial<
    Pick<
      CatalogProduct,
      | 'logo'
      | 'icon'
      | 'text'
      | 'fact'
      | 'native'
      | 'notInRelease'
      | 'polishName'
      | 'description'
      | 'forms'
      | 'polishStems'
      | 'shownOnPage'
      | 'ignoreWords'
    >
  > = {},
): CatalogProduct {
  const forms = [
    ...new Set([
      name,
      ...(details.polishName ? [details.polishName] : []),
      ...(details.forms ?? []),
    ]),
  ];
  return { name, id, group, route, stage, ...details, forms };
}

/**
 * A description that names a company outside the catalogue (owner decision 8A, 2026-12-23). The name may
 * stand in these sentences, and in the sentences of the settings picture that say who gets the transcript
 * (owner decision of 2026-12-23 on providers), word for word and nowhere else (`lib/discovery-names.ts`).
 */
function namesCompany(
  word: string,
  description: Readonly<Record<'en' | 'pl', string>>,
  picture?: Readonly<Record<'en' | 'pl', string>>,
) {
  const reason = 'Approved text about a model (owner decisions of 2026-12-23).';
  const texts = [description, ...(picture ? [picture] : [])].flatMap((text) => Object.values(text));
  return { description, ignoreWords: texts.map((inText) => ({ word, inText, reason })) };
}

// Q3: if Google verification misses launch, change this route for both products.
const google: { route: 'native' | 'zapier' } = { route: 'native' };

// L0 decision 2026-12-18 (PR #26): `shipped` needs `verifiedIn`, the same rule as for claims (ADR 0005).
// Capture in Zoom, Google Meet and Microsoft Teams has no recorded run on a real call, so the three
// stay `shipped-at-launch` (they block SITE_LIVE) until manual check 2 in docs/launch/manual-checks-before-launch.md passes.
const callCaptureNote =
  'Not verified with a real call (L0 decision 2026-12-18, PR #26). Manual check 2 in docs/launch/manual-checks-before-launch.md: a recorded test call with a second participant, both sides audible in the transcript, on a separate Mac with fictional data. Then set status shipped and verifiedIn.';

/**
 * The release the catalogue and the claims were read against (web-s28, 2026-12-23): in the app, models are
 * written by llama.cpp or Claude, calls are captured, and there is no connector at all.
 */
export const CHECKED_RELEASE = 'v0.1.0-beta.2';
const ABSENT = { notInRelease: CHECKED_RELEASE } as const;

// The catalogue follows the prototype's reading order. Route and native stage follow STAGES-PROPOSAL.md, section A and Q1–Q8.
export const catalog: readonly CatalogProduct[] = [
  product('llama.cpp', 'writer-llama-cpp', 'mac', 'native', 1, {
    logo: ['llama-cpp', 'logo-themed'],
    description: {
      en: 'Built in. Downloads and runs on this Mac.',
      pl: 'Wbudowany. Pobiera się i działa na tym Macu.',
    },
  }),
  product('Ollama', 'writer-ollama', 'mac', 'native', 1, {
    ...ABSENT,
    forms: ['Ollamy', 'Ollamę', 'Ollamą', 'Ollamie'],
    logo: ['ollama', 'logo-themed'],
    description: {
      en: 'The local models you already run.',
      pl: 'Lokalne modele, których już używasz.',
    },
  }),
  product('LM Studio', 'writer-lm-studio', 'mac', 'native', 1, {
    ...ABSENT,
    forms: ['LMStudio', 'LM Studia', 'LM Studiem'],
    logo: ['lm-studio', 'logo-themed'],
    description: { en: 'The models you keep in LM Studio.', pl: 'Modele, które masz w LM Studio.' },
  }),
  product('MLX', 'writer-mlx', 'mac', 'coming', 3, {
    text: 'MLX',
    description: {
      en: 'Models made for Apple silicon.',
      pl: 'Modele przygotowane dla Apple silicon.',
    },
  }),
  product('Claude', 'writer-claude', 'acc', 'native', 1, {
    forms: ['Claude’a', 'Claude’em', 'Claudzie'],
    logo: ['claude', 'logo-claude'],
    ...namesCompany('Anthropic', {
      en: 'Through your own Claude account in the signed-in claude CLI, or with an Anthropic API key.',
      pl: 'Przez własne konto Claude w zalogowanym programie claude albo z kluczem API Anthropic.',
    }),
  }),
  product('ChatGPT', 'writer-chatgpt', 'acc', 'native', 1, {
    ...ABSENT,
    forms: ['Chat GPT', 'Chat-GPT', 'ChatGPTa', 'ChatGPTem', 'ChatGPTcie'],
    logo: ['chatgpt', 'logo-themed'],
    ...namesCompany(
      'OpenAI',
      {
        en: 'With an OpenAI API key, or a ChatGPT Plus or Pro plan.',
        pl: 'Z kluczem API OpenAI albo planem ChatGPT Plus lub Pro.',
      },
      {
        en: 'The transcript goes to OpenAI through the account or API key you chose.',
        pl: 'Transkrypt trafia do OpenAI przez konto albo klucz API, który wybierzesz.',
      },
    ),
  }),
  product('Google Gemini', 'writer-gemini', 'acc', 'native', 1, {
    ...ABSENT,
    forms: ['Gemini', 'Google Gemini', 'Geminiego', 'Geminim'],
    logo: ['gemini', 'mc'],
  }),
  product('Groq', 'writer-groq', 'acc', 'native', 1, {
    ...ABSENT,
    logo: ['groq', 'mc'],
  }),
  product('OpenRouter', 'writer-openrouter', 'acc', 'native', 1, {
    ...ABSENT,
    forms: ['Open Router', 'OpenRoutera', 'OpenRouterem', 'OpenRouterze'],
    logo: ['openrouter', 'logo-themed'],
    description: {
      en: 'With your own API key. It passes the text on to the chosen model’s company.',
      pl: 'Z własnym kluczem API. Przekazuje tekst dalej firmie od wybranego modelu.',
    },
  }),
  product('Mistral', 'writer-mistral', 'acc', 'native', 1, {
    ...ABSENT,
    logo: ['mistral', 'mc'],
  }),
  product('xAI Grok', 'writer-grok', 'acc', 'native', 1, {
    ...ABSENT,
    forms: ['Grok', 'Groka', 'Grokiem', 'Groku'],
    logo: ['grok', 'logo-themed'],
  }),
  product('OpenCode', 'writer-opencode', 'acc', 'coming', 2, {
    forms: ['Open Code', 'OpenCode’a', 'OpenCode’em'],
    logo: ['opencode', 'logo-themed'],
    description: {
      en: 'Through your own OpenCode setup.',
      pl: 'Przez Twoją konfigurację OpenCode.',
    },
  }),
  product('DeepSeek', 'writer-deepseek', 'acc', 'coming', 2, {
    forms: ['Deep Seek', 'DeepSeeka', 'DeepSeekiem'],
    logo: ['deepseek', 'logo-deepseek'],
  }),
  product('Perplexity', 'writer-perplexity', 'acc', 'coming', 3, {
    logo: ['perplexity', 'logo-perplexity'],
  }),
  product('Azure OpenAI', 'writer-azure-openai', 'acc', 'coming', 2, {
    forms: ['Azure Open AI'],
    logo: ['azure-openai', 'mc'],
  }),
  product('AWS Bedrock', 'writer-aws-bedrock', 'acc', 'endpoint', 2, {
    ...ABSENT,
    forms: ['Bedrock'],
    logo: ['aws-bedrock', 'mc'],
  }),
  product('OpenAI-compatible endpoint', 'writer-endpoint', 'own', 'native', 1, {
    ...ABSENT,
    icon: 'i-globe',
    polishName: 'Endpoint zgodny z OpenAI',
    polishStems: ['Endpoin* zgodn* z OpenAI*'],
    forms: ['OpenAI compatible endpoint', 'Open AI compatible endpoint'],
    description: {
      en: 'Your own server, or any service with this API. Add its address and your key.',
      pl: 'Twój serwer albo dowolna usługa z tym API. Podaj adres i swój klucz.',
    },
  }),
  product('Zoom', 'capture-zoom', 'calls', 'native', 1, {
    forms: ['Zooma', 'Zoomem', 'Zoomie', 'Zoomu', 'Zoomowi'],
    ignoreWords: [
      {
        word: 'ZoomEdited',
        inText: 'ZoomEdited by you',
        reason: 'Two separate labels in the English notes demo join when inline tags are removed.',
      },
      {
        word: 'ZoomEdytowane',
        inText: 'ZoomEdytowane przez Ciebie',
        reason: 'Two separate labels in the Polish notes demo join when inline tags are removed.',
      },
    ],
    logo: ['zoom', 'logo-zoom'],
    native: { status: 'shipped-at-launch', note: callCaptureNote },
    description: { en: 'Calls in the Zoom app', pl: 'Rozmowy w aplikacji Zoom' },
  }),
  product('Google Meet', 'capture-google-meet', 'calls', 'native', 1, {
    forms: ['Google Meeta', 'Google Meetem', 'Google Meecie'],
    logo: ['google-meet', 'mc'],
    native: { status: 'shipped-at-launch', note: callCaptureNote },
    description: { en: 'Calls in your browser', pl: 'Rozmowy w przeglądarce' },
  }),
  product('Microsoft Teams', 'capture-microsoft-teams', 'calls', 'native', 1, {
    forms: ['Teams', 'Teamsy', 'Teamsach', 'Teamsami', 'Teamsów', 'Microsoft Teamsach'],
    ignoreWords: [
      {
        word: 'TeamsInterrupted',
        inText: 'TeamsInterrupted · finish it',
        reason: 'Two separate labels in the English notes demo join when inline tags are removed.',
      },
      {
        word: 'TeamsPrzerwane',
        inText: 'TeamsPrzerwane · dokończ',
        reason: 'Two separate labels in the Polish notes demo join when inline tags are removed.',
      },
    ],
    logo: ['microsoft-teams', 'mc'],
    native: { status: 'shipped-at-launch', note: callCaptureNote },
    description: { en: 'Calls in the Teams app', pl: 'Rozmowy w aplikacji Teams' },
  }),
  product('Gmail', 'actions-connector-gmail', 'cards', google.route, 1, {
    ...ABSENT,
    forms: ['Gmaila', 'Gmailem', 'Gmailu'],
    logo: ['gmail', 'mc'],
    description: { en: 'Sends from your address', pl: 'Wysyłka z Twojego adresu' },
  }),
  product('Google Calendar', 'actions-connector-google-calendar', 'cards', google.route, 1, {
    ...ABSENT,
    logo: ['google-calendar', 'mc'],
    polishName: 'Kalendarz Google',
    polishStems: ['Kalendarz* Google*'],
    description: { en: 'Invites from your account', pl: 'Zaproszenia z Twojego konta' },
  }),
  product('Outlook', 'actions-connector-microsoft', 'cards', 'zapier', 2, {
    ...ABSENT,
    forms: ['Outlooka', 'Outlookiem', 'Outlooku'],
    logo: ['microsoft-outlook', 'mc'],
    description: { en: 'Mail and calendar', pl: 'Poczta i kalendarz' },
  }),
  product('Apple Calendar', 'actions-connector-calendar-mac', 'cards', 'native', 1, {
    ...ABSENT,
    logo: ['apple', 'logo-themed'],
    polishName: 'Kalendarz Apple',
    polishStems: ['Kalendarz* Apple*'],
    description: { en: 'Calendar on this Mac', pl: 'Kalendarz na tym Macu' },
  }),
  product('Apple Mail', 'actions-connector-mail-draft', 'cards', 'native', 1, {
    ...ABSENT,
    logo: ['apple', 'logo-themed'],
    polishName: 'Poczta Apple',
    polishStems: ['Poczt* Apple*', 'Poczc* Apple*'],
    description: { en: 'Opens as a draft', pl: 'Otwiera się jako szkic' },
  }),
  product('Linear', 'actions-connector-linear', 'cards', 'native', 1, {
    ...ABSENT,
    forms: ['Lineara', 'Linearem', 'Linearze'],
    logo: ['linear', 'logo-linear'],
    description: { en: 'Issues in your team', pl: 'Zgłoszenia w Twoim zespole' },
  }),
  product('Jira', 'actions-connector-jira', 'cards', 'native', 1, {
    ...ABSENT,
    forms: ['Jirze', 'Jiry', 'Jirę', 'Jirą', 'Jiro', 'Jira Cloud'],
    logo: ['jira', 'logo-jira'],
    description: { en: 'Creates tickets in Jira Cloud', pl: 'Tworzy zgłoszenia w Jira Cloud' },
  }),
  product('Asana', 'actions-connector-asana', 'cards', 'zapier', 2, {
    ...ABSENT,
    forms: ['Asany', 'Asanę', 'Asaną', 'Asanie'],
    logo: ['asana', 'logo-asana'],
    description: { en: 'Tasks in your projects', pl: 'Zadania w Twoich projektach' },
  }),
  product('HubSpot', 'actions-connector-hubspot', 'cards', 'zapier', 3, {
    ...ABSENT,
    forms: ['Hub Spot', 'HubSpota', 'HubSpotem', 'HubSpocie'],
    logo: ['hubspot', 'logo-hubspot'],
    description: { en: 'Notes and tasks on a contact', pl: 'Notatki i zadania przy kontakcie' },
  }),
  product('Salesforce', 'actions-connector-salesforce', 'cards', 'zapier', 3, {
    ...ABSENT,
    forms: ['Sales Force', 'Salesforce’a', 'Salesforce’em'],
    logo: ['salesforce', 'logo-salesforce'],
    description: { en: 'Notes and tasks on a record', pl: 'Notatki i zadania przy rekordzie' },
  }),
  product('Slack', 'actions-connector-slack', 'cards', 'zapier', 2, {
    ...ABSENT,
    shownOnPage: 'Existing fictional launcher app in content/demos.ts on main (93b9848).',
    forms: ['Slacka', 'Slackiem', 'Slacku', 'Slackowi'],
    logo: ['slack', 'mc'],
    description: { en: 'A message to a channel', pl: 'Wiadomość na kanał' },
  }),
  product('Notion', 'actions-connector-notion', 'cards', 'zapier', 2, {
    ...ABSENT,
    forms: ['Notiona', 'Notionem', 'Notionie'],
    logo: ['notion', 'logo-themed'],
    description: {
      en: 'Creates a page through a configured Zapier action',
      pl: 'Tworzy stronę przez akcję ustawioną w Zapierze',
    },
  }),
  product('Zapier', 'actions-connector-zapier', 'automations', 'native', 1, {
    ...ABSENT,
    forms: ['Zapierze', 'Zapiera', 'Zapierem'],
    logo: ['zapier', 'logo-zapier'],
    fact: 'zapier-apps',
    description: {
      en: 'Runs the actions you set up in Zapier',
      pl: 'Wykonuje akcje ustawione przez Ciebie w Zapierze',
    },
  }),
  product('Make', 'actions-connector-make', 'automations', 'webhook', 2, {
    ...ABSENT,
    logo: ['make', 'logo-make'],
    fact: 'make-apps',
    forms: ['Make.com', 'Make’a', 'Make’em'],
    description: {
      en: 'Trigger a Make scenario through a webhook',
      pl: 'Uruchom scenariusz Make przez webhook',
    },
  }),
  product('n8n', 'actions-connector-n8n', 'automations', 'webhook', 2, {
    ...ABSENT,
    logo: ['n8n', 'logo-n8n'],
    fact: 'n8n-integrations',
    description: {
      en: 'Trigger an n8n workflow through a webhook',
      pl: 'Uruchom przepływ n8n przez webhook',
    },
  }),
  product('Webhooks', 'actions-connector-webhook', 'automations', 'native', 1, {
    ...ABSENT,
    forms: ['Webhook'],
    polishStems: ['Webhook*'],
    icon: 'i-hook',
    polishName: 'Webhooki',
    description: { en: 'Sends a card to your own URL', pl: 'Wysyłka karty pod Twój adres URL' },
  }),
  product('MCP', 'actions-connector-mcp', 'automations', 'coming', 2, {
    logo: ['mcp', 'logo-themed'],
    description: { en: 'A curated list of MCP servers', pl: 'Wybrana lista serwerów MCP' },
  }),
  product('ClickUp', 'actions-connector-clickup', 'also', 'zapier', 2, {
    ...ABSENT,
    forms: ['Click Up', 'ClickUpa', 'ClickUpem', 'ClickUpie'],
  }),
  product('Google Drive and Docs', 'actions-connector-google-drive', 'also', 'zapier', 2, {
    ...ABSENT,
    forms: ['Google Drive', 'Google Docs', 'Dysk Google', 'Dokumenty Google'],
    polishName: 'Dysk i Dokumenty Google',
    polishStems: ['Dysk* Google*', 'Dokument* Google*', 'Dokumenc* Google*'],
  }),
  product('Trello', 'actions-connector-trello', 'also', 'zapier', 3, {
    ...ABSENT,
    forms: ['Trella', 'Trellem', 'Trellu'],
  }),
  product('Monday', 'actions-connector-monday', 'also', 'zapier', 3, ABSENT),
  product('Todoist', 'actions-connector-todoist', 'also', 'zapier', 2, {
    ...ABSENT,
    forms: ['Todoiście'],
  }),
  product('Apple Reminders', 'actions-connector-apple-reminders', 'also', 'native', 1, {
    ...ABSENT,
    polishName: 'Przypomnienia Apple',
    polishStems: ['Przypomni* Apple*'],
  }),
  product('Things', 'actions-connector-things', 'also', 'coming', 2),
  product('Obsidian', 'actions-connector-obsidian', 'also', 'coming', 2, {
    forms: ['Obsidiana', 'Obsidianem', 'Obsidianie'],
  }),
  product('Discord', 'actions-connector-discord', 'also', 'zapier', 3, {
    ...ABSENT,
    forms: ['Discorda', 'Discordem', 'Discordzie'],
  }),
  product('Teams chat', 'actions-connector-teams-chat', 'also', 'zapier', 3, {
    ...ABSENT,
    polishName: 'Czat w Teams',
    polishStems: ['Czat* w Teams*', 'Czac* w Teams*'],
  }),
  product('Pipedrive', 'actions-connector-pipedrive', 'also', 'zapier', 3, {
    ...ABSENT,
    forms: ['Pipe Drive', 'Pipedrive’a'],
  }),
  product('GitHub', 'actions-connector-github', 'also', 'zapier', 3, {
    ...ABSENT,
    shownOnPage:
      'Existing source and release host in navigation, legal copy and the launcher demo on main (93b9848).',
    forms: ['Git Hub', 'GitHuba', 'GitHubem', 'GitHubie'],
    ignoreWords: [
      {
        word: 'githubPL',
        inText: 'star on githubPL',
        reason: 'The English repository link and language switch are separate navigation items.',
      },
      {
        word: 'githubEN',
        inText: 'gwiazdka na githubEN',
        reason: 'The Polish repository link and language switch are separate navigation items.',
      },
      {
        word: 'GitHubReleasesLicenseThird',
        inText: 'GitHubReleasesLicenseThird-party notices',
        reason: 'Separate English footer links join when inline tags are removed.',
      },
      {
        word: 'GitHubWydaniaLicencjaLicencje',
        inText: 'GitHubWydaniaLicencjaLicencje komponentów',
        reason: 'Separate Polish footer links join when inline tags are removed.',
      },
      {
        word: 'GitHub',
        inText: 'GitHub Releases',
        reason: 'Release hosting, as described in the legal notice.',
      },
      {
        word: 'GitHub',
        inText: 'star on github',
        reason: 'Navigation link to the source repository.',
      },
      {
        word: 'GitHub',
        inText: 'read the source on github',
        reason: 'Link to the open source code.',
      },
      {
        word: 'GitHub',
        inText: 'gwiazdka na github',
        reason: 'Navigation link to the source repository in Polish.',
      },
      {
        word: 'GitHub',
        inText: 'zobacz kod na github',
        reason: 'Link to the open source code in Polish.',
      },
      {
        word: 'GitHuba',
        inText: 'polityka prywatności GitHuba',
        reason: 'The legal notice refers to the policy of the release host.',
      },
    ],
  }),
];

// Keep the canonical names used in JSON-LD and llms.txt traceable to a key in each locale.
export const catalogDiscoveryNames = Object.fromEntries(catalog.map(({ id, name }) => [id, name]));

export const routeClaims = {
  zapier: 'actions-connector-zapier',
  webhook: 'actions-connector-webhook',
  endpoint: 'writer-endpoint',
} as const satisfies Record<Routed, string>;

export function isRouted(route: CatalogRoute): route is Routed {
  return Object.hasOwn(routeClaims, route);
}

export function catalogClaim(
  entry: CatalogProduct,
  products: readonly CatalogProduct[] = catalog,
  evidence: readonly RouteFact[] = routeFacts,
  verification: EvidenceContext = {},
): Claim {
  let status: ClaimStatus = 'shipped-at-launch';
  let verifiedIn: string | undefined;
  let note: string | undefined;
  const { route } = entry;
  if (route === 'coming') {
    status = 'coming';
  } else if (route === 'native') {
    status = entry.native?.status ?? status;
    verifiedIn = entry.native?.verifiedIn;
    note = entry.native?.note;
  } else if (isRouted(route)) {
    const provider = products.find((candidate) => candidate.id === routeClaims[route]);
    const fact = findRouteFact(evidence, entry.id, route);
    if (provider?.route === 'native' && provider.native?.status === 'shipped' && fact) {
      const run = route === 'endpoint' ? fact.verifiedIn : provider.native.verifiedIn;
      if (
        verifyEvidence(provider.native.verifiedIn, verification) === null &&
        verifyEvidence(run, verification) === null
      ) {
        status = 'shipped';
        verifiedIn = run;
      }
    }
  }

  return {
    id: entry.id,
    catalogId: entry.id,
    keys: [`discovery.catalogNames.${entry.id}`],
    source: `docs/redesign/APP-LAUNCH-SCOPE.md, ${entry.name}; docs/redesign/STAGES-PROPOSAL.md, A and Q1–Q9`,
    scope: entry.name,
    status,
    route: entry.route,
    verifiedIn,
    ...(entry.notInRelease ? { notInRelease: entry.notInRelease } : {}),
    ...(note ? { note } : {}),
  };
}

/**
 * The groups of the Integrations page, in the order of the catalogue. `calls` is call recording, never an
 * integration; `cards` are the follow-ups.
 */
export const integrationGroups = ['calls', 'cards', 'automations', 'also'] as const;

/** How Lintel reaches a product: its route, or `coming` for one that is only planned. */
export function catalogRoute(product: CatalogProduct, status: ClaimStatus): CatalogRoute {
  return status === 'coming' ? 'coming' : product.route;
}

/**
 * The badge beside a name that stands on its own: the route, or `coming` for what nobody can download yet.
 * A list under a "Coming soon" sign takes `catalogRoute`: the sign says whether, the badge says how.
 */
export function catalogBadge(product: CatalogProduct, status: ClaimStatus): CatalogRoute {
  return product.notInRelease ? 'coming' : catalogRoute(product, status);
}
