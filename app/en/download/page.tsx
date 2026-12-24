import { downloadRoute } from '@/templates/download';

const route = downloadRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
