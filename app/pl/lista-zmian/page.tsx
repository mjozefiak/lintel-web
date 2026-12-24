import { changelogRoute } from '@/templates/changelog';

const route = changelogRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
