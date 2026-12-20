import { dictationParts } from '@/components/demos/dictation';
import { featureRoute } from '@/templates/feature';

const route = featureRoute('en', 'dictation', dictationParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
