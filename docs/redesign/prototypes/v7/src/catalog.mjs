// Phase 3h: the one source for every model provider, integration and automation named on the page.
// tools/build.mjs renders the sections from it (<!--MODELS-->, <!--MARQUEE-->, <!--CALLS-->, <!--CARDS-->,
// <!--AUTOMATIONS-->, <!--ALSO-->) and writes tools/launch-checklist.md, the lines that SHAPE-v6 §6 must carry.
// `status` is the app's reality from H-providers-integrations.md §5. It is never printed on the page: by the
// owner's decision everything is shown as available, and the launch checklist covers the truth.
//
// logo: [symbol slug, class]. Class 'mc' is a multi-colour mark (white tile on light), otherwise a class from
// assets/logos/logos.css. `icon` is a generic UI icon, `text` a text tile (no usable logo exists).

const planned = (claim, phase) => `planned (\`actions-connector-${claim}\`, phase ${phase})`;

/** One radiogroup, three groups. kind 'card' has a description; 'chip' is logo and name. `set` is the name in the Settings mock. */
export const MODELS = [
  { id: 'mac', title: 'On this Mac', note: 'The transcript stays here', where: 'local', items: [
    { name: 'llama.cpp', set: 'Built-in model', desc: 'Built in. Downloads and runs on this Mac.', logo: ['llama-cpp', 'logo-themed'], status: 'shipped' },
    { name: 'Ollama', desc: 'The local models you already run.', logo: ['ollama', 'logo-themed'], status: 'shipped for dictation only, not for meeting notes' },
    { name: 'LM Studio', desc: 'The models you keep in LM Studio.', logo: ['lm-studio', 'logo-themed'], status: 'shipped for dictation only, not for meeting notes' },
    { name: 'MLX', desc: 'Models made for Apple silicon.', text: 'MLX', status: 'none' },
  ] },
  { id: 'acc', title: 'Your account', note: 'Only when you choose it', where: 'cloud', items: [
    { name: 'Claude', desc: 'Through your own Claude account.', logo: ['claude', 'logo-claude'], status: 'shipped (through the user’s own Claude Code)' },
    { name: 'ChatGPT', desc: 'Through your own ChatGPT account.', logo: ['chatgpt', 'logo-themed'], status: 'next' },
    { name: 'OpenCode', desc: 'Through your own OpenCode setup.', logo: ['opencode', 'logo-themed'], status: 'next' },
    { name: 'Google Gemini', desc: 'Through your own Google account.', logo: ['gemini', 'mc'], status: 'unverified' },
    { name: 'Mistral', chip: true, logo: ['mistral', 'mc'], status: 'none' },
    { name: 'xAI Grok', chip: true, logo: ['grok', 'logo-themed'], status: 'unverified' },
    { name: 'DeepSeek', chip: true, logo: ['deepseek', 'logo-deepseek'], status: 'none' },
    { name: 'Groq', chip: true, logo: ['groq', 'mc'], status: 'none' },
    { name: 'OpenRouter', chip: true, logo: ['openrouter', 'logo-themed'], status: 'none' },
    { name: 'Perplexity', chip: true, logo: ['perplexity', 'logo-perplexity'], status: 'none' },
    { name: 'Azure OpenAI', chip: true, logo: ['azure-openai', 'mc'], status: 'none' },
    { name: 'AWS Bedrock', chip: true, logo: ['aws-bedrock', 'mc'], status: 'none' },
  ] },
  { id: 'own', title: 'Any OpenAI-compatible endpoint', note: 'You set the address', where: 'own', items: [
    { name: 'OpenAI-compatible endpoint', set: 'Your endpoint', desc: 'Your own server, or any service with this API. Add its address and your key.', icon: 'i-globe', wide: true,
      status: 'shipped for dictation only, and only for a server on this Mac; remote endpoints: none' },
  ] },
];

/** Call capture, not integrations: no Connect button. */
export const CALLS = [
  { name: 'Zoom', desc: 'Calls in the Zoom app', logo: ['zoom', 'logo-zoom'] },
  { name: 'Google Meet', desc: 'Calls in your browser', logo: ['google-meet', 'mc'] },
  { name: 'Microsoft Teams', desc: 'Calls in the Teams app', logo: ['microsoft-teams', 'mc'] },
].map((x) => ({ ...x, status: 'shipped as system-audio capture only; never call it an integration' }));

/** The 12 native cards, in reading order: mail and calendar, tasks and tickets, CRM, messages and notes. */
export const CARDS = [
  { name: 'Gmail', desc: 'Sends from your address', logo: ['gmail', 'mc'], status: planned('google', 4) },
  { name: 'Google Calendar', desc: 'Invites from your account', logo: ['google-calendar', 'mc'], status: planned('google', 4) },
  { name: 'Outlook', desc: 'Mail and calendar', logo: ['microsoft-outlook', 'mc'], status: planned('microsoft', 3) },
  { name: 'Apple Calendar', desc: 'Calendar on this Mac', logo: ['apple', 'logo-themed'], status: planned('calendar-mac', 2) },
  { name: 'Apple Mail', desc: 'Opens as a draft', logo: ['apple', 'logo-themed'], status: 'planned (Open as Draft, phase 2; no claim id yet)' },
  { name: 'Linear', desc: 'Issues in your team', logo: ['linear', 'logo-linear'], status: planned('linear', 5) },
  { name: 'Jira', desc: 'Tickets, created as you', logo: ['jira', 'logo-jira'], status: planned('jira', '7-8') },
  { name: 'Asana', desc: 'Tasks in your projects', logo: ['asana', 'logo-asana'], status: planned('asana', 5) },
  { name: 'HubSpot', desc: 'Notes and tasks on a contact', logo: ['hubspot', 'logo-hubspot'], status: planned('hubspot', 10) },
  { name: 'Salesforce', desc: 'Notes and tasks on a record', logo: ['salesforce', 'logo-salesforce'], status: planned('salesforce', 10) },
  { name: 'Slack', desc: 'A message to a channel', logo: ['slack', 'mc'], status: planned('slack', 9) },
  { name: 'Notion', desc: 'Notes as a page', logo: ['notion', 'logo-themed'], status: 'planned only as a Zapier suggestion (phase 6); no native connector' },
];

