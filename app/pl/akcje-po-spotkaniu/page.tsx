import { meetingActionsParts } from '@/components/demos/hero';
import { featureRoute } from '@/templates/feature';

const route = featureRoute('pl', 'meeting-actions', meetingActionsParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
