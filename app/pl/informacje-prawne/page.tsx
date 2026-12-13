import { legalRoute } from '@/templates/legal-v5';

const route = legalRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
