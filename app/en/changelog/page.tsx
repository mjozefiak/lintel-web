import { changelogRoute } from '@/templates/changelog';

const route = changelogRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
