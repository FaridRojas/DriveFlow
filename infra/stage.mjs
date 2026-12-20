// Recreate the application under build/ without altering the historical source or its locks.
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const stage = resolve(root, 'build/candidate');
if (existsSync(stage)) throw Error('El candidato requiere un directorio build/candidate nuevo.');
mkdirSync(stage, { recursive: true });
const outputs = new Set(['build', 'dist', '.angular', '.gradle', 'node_modules', 'coverage', 'test-results', 'playwright-report', 'reports']);
for (const name of ['backend', 'frontend', 'infra', 'db', 'openapi.yaml', 'Dockerfile', '.dockerignore', 'compose.yaml', 'compose.demo.yaml', 'sonar-project.properties']) {
  cpSync(resolve(root, name), resolve(stage, name), {
    recursive: true,
    filter: src => !outputs.has(basename(src))
  });
}
for (const [lock, dest] of [['package.json', 'frontend'], ['package-lock.json','frontend'], ['gradle.lockfile','backend']]) {
  cpSync(resolve(root, 'infra/candidate', lock), resolve(stage, dest, lock));
}

