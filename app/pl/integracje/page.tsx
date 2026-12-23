import { integrationsRoute } from '@/templates/integrations';

const route = integrationsRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
