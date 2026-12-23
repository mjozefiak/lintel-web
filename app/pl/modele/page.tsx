import { modelsRoute } from '@/templates/models';

const route = modelsRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
