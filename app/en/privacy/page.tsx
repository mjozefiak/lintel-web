import { privacyRoute } from '@/templates/privacy-route';

const route = privacyRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
