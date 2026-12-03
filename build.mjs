// Build the public gallery and its portable, editable project downloads.
import { cp, mkdir, readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { relocateExport } from './html-examples/relocate-export.mjs';
import { hostOfflinePage } from './html-examples/host-offline-page.mjs';
import { buildInteractionExamples, verifyPublishedSources } from './interaction-examples.mjs';
import { addTrialEntry, buildProjectList, buildTrialArchives } from './trial-projects.mjs';
import { addCoCreateEntry } from './html-examples/co-create-entry.mjs';
import { buildOfficialLibrary } from './official-library.mjs';
const source = fileURLToPath(new URL('./html-examples/',import.meta.url));
const out = process.env.RIFFS_BUILD_DIR ? resolve(process.env.RIFFS_BUILD_DIR) : fileURLToPath(new URL('./dist/',import.meta.url));
const root = dirname(resolve(source));
if (process.argv.includes('--release') && !process.env.RIFFS_RELEASE_COMMIT) throw Error('Set RIFFS_RELEASE_COMMIT to the published GitHub commit');
const catalog = await buildInteractionExamples(root,process.env.RIFFS_RELEASE_COMMIT);
if (process.env.RIFFS_RELEASE_COMMIT) {
  const sources = execFileSync('git', ['ls-files','-co','--exclude-standard','-z','--','design-library',
    'motion-library','official-library','official-library.mjs','interaction-library/catalog/interactions.index.json','build.mjs'],
    {cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
  await verifyPublishedSources(root, catalog, sources);
}
async function copy(path, dest = path) {
  await mkdir(dirname(join(out,dest)),{recursive:true});
  await cp(join(source,path),join(out,dest),{recursive:true});
}
for (const path of ['home','common/riffs-shell.js','common/product-language.js','common/riffs-language.js','common/language-picker.css','common/riffs.css','common/favicon.png','common/logo.png','common/component-viewport.js','common/flamo-runtime','pipe/index.html','pipe/styles.css','pipe/demo.js','pipe/preview-viewport.js','pipe/pipe.mp4','pipe/pipe-preview.mp4','pipe/pipe-poster.jpg']) await copy(path);
await copy('home/index.html','index.html');
await copy('favicon.ico');
await copy('common/demo-screen.js');
await copy('common/work-toolbar.css');
await copy('common/cdn-config.js');
for (const [page, component, hostFiles] of [
  ['shumei', 'flamo-coal-system', ['coal-slots.js', 'robot-template.js']],
  ['jianpan', 'flamo-jianpan', ['monitor.css', 'trend.js', 'beng-green.png', 'beng-red.png', 'feng-green.png', 'feng-red.png', 'fire-burning.gif', 'smoke.gif']],
]) {
  for (const file of ['index.html', 'demo.js', page+'-preview.mp4', page+'-poster.jpg', ...hostFiles]) {
    await copy(page+'/'+file);
  }
  const componentDist = page+'/'+component+'-web-component/dist';
  for (const file of [component+'.js', component+'.loader.js', 'cdn-config.js', 'component-loading.css', 'component-resources.js', 'assets', 'interactions', 'resources']) {
    await copy(componentDist+'/'+file);
  }
}
await copy('MasterWind/masterwind-preview.mp4','masterwind/masterwind-preview.mp4');
await copy('MasterWind/masterwind-poster.jpg','masterwind/masterwind-poster.jpg');
await copy('dandelion/dandelion-preview.mp4');
await copy('dandelion/dandelion-poster.jpg');
await copy('motion/motion-preview.mp4');
await copy('motion/motion-poster.jpg');
await copy('electrolyser/electrolyser-preview.mp4');
await copy('electrolyser/electrolyser-poster.jpg');
await copy('counter/counter-preview.mp4');
await copy('counter/counter-poster.jpg');
await copy('cardShuffle/card-shuffle-preview.mp4', 'card-shuffle/card-shuffle-preview.mp4');
await copy('cardShuffle/card-shuffle-poster.jpg', 'card-shuffle/card-shuffle-poster.jpg');
await copy('glassFolder/glass-folder-preview.mp4', 'glass-folder/glass-folder-preview.mp4');
await copy('glassFolder/glass-folder-poster.jpg', 'glass-folder/glass-folder-poster.jpg');
await copy('electroWave/electro-wave-preview.mp4', 'electro-wave/electro-wave-preview.mp4');
await copy('electroWave/electro-wave-poster.jpg', 'electro-wave/electro-wave-poster.jpg');
await copy('softScrollY/soft-scroll-y-preview.mp4', 'soft-scroll-y/soft-scroll-y-preview.mp4');
await copy('softScrollY/soft-scroll-y-poster.jpg', 'soft-scroll-y/soft-scroll-y-poster.jpg');
await copy('softScrollX/soft-scroll-x-preview.mp4', 'soft-scroll-x/soft-scroll-x-preview.mp4');
await copy('softScrollX/soft-scroll-x-poster.jpg', 'soft-scroll-x/soft-scroll-x-poster.jpg');
await copy('loveTrip/love-trip-preview.mp4', 'love-trip/love-trip-preview.mp4');
await copy('loveTrip/love-trip-poster.jpg', 'love-trip/love-trip-poster.jpg');
await copy('waterColor/watercolor-preview.mp4', 'watercolor/watercolor-preview.mp4');
await copy('waterColor/watercolor-poster.jpg', 'watercolor/watercolor-poster.jpg');
// The offline exports embed binary data as Windows-1252 text. The web host serves HTML as UTF-8.
for (const [file, destination] of [
  ['MasterWind/MasterWind.html', 'masterwind/index.html'],
  ['dandelion/Dandelion · meadow.html', 'dandelion/index.html'],
  ['motion/index.html', 'motion/index.html'],
  ['electrolyser/index.html', 'electrolyser/index.html'],
  ['counter/index.html', 'counter/index.html'],
  ['cardShuffle/playable.html', 'card-shuffle/index.html'],
  ['glassFolder/index.html', 'glass-folder/index.html'],
  ['electroWave/index.html', 'electro-wave/index.html'],
  ['softScrollY/index.html', 'soft-scroll-y/index.html'],
  ['softScrollX/index.html', 'soft-scroll-x/index.html'],
  ['loveTrip/index.html', 'love-trip/index.html'],
  ['waterColor/index.html', 'watercolor/index.html'],
]) {
  await writeFile(join(out, destination), hostOfflinePage(await readFile(join(source, file)), destination.split('/')[0]));
}
const game='saltline/flamo-saltline-web-component/';
const gameManifest=JSON.parse(await readFile(join(source,game,'manifest.json'),'utf8'));
const gameVersion=gameManifest.packaging.artifactRevision;
if(!/^local-[a-f0-9]+$/.test(gameVersion)) throw Error('Invalid Saltline export revision');
const publicGame='saltline/'+gameVersion+'/';
await copy('saltline/saltline-poster.jpg');
await copy('saltline/saltline-preview.mp4');
await copy(game+'manifest.json',publicGame+'manifest.json');
const gameHost=await readFile(join(source,'saltline/index.html'),'utf8');
await writeFile(join(out,'saltline/index.html'),gameHost.replaceAll('./flamo-saltline-web-component/','./'+gameVersion+'/'));
for (const path of ['component-integration.js','component-resources.js','component-loading.css','interactions','resources','assets']) await copy(game+'dist/'+path,publicGame+'dist/'+path);
for (const path of ['flamo-saltline.js','interactions/bundle.js']) {
  const file = game+'dist/'+path;
  await writeFile(join(out,publicGame+'dist/'+path), relocateExport(file,await readFile(join(source,file),'utf8')));
}
for (const id of ['1','2','3','4','group']) {
  const tag = 'flamo-pipe-' + id;
  const ws = 'pipe/' + tag + '-web-component/';
  await copy(ws+'manifest.json');
  for (const file of await readdir(join(source,ws,'dist'), {withFileTypes:true})) {
    if (file.name.endsWith('.d.ts') || file.name.endsWith('.map')) continue;
    if (!file.isDirectory() && !['cdn-config.js','component-integration.js','component-resources.js','component-loading.css',tag+'.js'].includes(file.name)) continue;
    const name = ws+'dist/'+file.name;
    if (file.name === 'cdn-config.js' || file.name === tag+'.js') {
      const data = await readFile(join(source,name),'utf8');
      await mkdir(dirname(join(out,name)),{recursive:true});
      await writeFile(join(out,name),relocateExport(name,data));
    } else await copy(name);
  }
}
await mkdir(join(out,'interaction-library'),{recursive:true});
const hostedWorks = new Map(catalog.examples.map(({id,title})=>[id,title]));
// Archived industrial works still have public detail URLs outside the gallery.
for (const [id,title] of [['shumei','Coal Handling Monitor'],['jianpan','Power Plant Monitor'],['electrolyser','600 kA Electrolysis Cell']])
  if (!hostedWorks.has(id)) hostedWorks.set(id,title);
for (const [id,title] of hostedWorks) {
  const page = await stat(join(out,id,'index.html')).catch(()=>null);
  if (!page?.isFile() || !page.size) throw Error('Missing staged gallery page: '+id);
  const path = join(out,id,'index.html');
  await writeFile(path,addTrialEntry(addCoCreateEntry(await readFile(path,'utf8'),id,title),id,catalog.examples.find(item=>item.id===id)?.source));
}
for (const path of [join(out,'index.html'),join(out,'home/index.html')])
  await writeFile(path,addCoCreateEntry(await readFile(path,'utf8')));
await buildProjectList(root, out);
if (process.argv.includes('--release') || process.env.RIFFS_FRAMEWORK_ROOT) await buildTrialArchives(root,out,process.env.RIFFS_RELEASE_COMMIT || 'HEAD');
await writeFile(join(out,'interaction-library/cases.json'),JSON.stringify(catalog,null,2)+'\n');
// Rebase host-owned URLs after materializing standalone exports. Leave embedded project bytes intact.
const directories = (await readdir(out, {withFileTypes:true})).filter(entry => entry.isDirectory() && entry.name !== 'projects').map(entry => entry.name);
const localPath = new RegExp("([\"'`(=])/(" + directories.join('|') + "|favicon[.]ico)(?=[/\"'`?#)])", 'g');
async function mountGallery(directory) {
  for (const item of await readdir(directory, {withFileTypes:true})) {
    const file = join(directory,item.name);
    if (item.isDirectory()) {
      if (!['flamo-runtime','assets','resources','flamo-projects','projects'].includes(item.name)) await mountGallery(file);
      continue;
    }
    if (!/\.(?:html|js|css|json)$/.test(item.name)) continue;
    const original = await readFile(file,'utf8');
    const rebase = text => text.replaceAll('https://riffs.flamo.dev','https://flamo.dev/riffs')
      .replace(localPath, '$1/riffs/$2').replaceAll('href="/"', 'href="/riffs/"');
    // Single-file exports carry compressed bytes in inert script elements.
    let mounted = item.name.endsWith('.html') && original.includes('application/octet-stream')
      ? original.split(/(<script\b[^>]*type=["']application\/octet-stream["'][^>]*>[\s\S]*?<\/script>)/gi)
        .map((part,index)=>index%2 ? part : rebase(part)).join('')
      : rebase(original);
    if (item.name.endsWith('.html') && !mounted.includes('src="/account-nav.js"')) {
      mounted = mounted.replace('</title>', '</title><script type="module" src="/account-nav.js"></script>');
      if (!mounted.includes('data-riffs-header')) mounted = mounted.replace('<riffs-language-picker', '<flamo-account-nav></flamo-account-nav><riffs-language-picker');
    }
    if (mounted !== original) await writeFile(file,mounted);
  }
}
await mountGallery(out);
const library = await buildOfficialLibrary(join(out, 'library'), { revision: catalog.revision });
for (const file of ['index.html', 'browse.js']) {
  await cp(join(root, 'official-library', file), join(out, 'library', file));
}
const assetLink = href => '<a class="flamo-co-trigger" href="' + href + '" data-zh="官方资产库">Official assets</a> ';
for (const file of ['index.html', 'home/index.html']) {
  const target = join(out, file);
  const html = await readFile(target, 'utf8');
  await writeFile(target, html.replace('<a class="flamo-co-trigger"', assetLink('/riffs/library/') + '<a class="flamo-co-trigger"'));
}
for (const id of new Set(library.assets.flatMap(asset => asset.cases))) {
  const target = join(out, id, 'index.html'), html = await readFile(target, 'utf8');
  await writeFile(target, html.replace('<a class="flamo-co-trigger"', assetLink('/riffs/library/?case=' + encodeURIComponent(id)) + '<a class="flamo-co-trigger"'));
}
// The official site supplies its live navigation around these static page sections.
for (const page of ['home', 'pipe']) {
  const html = await readFile(join(out, page, 'index.html'), 'utf8');
  const parts = html.match(/<head>([\s\S]*?)<\/head>\s*<body>([\s\S]*?)<header data-riffs-header>[\s\S]*?<\/header>([\s\S]*?)<\/body>/i);
  if (!parts) throw Error('Missing Riffs page landmarks in ' + page);
  const [, head, beforeHeader, content] = parts;
  const base = page === 'pipe' ? '/riffs/pipe/' : '/riffs/';
  await writeFile(join(out, page, 'head.inc'), '<base href="' + base + '">' + head);
  await writeFile(join(out, page, 'before-header.inc'), beforeHeader);
  await writeFile(join(out, page, 'content.inc'), content);
}
console.log('Built Flamo Riffs: '+out);

