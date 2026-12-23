import { launcherParts } from '@/components/demos/launcher';
import { featureRoute } from '@/templates/feature';

const route = featureRoute('en', 'launcher', launcherParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
