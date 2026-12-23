import { vsHubRoute } from '@/templates/vs-hub';

const route = vsHubRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
