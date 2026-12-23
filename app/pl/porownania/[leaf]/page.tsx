import { vsRoute } from '@/templates/vs';

const route = vsRoute('pl');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
