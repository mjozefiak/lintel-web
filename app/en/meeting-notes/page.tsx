import { notesParts } from '@/components/demos/notes';
import { featureRoute } from '@/templates/feature';

const route = featureRoute('en', 'meeting-notes', notesParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
