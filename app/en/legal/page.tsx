import { legalRoute } from '@/templates/legal-v5';

const route = legalRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
