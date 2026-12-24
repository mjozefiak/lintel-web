import { faqRoute } from '@/templates/faq';

const route = faqRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
