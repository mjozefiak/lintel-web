import { notesParts } from '@/components/demos/notes';
import { featureRoute } from '@/templates/feature';
// After the template: the rules of the demo come after those of base.css.
import '@/styles/demo-meeting-notes.css';

const route = featureRoute('pl', 'meeting-notes', notesParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
