import { dictationParts } from '@/components/demos/dictation';
import { featureRoute } from '@/templates/feature';
// After the template: the rules of the demo come after those of base.css.
import '@/styles/demo-dictation.css';

const route = featureRoute('en', 'dictation', dictationParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
