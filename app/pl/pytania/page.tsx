import { faqRoute } from '@/templates/faq';

const route = faqRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
