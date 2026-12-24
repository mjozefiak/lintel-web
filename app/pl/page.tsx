import { homeRoute } from '@/templates/home-route';

const route = homeRoute('pl');
export const generateMetadata = route.generateMetadata;
export default route.Page;
