import { journeyRoute } from '@/templates/fixtures-journey';

const route = journeyRoute('en', 'page');
export const metadata = route.metadata;
export default route.Page;
