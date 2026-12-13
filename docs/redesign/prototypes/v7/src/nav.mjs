// Phase 3f: renders the header (desktop mega-menu + mobile menu), the footer sitemap and the
// NOTES.md mapping table from src/sitemap.mjs. Node-only, called by tools/build.mjs.
// Every link is a placeholder: href="#", the real targets in data-href-en / data-href-pl, the
// current-language target in title. Translatable text carries data-en / data-pl; app.js swaps it.
import { PAGES, byId, MENU, DIRECT, FOOTER, UI, href } from './sitemap.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tx = (t, tag = 'span', cls = '') => `<${tag}${cls ? ` class="${cls}"` : ''} data-en="${esc(t.en)}" data-pl="${esc(t.pl)}">${esc(t.en)}</${tag}>`;
// Accessible name that follows the language toggle. ariaBy has one per state (the first is server-rendered); relabel() in app.js sets it.
const aria = (t) => `aria-label="${esc(t.en)}" data-aria-en="${esc(t.en)}" data-aria-pl="${esc(t.pl)}"`;
const ariaBy = (states) => `aria-label="${esc(Object.values(states)[0].en)}" ` + Object.entries(states).map(([k, t]) => `data-aria-${k}-en="${esc(t.en)}" data-aria-${k}-pl="${esc(t.pl)}"`).join(' ');
const L = (p) => ({ en: p.en.label, pl: p.pl.label });
const icon = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
const attrs = (p) => `href="#" data-ph data-href-en="${esc(href(p, 'en'))}" data-href-pl="${esc(href(p, 'pl'))}" title="${esc(href(p, 'en'))}"`;
const link = (p, cls, inner) => `<a class="${cls}" ${attrs(p)}>${inner || tx(L(p))}</a>`;
// mobile rows show their target under the label (touch has no title tooltip): this is where PL slugs are visible
const accInner = (p) => `<span class="acc-t">${tx(L(p))}${tx({ en: href(p, 'en'), pl: href(p, 'pl') }, 'code', 'acc-path')}</span>`;

// Visible text "EN | PL" starts the accessible name (WCAG 2.5.3); the hidden rest says what it does.
const langBtn = (cls) => `<button class="${cls}" type="button" data-lang-toggle><span class="l-en">EN</span> <span class="l-sep" aria-hidden="true">|</span> <span class="l-pl">PL</span>${tx(UI.langBtn, 'span', 'sr')}</button>`;

function megaItem(p, rich) {
  if (!rich) return `<li>${link(p, 'mi mi-s')}</li>`;
  return `<li>${link(p, 'mi', `<span class="mi-ic">${icon(p.icon)}</span><span class="mi-t">${tx(L(p), 'span', 'mi-l')}${tx(p.desc, 'span', 'mi-d')}</span>`)}</li>`;
}
function megaPanel(g) {
  const cols = g.cols.map((c, i) => `<div class="mcol"><p class="mega-h" id="mh-${g.id}-${i}">${tx(c.title)}</p><ul aria-labelledby="mh-${g.id}-${i}">${c.ids.map((id) => megaItem(byId[id], c.rich)).join('')}</ul></div>`).join('');
  const hub = g.hub ? `<div class="mega-hub">${link(byId[g.hub], 'mi mi-hub', `<span class="mi-t">${tx(L(byId[g.hub]), 'span', 'mi-l')}${tx(byId[g.hub].desc, 'span', 'mi-d')}</span>${icon('i-right', 'ic mi-go')}`)}</div>` : '';
  const first = byId[g.hub || g.cols[0].ids[0]];
  return `<div class="mega" id="mm-${g.id}" data-mega hidden>
      <div class="wrap mega-in mega-${g.cols.length}${g.hub ? ' has-hub' : ''}">${hub}${cols}</div>
      <div class="mega-foot" aria-hidden="true"><div class="wrap">${tx(UI.target)} <code class="mega-path">${esc(href(first, 'en'))}</code></div></div>
    </div>`;
}

