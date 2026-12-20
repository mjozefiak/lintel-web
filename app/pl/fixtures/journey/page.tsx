import { journeyRoute } from '@/templates/fixtures-journey';

const route = journeyRoute('pl', 'home');
export const metadata = route.metadata;
export default route.Page;
