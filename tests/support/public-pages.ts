import type { PageId } from '../../content/pages';

type PublicPage = { page: PageId; en: string; pl: string; legacy: boolean; built: boolean };

/**
 * The public URLs (BC §1), written out on purpose: a test that only compares `pathFor` with itself would not
 * notice that a published URL moved. In the order of the registry.
 *
 * A page step sets `built` of its page here together with `published` in `content/pages.ts`; every test that
 * lists the published pages reads this table. `legacy` pages are also in a build without the v7 flag (D1).
 */
const table: readonly PublicPage[] = [
  {
    page: 'home',
    en: '/en/',
    pl: '/pl/',
    legacy: true,
    built: true,
  },
  {
    page: 'meeting-actions',
    en: '/en/meeting-actions/',
    pl: '/pl/akcje-po-spotkaniu/',
    legacy: false,
    built: true,
  },
  {
    page: 'meeting-notes',
    en: '/en/meeting-notes/',
    pl: '/pl/notatki-ze-spotkan/',
    legacy: false,
    built: true,
  },
  {
    page: 'dictation',
    en: '/en/dictation/',
    pl: '/pl/dyktowanie/',
    legacy: false,
    built: true,
  },
  {
    page: 'launcher',
    en: '/en/launcher/',
    pl: '/pl/launcher/',
    legacy: false,
    built: true,
  },
  {
    page: 'models',
    en: '/en/models/',
    pl: '/pl/modele/',
    legacy: false,
    built: true,
  },
  {
    page: 'integrations',
    en: '/en/integrations/',
    pl: '/pl/integracje/',
    legacy: false,
    built: true,
  },
  {
    page: 'download',
    en: '/en/download/',
    pl: '/pl/pobierz/',
    legacy: false,
    built: true,
  },
  {
    page: 'changelog',
    en: '/en/changelog/',
    pl: '/pl/lista-zmian/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs',
    en: '/en/vs/',
    pl: '/pl/porownania/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-granola',
    en: '/en/vs/granola/',
    pl: '/pl/porownania/granola/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-otter',
    en: '/en/vs/otter/',
    pl: '/pl/porownania/otter/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-fireflies',
    en: '/en/vs/fireflies/',
    pl: '/pl/porownania/fireflies/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-circleback',
    en: '/en/vs/circleback/',
    pl: '/pl/porownania/circleback/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-wispr-flow',
    en: '/en/vs/wispr-flow/',
    pl: '/pl/porownania/wispr-flow/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-superwhisper',
    en: '/en/vs/superwhisper/',
    pl: '/pl/porownania/superwhisper/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-macwhisper',
    en: '/en/vs/macwhisper/',
    pl: '/pl/porownania/macwhisper/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-aqua-voice',
    en: '/en/vs/aqua-voice/',
    pl: '/pl/porownania/aqua-voice/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-apple-dictation',
    en: '/en/vs/apple-dictation/',
    pl: '/pl/porownania/dyktowanie-macos/',
    legacy: false,
    built: true,
  },
  {
    page: 'vs-raycast',
    en: '/en/vs/raycast/',
    pl: '/pl/porownania/raycast/',
    legacy: false,
    built: true,
  },
  {
    page: 'docs',
    en: '/en/docs/',
    pl: '/pl/dokumentacja/',
    legacy: false,
    built: true,
  },
  {
    page: 'faq',
    en: '/en/faq/',
    pl: '/pl/pytania/',
    legacy: false,
    built: true,
  },
  {
    page: 'privacy',
    en: '/en/privacy/',
    pl: '/pl/prywatnosc/',
    legacy: true,
    built: true,
  },
  {
    page: 'legal',
    en: '/en/legal/',
    pl: '/pl/informacje-prawne/',
    legacy: true,
    built: true,
  },
  {
    page: 'about',
    en: '/en/about/',
    pl: '/pl/o-lintelu/',
    legacy: false,
    built: true,
  },
];

/** The published pages of a v7 build, or of a legacy one. */
export const publicPages = (v7: boolean) => table.filter((p) => p.built && (v7 || p.legacy));
/** Those that only v7 has. */
export const v7Pages = publicPages(true).filter((p) => !p.legacy);