export function header() {
  const trig = MENU.map((g) => `<li class="has-mega"><button type="button" class="nav-trig" id="mt-${g.id}" aria-expanded="false" aria-controls="mm-${g.id}">${tx(g.label)}${icon('i-down', 'ic chev')}</button>
    ${megaPanel(g)}</li>`).join('\n      ');
  const direct = DIRECT.map((id) => `<li>${link(byId[id], 'nav-a')}</li>`).join('');
  const lang = (cls = 'lang') => langBtn(cls);
  const motion = `<button class="ibtn" type="button" data-motion-toggle aria-pressed="false" ${ariaBy({ on: UI.motionPause, paused: UI.motionPlay })}>${icon('i-pause', 'ic mo-pause')}${icon('i-play', 'ic mo-play')}</button>`;
  const themeB = `<button class="ibtn" type="button" data-theme-cycle ${ariaBy({ system: UI.themeSys, light: UI.themeLight, dark: UI.themeDark })}>${icon('i-sys', 'ic th-s')}${icon('i-sun', 'ic th-l')}${icon('i-moon', 'ic th-d')}</button>`;
  const dl = (cls) => link(byId.download, cls, tx(UI.download));
  const acc = MENU.map((g) => {
    const cols = g.cols.map((c) => `<p class="acc-sub">${tx(c.title)}</p><ul>${c.ids.map((id) => `<li>${link(byId[id], 'acc-a', accInner(byId[id]))}</li>`).join('')}</ul>`).join('');
    const hub = g.hub ? `<ul class="acc-hub"><li>${link(byId[g.hub], 'acc-a', accInner(byId[g.hub]) + icon('i-right', 'ic mi-go'))}</li></ul>` : '';
    return `<h2 class="acc-h"><button type="button" class="acc-b" id="mab-${g.id}" aria-expanded="false" aria-controls="ma-${g.id}">${tx(g.label)}${icon('i-down', 'ic chev')}</button></h2>
      <div class="acc-p" id="ma-${g.id}" role="region" aria-labelledby="mab-${g.id}" hidden>${hub}${cols}</div>`;
  }).join('\n      ');
  return `<header class="nav" id="site-nav">
  <div class="wrap nav-bar">
    <a class="brand" href="/en/" ${aria(UI.home)}>
      <svg viewBox="0 0 256 256" aria-hidden="true" focusable="false"><use href="#mark" class="cur-fill"/><circle class="acc-fill" cx="128" cy="128" r="34"/></svg>
      <span>Lintel</span>
    </a>
    <nav class="dnav" ${aria(UI.mainNav)}>
      <ul class="nav-links">
      ${trig}
      ${direct}
      </ul>
    </nav>
    <div class="tools">
      ${lang()}
      ${motion}
      ${themeB}
      ${dl('btn btn-pri btn-sm')}
      <button type="button" class="ibtn burger" id="mnav-btn" aria-expanded="false" aria-controls="mnav" aria-label="${esc(UI.menuOpen.en)}" data-aria-en="${esc(UI.menuOpen.en)}" data-aria-pl="${esc(UI.menuOpen.pl)}" data-aria-xen="${esc(UI.menuClose.en)}" data-aria-xpl="${esc(UI.menuClose.pl)}">${icon('i-menu', 'ic b-open')}${icon('i-x', 'ic b-close')}</button>
    </div>
  </div>
  <div class="mega-scrim" data-scrim hidden></div>
  <div class="mpanel" id="mnav" hidden>
    <nav class="mnav-in" ${aria(UI.mainNav)}>
      ${acc}
      <ul class="acc-direct">${DIRECT.map((id) => `<li>${link(byId[id], 'acc-a acc-top', accInner(byId[id]))}</li>`).join('')}</ul>
      <div class="mp-cta">${dl('btn btn-pri')}</div>
      <div class="row-tools">${lang()}<span class="sp"></span>${motion}${themeB}</div>
    </nav>
  </div>
</header>`;
}

