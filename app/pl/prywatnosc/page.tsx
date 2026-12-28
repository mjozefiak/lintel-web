import { privacyRoute } from '@/templates/privacy-route';

const route = privacyRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
