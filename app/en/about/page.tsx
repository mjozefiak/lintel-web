import { aboutRoute } from '@/templates/about';

const route = aboutRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
