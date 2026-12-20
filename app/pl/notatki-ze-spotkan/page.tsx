import { notesParts } from '@/components/demos/notes';
import { featureRoute } from '@/templates/feature';

const route = featureRoute('pl', 'meeting-notes', notesParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
