import { modelsRoute } from '@/templates/models';

const route = modelsRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
