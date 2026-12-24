import { legalRoute } from '@/templates/legal-route';

const route = legalRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