export function footer() {
  const cols = FOOTER.map((c) => `<div class="fcol"><h2 id="f-${c.id}">${tx(c.title, 'span')}</h2><ul aria-labelledby="f-${c.id}">${c.ids.map((id) => `<li>${link(byId[id], 'fl')}</li>`).join('')}</ul></div>`).join('\n      ');
  const seg = (k, items) => items.map(([v, t, on]) => `<button type="button" data-${k}-set="${v}" aria-pressed="${on}">${tx(t)}</button>`).join('');
  return `<footer class="foot" id="site-foot">
  <div class="wrap">
    <div class="fcols">
      <div class="fbrand">
        <a class="brand" href="/en/" ${aria(UI.home)}><svg viewBox="0 0 256 256" aria-hidden="true" focusable="false"><use href="#mark" class="cur-fill"/><circle class="acc-fill" cx="128" cy="128" r="34"/></svg><span>Lintel</span></a>
        ${tx(UI.fbrand, 'p')}
      </div>
      <nav class="fmap" aria-label="${esc(UI.footNav.en)}" data-aria-en="${esc(UI.footNav.en)}" data-aria-pl="${esc(UI.footNav.pl)}">
      ${cols}
      </nav>
    </div>
    <div class="fbot">
      <span>© 2026 Lintel</span>
      ${tx(UI.fnote)}
      <a href="#" data-ph data-href-en="/llms.txt" data-href-pl="/llms.txt" title="/llms.txt">llms.txt</a>
      <a href="#top" data-totop data-en="${esc(UI.toTop.en)}" data-pl="${esc(UI.toTop.pl)}">${esc(UI.toTop.en)}</a>
      <span class="sp"></span>
      <div class="seg" role="group" aria-label="${esc(UI.motion.en)}" data-aria-en="${esc(UI.motion.en)}" data-aria-pl="${esc(UI.motion.pl)}">${seg('motion', [['on', UI.mOn, true], ['paused', UI.mPaused, false]])}</div>
      <div class="seg" role="group" aria-label="${esc(UI.theme.en)}" data-aria-en="${esc(UI.theme.en)}" data-aria-pl="${esc(UI.theme.pl)}">${seg('theme', [['system', UI.tSys, true], ['light', UI.tLight, false], ['dark', UI.tDark, false]])}</div>
      ${langBtn('lang lang-f')}
    </div>
    <!-- Phase 3h: attribution required by assets/logos/LOGOS.md. Plain text, no link. The legal page must carry it too. -->
    <div class="fcred">${tx(UI.credLlama, 'p')}${tx(UI.credMarks, 'p')}</div>
  </div>
  <!-- Phase 3g: Hum's corner seat. The button is hidden (and out of the tab order) until Hum has landed on it. -->
  <div class="hum-corner" id="hum-corner">
    <button class="totop" id="totop" type="button" hidden aria-label="${esc(UI.toTop.en)}" data-aria-en="${esc(UI.toTop.en)}" data-aria-pl="${esc(UI.toTop.pl)}"></button>
    <div class="hum-seat" id="corner-seat" aria-hidden="true"></div>
    <span class="totop-up" aria-hidden="true">${icon('i-up')}</span>
  </div>
</footer>`;
}

/** Body link to a page of the sitemap. The body is English only, so the label is too; the target follows the toggle. */
export const bodyLink = (id, label) => link(byId[id], 'more', `${esc(label)} ${icon('i-right')}`);

/** Markdown mapping table for NOTES.md: page -> group -> EN label/slug -> PL label/slug -> source. */
export function table() {
  const groupOf = (id) => {
    for (const g of MENU) { if (g.hub === id) return `${g.label.en} (hub)`; for (const c of g.cols) if (c.ids.includes(id)) return `${g.label.en} › ${c.title.en}`; }
    return id === 'home' ? 'logo' : '–';
  };
  const rows = PAGES.map((p) => `| ${p.id} | ${groupOf(p.id)}${DIRECT.includes(p.id) ? ' + top level' : ''} | ${p.en.label} | \`${href(p, 'en')}\` | ${p.pl.label} | \`${href(p, 'pl')}\` | ${p.src} |`);
  return ['| Page | Menu group (desktop and mobile) | EN label | EN path | PL label | PL path (proposed, Q13) | Source |', '| --- | --- | --- | --- | --- | --- | --- |', ...rows].join('\n');
}
