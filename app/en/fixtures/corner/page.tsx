import { journeyRoute } from '@/templates/fixtures-journey';

const route = journeyRoute('en', 'corner');
export const metadata = route.metadata;
export default route.Page;
