// Riffs builds the public catalog from the owning libraries. Packages are content addressed.
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, readdir, realpath } from 'node:fs/promises';
import { dirname, join, resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildAlertMobilePack } from './design-library/alert-mobile.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = async path => JSON.parse(await readFile(path, 'utf8'));

async function readPack(dir) {
  const base = await realpath(dir);
  const bytes = await readFile(join(base, 'checksums.json'));
  const entries = { 'checksums.json': bytes };
  const sums = JSON.parse(bytes);
  if (sums.algorithm !== 'sha256') throw Error('Unsupported pack checksum algorithm');
  for (const [name, expected] of Object.entries(sums.files)) {
    if (!name.split('/').every(segment => /^[a-zA-Z0-9_.-]+$/.test(segment) && segment !== '.' && segment !== '..')) throw Error('Invalid pack path ' + name);
    const file = await realpath(join(base, name));
    const rel = relative(base, file);
    if (isAbsolute(rel) || rel.split(sep).join('/') !== name) throw Error('Unexpected pack file ' + name);
    const data = await readFile(file);
    if (hash(data) !== expected) throw Error('Pack checksum mismatch: ' + name);
    entries[name] = data;
  }
  return { manifest: JSON.parse(entries['manifest.json']), entries };
}

export async function buildOfficialLibrary(out, { revision = 'working-tree', reviewRegistry } = {}) {
  const blobs = join(out, 'blobs'), packages = join(out, 'packages');
  await Promise.all([mkdir(blobs, { recursive: true }), mkdir(packages, { recursive: true })]);
  const assets = [];
  async function addFiles(meta, entries) {
    const files = [];
    for (const path of Object.keys(entries).sort()) {
      const data = entries[path], sha256 = hash(data);
      await writeFile(join(blobs, sha256 + '.bin'), data);
      files.push({ path, sha256, bytes: data.length });
    }
    const descriptor = Buffer.from(JSON.stringify({ schemaVersion: 1, ref: meta.ref, files }));
    const digest = hash(descriptor);
    await writeFile(join(packages, digest + '.json'), descriptor);
    assets.push({ ...meta, digest, bytes: files.reduce((total, f) => total + f.bytes, 0) });
  }
  async function addDesign({ manifest: m, entries }, extra) {
    await addFiles({ assetType: 'visual-resource', id: m.resourceId, ref: m.resourceRef, version: m.version,
      name: m.name, summary: m.name, tags: m.classification.tags, roles: m.classification.roles,
      visualKind: m.kind, designLanguage: m.classification.designLanguage, platformFamily: m.classification.platformFamily,
      author: m.classification.publisher, cases: [], capabilities: [], ...extra }, entries);
  }
  await addDesign(buildAlertMobilePack(), { action: 'use-template', attribution: 'Flamo procedural mobile operations template', tags: ['告警中心','告警详情','告警','alert','operations','mobile'] });
  if (reviewRegistry) {
    const { candidates } = await json(join(root, 'design-library/migration.json'));
    for (const candidate of candidates) {
      const pack = await readPack(join(reviewRegistry, candidate.id, candidate.version));
      if (pack.manifest.resourceRef !== 'flamo://design-resources/' + candidate.id + '@' + candidate.version) throw Error('Migration identity mismatch');
      await addDesign(pack, { action: candidate.action, exportName: candidate.exportName, review: candidate.review });
    }
  }
  const cases = await json(join(root, 'interaction-examples.json'));
  for (const name of (await readdir(join(root, 'motion-library'), { withFileTypes: true })).filter(d => d.isDirectory())) {
    const dir = join(root, 'motion-library', name.name);
    for (const ver of (await readdir(dir, { withFileTypes: true })).filter(d => d.isDirectory())) {
      const versionDir = join(dir, ver.name);
      const meta = await json(join(versionDir, 'asset.json'));
      if (meta.id !== name.name || meta.version !== ver.name || meta.ref !== 'flamo://motions/' + name.name + '@' + ver.name
        || !/^[\w.-]+\.js$/.test(meta.entry) || !meta.cases.every(id => Object.hasOwn(cases, id))) throw Error('Invalid motion manifest: ' + versionDir);
      await addFiles(meta, { [meta.entry]: await readFile(join(versionDir, meta.entry)) });
    }
  }
  const interactions = await json(join(root, 'interaction-library/catalog/interactions.index.json'));
  for (const b of interactions.assets) {
    assets.push({ assetType: 'behavior', ref: b.name + '@' + b.version, id: b.id, version: b.version, name: b.name,
      summary: b.summary, tags: [...(b.triggers || []), ...(b.events || [])], roles: b.roles || [], capabilities: b.capabilities || [],
      author: b.publisher, tier: b.tier, lifecycle: b.lifecycle, cases: (b.examples || []).filter(id => Object.hasOwn(cases, id)),
      action: 'bind-behavior', packageRef: b.packageRef, source: 'interaction-library/' + b.source,
      ...(b.behaviorRef && { behaviorRef: b.behaviorRef }), ...(b.contract && { contract: 'interaction-library/' + b.contract }),
      ...(b.recipe && { recipe: 'interaction-library/' + b.recipe }) });
  }
  const refs = new Set();
  for (const asset of assets) {
    if (refs.has(asset.ref)) throw Error('Duplicate official asset ' + asset.ref);
    refs.add(asset.ref);
  }
  const versions = await json(join(root, 'official-library/versions.json'));
  const downloads = new Map(assets.filter(asset => asset.digest && !asset.review).map(asset => [asset.ref, asset.digest]));
  for (const [ref, digest] of Object.entries(versions)) {
    if (downloads.get(ref) !== digest) throw Error('Missing or changed immutable Riffs version: ' + ref);
  }
  for (const ref of downloads.keys()) {
    if (!Object.hasOwn(versions, ref)) throw Error('Record the new version and digest before building: ' + ref + ' ' + downloads.get(ref));
  }
  assets.sort((a, b) => a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : 0);
  const catalog = { schemaVersion: 1, kind: 'flamo.riffs-library', revision, assets };
  await writeFile(join(out, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
  return catalog;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [out, reviewRegistry] = process.argv.slice(2);
  if (!out) throw Error('Usage: node official-library.mjs OUTPUT [LOCAL_REVIEW_REGISTRY]');
  const catalog = await buildOfficialLibrary(resolve(out), { reviewRegistry });
  console.log('Built ' + catalog.assets.length + ' official library entries');
}
