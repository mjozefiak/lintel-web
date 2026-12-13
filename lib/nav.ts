import {
  direct,
  footer,
  links,
  menu,
  type Column,
  type MenuGroup,
  type NavId,
} from '@/content/nav';
import { pageById, type PageId } from '@/content/pages';
import type { Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

const isLink = (id: NavId): id is keyof typeof links => id in links;

/** Where an entry leads and what it says. */
export function navItem(locale: Locale, id: NavId): { label: string; href: string } {
  if (!isLink(id)) return { label: pageById(id).label[locale], href: pathFor(locale, id) };
  const link = links[id];
  const href = 'href' in link ? link.href : `${pathFor(locale, link.page)}#${link.anchor[locale]}`;
  return { label: link.label[locale], href };
}

/** No link may lead to a page that does not exist yet; an anchor exists when its page does. */
export function isVisible(id: NavId): boolean {
  if (!isLink(id)) return pageById(id).published;
  const link = links[id];
  return !('page' in link) || pageById(link.page).published;
}

const visibleColumns = <C extends Column>(columns: readonly C[]): C[] =>
  columns
    .map((column) => ({ ...column, items: column.items.filter(isVisible) }))
    .filter((column) => column.items.length > 0);

/** The menu without unpublished entries. A column or a group with nothing left is dropped. */
export function visibleMenu(): MenuGroup[] {
  return menu
    .map(({ hub, ...group }) => ({
      ...group,
      ...(hub && isVisible(hub) ? { hub } : {}),
      columns: visibleColumns(group.columns),
    }))
    .filter((group) => group.columns.length > 0 || 'hub' in group);
}

export const visibleDirect = (): PageId[] => direct.filter(isVisible);

export const visibleFooter = () => visibleColumns(footer);
