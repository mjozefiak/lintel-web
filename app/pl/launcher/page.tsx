import { launcherParts } from '@/components/demos/launcher';
import { featureRoute } from '@/templates/feature';

const route = featureRoute('pl', 'launcher', launcherParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
