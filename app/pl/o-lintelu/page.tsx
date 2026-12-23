import { aboutRoute } from '@/templates/about';

const route = aboutRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
