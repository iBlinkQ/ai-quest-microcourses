import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const script = fileURLToPath(new URL('validate-migration.mjs', import.meta.url));

test('validates the selected public corpus and course-plan references', () => {
  const result = spawnSync(process.execPath, [script], {
    cwd: projectRoot,
    encoding: 'utf8'
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /MIGRATION_VALIDATION_OK terms=212 relations=172/);
});
