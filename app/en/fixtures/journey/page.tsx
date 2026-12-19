import { journeyRoute } from '@/templates/fixtures-journey';

const route = journeyRoute('en', 'home');
export const metadata = route.metadata;
export default route.Page;
