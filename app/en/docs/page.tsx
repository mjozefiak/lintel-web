import { docsRoute } from '@/templates/docs';

const route = docsRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
