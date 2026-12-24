import { releasedIntegrationsRoute } from '@/templates/fixtures-integrations';

const route = releasedIntegrationsRoute('pl');
export const metadata = route.metadata;
export default route.Page;
