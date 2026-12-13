// Deploy guard (see scripts/lib/feed-probe.mjs): exits 1 when the deploy would drop a live feed.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { probeFeed } from './lib/feed-probe.mjs';

const out = process.env.OUT_DIR || 'out';
const result = await probeFeed({
  feedInBuild: existsSync(join(out, 'appcast.xml')),
  allowRemoval: process.env.ALLOW_FEED_REMOVAL === 'true',
});
console.log(`::${result.level} title=Update feed::${result.message}`);
process.exit(result.ok ? 0 : 1);
