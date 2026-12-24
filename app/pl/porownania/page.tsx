import { vsHubRoute } from '@/templates/vs-hub';

const route = vsHubRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
