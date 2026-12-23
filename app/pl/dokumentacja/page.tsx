import { docsRoute } from '@/templates/docs';

const route = docsRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
