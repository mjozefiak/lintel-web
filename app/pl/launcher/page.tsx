import { launcherParts } from '@/components/demos/launcher';
import { featureRoute } from '@/templates/feature';
// After the template: the rules of the demo come after those of base.css.
import '@/styles/demo-launcher.css';

const route = featureRoute('pl', 'launcher', launcherParts);
export const generateMetadata = route.generateMetadata;
export default route.Page;
