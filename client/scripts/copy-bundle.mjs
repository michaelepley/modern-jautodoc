// Copies the server bundle jar from the Maven build into the extension
// folder so `contributes.javaExtensions` can point at a stable path.
// Tolerates a missing server build (e.g. when the client job runs alone
// in CI): it warns and skips instead of failing.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const clientRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const serverTarget = join(clientRoot, '..', 'server', 'jdtls-plugin', 'target');
const bundlesDir = join(clientRoot, 'bundles');
const bundleName = 'modern-jautodoc-jdtls-plugin.jar';

mkdirSync(bundlesDir, { recursive: true });

if (!existsSync(serverTarget)) {
  console.warn(`[copy:bundle] ${serverTarget} not found — build the server first (mvn -f server/pom.xml verify). Skipping.`);
  process.exit(0);
}

// The Maven artifactId equals the OSGi bundle symbolic name (Tycho rule).
const jars = readdirSync(serverTarget).filter(
  (f) => f.startsWith('dev.jautodoc.jdtls-') && f.endsWith('.jar'),
);

if (jars.length === 0) {
  console.warn('[copy:bundle] No modern-jautodoc-jdtls-plugin-*.jar in server target — skipping.');
  process.exit(0);
}

copyFileSync(join(serverTarget, jars[0]), join(bundlesDir, bundleName));
console.log(`[copy:bundle] ${jars[0]} -> bundles/${bundleName}`);
