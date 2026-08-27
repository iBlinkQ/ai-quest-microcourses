import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXPECTED_TERM_COUNT = 212;
const EXPECTED_RELATION_COUNT = 172;
const EXPECTED_SOURCE_REF = '7e4a18a781ca9194339540bb25a1b743f72a9694';
const ALLOWED_FIELDS = [
  'id',
  'term',
  'termZh',
  'partOfSpeech',
  'phonetic',
  'level',
  'quests',
  'priority',
  'aliases',
  'sources'
];

function fail(message) {
  throw new Error(message);
}

function parseArguments(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith('--') || !value) fail(`Invalid argument pair: ${key ?? ''} ${value ?? ''}`);
    options[key.slice(2)] = value;
  }
  if (!options['source-repo']) fail('Missing --source-repo');
  if (!options['source-ref']) fail('Missing --source-ref');
  return options;
}

function git(sourceRepo, args) {
  return execFileSync('git', ['-C', sourceRepo, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  }).trimEnd();
}

function show(sourceRepo, sourceRef, file) {
  return git(sourceRepo, ['show', `${sourceRef}:${file}`]);
}

function scalar(value) {
  const trimmed = value.trim();
  if (trimmed === '[]') return [];
  if (trimmed === 'null') return null;
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) return JSON.parse(trimmed);
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) return trimmed.slice(1, -1).replaceAll("''", "'");
  return trimmed;
}

function parseActiveTerms(text) {
  const targetMatch = text.match(/^targetCount:\s*(\d+)$/m);
  if (!targetMatch) fail('active-terms.yaml is missing targetCount');
  const terms = [...text.matchAll(/^\s{2}-\s+([a-z0-9]+(?:-[a-z0-9]+)*)$/gm)].map((match) => match[1]);
  if (Number(targetMatch[1]) !== terms.length) fail('active-terms targetCount does not match its list');
  if (new Set(terms).size !== terms.length) fail('active-terms contains duplicate IDs');
  return terms;
}

function parseFrontmatter(text, file) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) fail(`${file} has invalid frontmatter boundaries`);
  const data = {};
  let listKey = null;

  for (const line of match[1].split('\n')) {
    const property = line.match(/^([A-Za-z][A-Za-z0-9]*):(?:\s*(.*))?$/);
    if (property) {
      const [, key, raw = ''] = property;
      listKey = null;
      if (!ALLOWED_FIELDS.includes(key)) continue;
      if (['quests', 'aliases', 'sources'].includes(key)) {
        data[key] = raw ? scalar(raw) : [];
        listKey = Array.isArray(data[key]) && raw === '' ? key : null;
      } else {
        data[key] = scalar(raw);
      }
      continue;
    }

    const item = line.match(/^\s*-\s+(.+)$/);
    if (item && listKey) data[listKey].push(scalar(item[1]));
  }

  for (const key of ALLOWED_FIELDS) {
    if (!(key in data)) fail(`${file} is missing required field ${key}`);
  }
  return { data, body: match[2] };
}

function parseBody(body, file) {
  const match = body.trimStart().match(
    /^## Simple English\s+([\s\S]*?)\s+## 中文解释\s+([\s\S]*?)\s+## Example\s+([\s\S]*?)\s*$/
  );
  if (!match) fail(`${file} does not have the expected three content sections`);
  const exampleParts = match[3].trim().split(/\n\s*\n/).map((value) => value.trim()).filter(Boolean);
  if (exampleParts.length !== 2) fail(`${file} must have one English and one Chinese example paragraph`);
  return {
    simpleEnglish: match[1].trim(),
    chinese: match[2].trim(),
    example: exampleParts[0],
    exampleZh: exampleParts[1]
  };
}

function parseTerm(text, expectedId) {
  const file = `dictionary/${expectedId}.md`;
  const { data, body } = parseFrontmatter(text, file);
  if (data.id !== expectedId) fail(`${file} id does not match its active-term ID`);
  return { ...data, ...parseBody(body, file) };
}

