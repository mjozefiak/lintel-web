import { downloadRoute } from '@/templates/download';

const route = downloadRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
