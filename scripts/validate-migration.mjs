import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));

function readJson(relativePath) {
  return JSON.parse(readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8'));
}

function countBy(values) {
  return Object.fromEntries(
    [...new Set(values)].sort().map((value) => [value, values.filter((candidate) => candidate === value).length])
  );
}

const terms = readJson('content/public-terms.json');
const relations = readJson('content/public-relations.json');
const manifest = readJson('content/migration-manifest.json');
const termIds = new Set(terms.map((term) => term.id));

assert.equal(terms.length, 212, 'public term count');
assert.equal(termIds.size, 212, 'public term IDs must be unique');
assert.equal(relations.length, 172, 'public relation count');

const allowedQuests = new Set(['market-marshes', 'dusky-dunes']);
const allowedPriorities = new Set(['P0', 'P1', 'P2']);
const allowedLevels = new Set(['A1', 'A2', 'B1', 'B2']);
const requiredStrings = [
  'id',
  'term',
  'termZh',
  'partOfSpeech',
  'phonetic',
  'level',
  'priority',
  'simpleEnglish',
  'chinese',
  'example',
  'exampleZh'
];

for (const term of terms) {
  for (const key of requiredStrings) {
    assert.equal(typeof term[key], 'string', `${term.id}.${key} must be a string`);
    assert.ok(term[key].length > 0, `${term.id}.${key} must not be empty`);
  }
  assert.match(term.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${term.id} has invalid ID syntax`);
  assert.ok(Array.isArray(term.quests) && term.quests.length >= 1, `${term.id}.quests must not be empty`);
  assert.ok(term.quests.every((quest) => allowedQuests.has(quest)), `${term.id} has an unknown Quest`);
  assert.equal(new Set(term.quests).size, term.quests.length, `${term.id} has duplicate Quests`);
  assert.ok(allowedPriorities.has(term.priority), `${term.id} has an unsupported priority`);
  assert.ok(allowedLevels.has(term.level), `${term.id} has an unsupported level`);
  assert.ok(Array.isArray(term.aliases), `${term.id}.aliases must be an array`);
  assert.ok(Array.isArray(term.sources) && term.sources.length > 0, `${term.id}.sources must not be empty`);
  assert.ok(!Object.hasOwn(term, 'image'), `${term.id} must not carry image metadata`);
  assert.ok(!Object.hasOwn(term, 'imageFocus'), `${term.id} must not carry image-focus metadata`);
}

const relationKeys = new Set();
for (const relation of relations) {
  assert.ok(Array.isArray(relation.terms) && relation.terms.length === 2, 'relation must have two endpoints');
  const [first, second] = relation.terms;
  assert.ok(termIds.has(first) && termIds.has(second), `${first}/${second} has a missing endpoint`);
  assert.ok(first < second, `${first}/${second} must be alphabetical and distinct`);
  const key = `${first}\u0000${second}`;
  assert.ok(!relationKeys.has(key), `${first}/${second} is duplicated`);
  relationKeys.add(key);
  assert.ok(relation.descriptionEn && relation.descriptionZh, `${first}/${second} needs bilingual descriptions`);
  assert.ok(Array.isArray(relation.sources) && relation.sources.length > 0, `${first}/${second} needs sources`);
}

const questCounts = {
  marketOnly: terms.filter((term) => term.quests.length === 1 && term.quests[0] === 'market-marshes').length,
  duskyOnly: terms.filter((term) => term.quests.length === 1 && term.quests[0] === 'dusky-dunes').length,
  shared: terms.filter((term) => term.quests.length === 2).length
};
assert.deepEqual(questCounts, { marketOnly: 89, duskyOnly: 92, shared: 31 });
assert.deepEqual(countBy(terms.map((term) => term.priority)), { P0: 127, P1: 84, P2: 1 });
assert.deepEqual(countBy(terms.map((term) => term.level)), { A1: 16, A2: 75, B1: 105, B2: 16 });

const actualSourceIds = [...new Set([
  ...terms.flatMap((term) => term.sources),
  ...relations.flatMap((relation) => relation.sources)
])].sort();
assert.deepEqual(manifest.sourceIds, actualSourceIds, 'manifest source IDs');
assert.equal(manifest.source.ref, '7e4a18a781ca9194339540bb25a1b743f72a9694', 'source ref');
assert.deepEqual(manifest.counts, {
  terms: 212,
  relations: 172,
  marketOnly: 89,
  duskyOnly: 92,
  shared: 31,
  sourceIds: 8
});

const coursePlan = readFileSync(new URL('../curriculum/course-plan.md', import.meta.url), 'utf8');
const plannedTermIds = [...coursePlan.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)*)`/g)].map((match) => match[1]);
for (const plannedId of plannedTermIds) {
  assert.ok(termIds.has(plannedId), `course plan references missing term ${plannedId}`);
}

const sourceIndex = readFileSync(new URL('../content/source-index.md', import.meta.url), 'utf8');
for (const sourceId of actualSourceIds) {
  assert.match(sourceIndex, new RegExp(`\\b${sourceId}\\b`), `source index is missing ${sourceId}`);
}
assert.match(sourceIndex, /CMU-US-PRONUNCIATION/, 'source index is missing the global pronunciation source');

const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');
assert.match(gitignore, /^cairn\/$/m, 'cairn/ must be ignored');
assert.doesNotMatch(gitignore, /^\.cairn\/$/m, '.cairn/ must remain trackable');

console.log(`MIGRATION_VALIDATION_OK terms=${terms.length} relations=${relations.length} root=${projectRoot}`);