function parseRelationBlock(block) {
  const relation = { terms: [], descriptionEn: '', descriptionZh: '', sources: [] };
  let section = 'terms';

  for (const line of block.split('\n').slice(1)) {
    const descriptionEn = line.match(/^\s{2}descriptionEn:\s*(.*)$/);
    const descriptionZh = line.match(/^\s{2}descriptionZh:\s*(.*)$/);
    if (descriptionEn) {
      relation.descriptionEn = descriptionEn[1];
      section = 'descriptionEn';
      continue;
    }
    if (descriptionZh) {
      relation.descriptionZh = descriptionZh[1];
      section = 'descriptionZh';
      continue;
    }
    if (/^\s{2}sources:\s*$/.test(line)) {
      section = 'sources';
      continue;
    }

    const item = line.match(/^\s{2}-\s+(.+)$/);
    if (item && section === 'terms') relation.terms.push(scalar(item[1]));
    else if (item && section === 'sources') relation.sources.push(scalar(item[1]));
    else if (/^\s{4}\S/.test(line) && ['descriptionEn', 'descriptionZh'].includes(section)) {
      relation[section] += ` ${line.trim()}`;
    }
  }

  if (relation.terms.length !== 2) fail(`Invalid relation terms: ${JSON.stringify(relation.terms)}`);
  if (!relation.descriptionEn || !relation.descriptionZh || relation.sources.length === 0) {
    fail(`Incomplete relation: ${relation.terms.join(' / ')}`);
  }
  return relation;
}

function parseRelations(text) {
  const normalized = text.replace(/^---\n/, '');
  return normalized
    .split(/(?=^- terms:\s*$)/m)
    .map((block) => block.trimEnd())
    .filter(Boolean)
    .map(parseRelationBlock);
}

function writeJson(file, value) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

const options = parseArguments(process.argv.slice(2));
const sourceRepo = resolve(options['source-repo']);
const requestedRef = options['source-ref'];
const sourceRef = git(sourceRepo, ['rev-parse', requestedRef]);
if (sourceRef !== EXPECTED_SOURCE_REF) fail(`Expected source ref ${EXPECTED_SOURCE_REF}, received ${sourceRef}`);

const activeIds = parseActiveTerms(show(sourceRepo, sourceRef, 'data/active-terms.yaml'));
const activeSet = new Set(activeIds);
const terms = activeIds.map((id) => parseTerm(show(sourceRepo, sourceRef, `dictionary/${id}.md`), id));
const allRelations = parseRelations(show(sourceRepo, sourceRef, 'data/relations.yaml'));
const relations = allRelations.filter((relation) => relation.terms.every((id) => activeSet.has(id)));

if (terms.length !== EXPECTED_TERM_COUNT) fail(`Expected ${EXPECTED_TERM_COUNT} terms, found ${terms.length}`);
if (relations.length !== EXPECTED_RELATION_COUNT) {
  fail(`Expected ${EXPECTED_RELATION_COUNT} relations, found ${relations.length}`);
}

const sourceIds = [...new Set([
  ...terms.flatMap((term) => term.sources),
  ...relations.flatMap((relation) => relation.sources)
])].sort();
const questCounts = {
  marketOnly: terms.filter((term) => term.quests.length === 1 && term.quests[0] === 'market-marshes').length,
  duskyOnly: terms.filter((term) => term.quests.length === 1 && term.quests[0] === 'dusky-dunes').length,
  shared: terms.filter((term) => term.quests.length === 2).length
};

const targetRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const contentDir = resolve(targetRoot, 'content');
mkdirSync(contentDir, { recursive: true });
writeJson(resolve(contentDir, 'public-terms.json'), terms);
writeJson(resolve(contentDir, 'public-relations.json'), relations);
writeJson(resolve(contentDir, 'migration-manifest.json'), {
  version: 1,
  migratedOn: '2026-08-27',
  source: {
    repositoryPath: sourceRepo,
    repositoryUrl: 'https://github.com/iBlinkQ/ai-quest-dictionary.git',
    ref: sourceRef,
    inputs: [
      'data/active-terms.yaml',
      'data/relations.yaml',
      'dictionary/<active-id>.md',
      'research/sources.md'
    ]
  },
  selection: 'frontend-active-subset',
  counts: {
    terms: terms.length,
    relations: relations.length,
    ...questCounts,
    sourceIds: sourceIds.length
  },
  sourceIds,
  transformations: [
    'Kept only IDs in data/active-terms.yaml.',
    'Kept only relations whose two endpoints are active terms.',
    'Converted Markdown and YAML content into standalone JSON.',
    'Removed image and imageFocus fields; no image assets were migrated.'
  ],
  excluded: [
    '91 non-active production terms and their non-public relations',
    'all image metadata, image files, image-review assets and uncommitted source changes',
    'the source repository Cairn, application code, dependencies, build configuration and Git history'
  ],
  sourceLicenseStatus: 'No LICENSE file exists at the source ref; preserve provenance and decide publication terms separately.'
});

console.log(`MIGRATION_OK terms=${terms.length} relations=${relations.length} sourceRef=${sourceRef}`);
