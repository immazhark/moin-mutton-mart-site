// Builds the site for the e2e suite into dist-e2e with the catalogue read pointed at the local fixture
// endpoint served by scripts/serve.mjs. Never deploy dist-e2e; the production build is `npm run build`.
import { spawnSync } from 'node:child_process';

const r = spawnSync('npx astro build --outDir dist-e2e', {
  shell: true,
  stdio: 'inherit',
  env: { ...process.env, PUBLIC_FIREBASE_PROJECT_ID: 'demo-e2e', PUBLIC_FIRESTORE_BASE: 'http://127.0.0.1:4378/__firestore' },
});
process.exit(r.status ?? 1);
