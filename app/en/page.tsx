import { homeRoute } from '@/templates/home-route';

const route = homeRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
