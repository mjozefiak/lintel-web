import { legalRoute } from '@/templates/legal-route';

const route = legalRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
