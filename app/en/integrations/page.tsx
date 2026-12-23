import { integrationsRoute } from '@/templates/integrations';

const route = integrationsRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
