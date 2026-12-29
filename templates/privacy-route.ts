// The routes of the privacy page import this. A v7 build puts `templates/privacy.tsx` in its place
// (`next.config.ts`), so each export holds the stylesheets of one look only. Step 5.5 removes the legacy
// template and this file.
export { privacyRoute } from './privacy-v5';
