import { releasedIntegrationsRoute } from '@/templates/fixtures-integrations';

const route = releasedIntegrationsRoute('en');
export const metadata = route.metadata;
export default route.Page;
