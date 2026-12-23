import { meetingActionsParts } from '@/components/demos/hero';
import { featureRoute } from '@/templates/feature';
// After the template: the rules of the demo come after those of base.css.
import '@/styles/demo-meeting-actions.css';

const route = featureRoute('pl', 'meeting-actions', meetingActionsParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