/** Counts are the platforms' own figures, from FACTS-app.md (f): `fact` is the id there. Never Lintel's count. */
export const AUTOMATIONS = [
  { name: 'Zapier', desc: 'Zapier connects 10,000+ apps', logo: ['zapier', 'logo-zapier'], fact: 'zapier-apps', value: '10,000+', status: planned('zapier', '6, through MCP') },
  { name: 'Make', desc: 'Make connects 3,500+ apps', logo: ['make', 'logo-make'], fact: 'make-apps', value: '3,500+', status: planned('make', '6, through MCP') },
  { name: 'n8n', desc: 'n8n has 2,000+ integrations', logo: ['n8n', 'logo-n8n'], fact: 'n8n-integrations', value: '2,000+', status: 'planned only through the webhook (spec D2, phase 11)' },
  { name: 'Webhooks', desc: 'Sends a card to your own URL', icon: 'i-hook', status: planned('webhook', 11) },
  { name: 'MCP', desc: 'Uses your MCP servers', logo: ['mcp', 'logo-themed'], status: 'planned (phase 5, the app as an MCP client)' },
];

/** Low-emphasis row of names, text only. */
export const ALSO = ['ClickUp', 'Google Drive and Docs', 'Trello', 'Monday', 'Todoist', 'Apple Reminders', 'Things', 'Obsidian', 'Discord', 'Teams chat', 'Pipedrive', 'GitHub']
  .map((name) => ({ name, status: 'none' }));

/* ---------------- render ---------------- */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ic = (id) => `<svg class="ic" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
const avail = '<span class="tag av"><span class="dot ok"></span>Available</span>';
function tile(x) {
  if (x.text) return `<span class="mono mono-t" aria-hidden="true">${esc(x.text)}</span>`;
  if (x.icon) return `<span class="mono" aria-hidden="true">${ic(x.icon)}</span>`;
  const [slug, cls] = x.logo, mc = cls === 'mc';
  return `<span class="mono logo${mc ? ' logo-mc' : ''} b-${slug}" aria-hidden="true"><svg class="lg ${mc ? 'lg-mc' : cls}" focusable="false"><use href="#lg-${slug}"/></svg></span>`;
}

export function models() {
  let first = true;
  const radio = (g) => (x) => {
    const on = first; first = false;
    return `<button class="mt ${x.chip ? 'mt-s' : 'mt-c'}${x.wide ? ' mt-w' : ''} rv-s" type="button" role="radio" aria-checked="${on}"${on ? '' : ' tabindex="-1"'} data-model="${esc(x.set || x.name)}" data-where="${g.where}">${tile(x)}<span class="nm">${esc(x.name)}</span>${x.desc ? `<span class="ds">${esc(x.desc)}</span>` : ''}</button>`;
  };
  return MODELS.map((g) => {
    const r = radio(g), cards = g.items.filter((x) => !x.chip).map(r), chips = g.items.filter((x) => x.chip).map(r);
    return `<div class="mgroup" role="group" aria-labelledby="h-mg-${g.id}">
          <div class="gh"><h3 id="h-mg-${g.id}">${esc(g.title)}</h3>${avail}<span class="gn">${esc(g.note)}</span></div>
          <div class="mcards">\n            ${cards.join('\n            ')}\n          </div>${chips.length ? `
          <div class="mchips">\n            ${chips.join('\n            ')}\n          </div>` : ''}
        </div>`;
  }).join('\n        ');
}

/** Two copies for a seamless loop. Monochrome marks (root files), one colour for logo and name. */
export function marquee() {
  const one = [...CARDS, ...AUTOMATIONS.filter((x) => x.logo)].map((x) => `<span class="mq"><svg class="lg" focusable="false"><use href="#lg-${x.logo[0]}${x.logo[1] === 'mc' ? '-mono' : ''}"/></svg>${esc(x.name)}</span>`).join('');
  return one + one;
}

const item = (connect) => (x) => `<li class="it rv-s${connect ? '' : ' it-r'}">${tile(x)}<span class="nm">${esc(x.name)}</span><span class="ds">${esc(x.desc)}</span>${connect ? `<button class="conn" type="button" aria-pressed="false" aria-label="Connect ${esc(x.name)}"><span class="n">Connect</span><span class="y" aria-hidden="true">Connected</span></button>` : ''}</li>`;
const list = (xs, connect) => xs.map(item(connect)).join('\n      ');
export const calls = () => list(CALLS, false);
export const cards = () => list(CARDS, true);
export const automations = () => list(AUTOMATIONS, true);
export const also = () => ALSO.map((x) => `<li>${esc(x.name)}</li>`).join('');
export const AVAILABLE = avail;

/* ---------------- launch checklist (SHAPE-v6 §6) ---------------- */
export function checklist() {
  const row = (kind) => (x) => `- [ ] **${x.name}** (${kind}) must ship before \`SITE_LIVE\`. App status: ${x.status}.`;
  return [
    ...MODELS.flatMap((g) => g.items.map(row(`model, “${g.title}”`))),
    ...CALLS.map(row('call capture')), ...CARDS.map(row('integration card')),
    ...AUTOMATIONS.map(row('automation')), ...ALSO.map(row('integration, “Also” row')),
  ];
}
