import { homeRoute } from '@/templates/home-v5';

const route = homeRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
