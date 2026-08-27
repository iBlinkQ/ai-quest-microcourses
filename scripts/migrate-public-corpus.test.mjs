import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const script = fileURLToPath(new URL('migrate-public-corpus.mjs', import.meta.url));

test('migrates committed term bodies that begin with a separator newline', () => {
  const result = spawnSync(process.execPath, [
    script,
    '--source-repo',
    '/Users/blinkq/ai-quest-dictionary',
    '--source-ref',
    '7e4a18a781ca9194339540bb25a1b743f72a9694'
  ], {
    cwd: projectRoot,
    encoding: 'utf8'
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /MIGRATION_OK terms=212 relations=172/);

  const terms = JSON.parse(readFileSync(new URL('../content/public-terms.json', import.meta.url), 'utf8'));
  const aiModel = terms.find((term) => term.id === 'ai-model');
  assert.deepEqual(aiModel.quests, ['market-marshes', 'dusky-dunes']);
});
