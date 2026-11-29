import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export function addTrialEntry(html, id, source) {
  const project = source?.match(/^flamo-projects\/([\w-]+)\//)?.[1] || id;
  const href = project ? '/studio/?riff=' + encodeURIComponent(project) : '/riffs/projects/';
  const anchor=id?'<a class="flamo-co-trigger" data-co-create="work"':'<a class="hero-newsletter"';
  if (!html.includes(anchor)) throw Error('Missing trial entry placement: '+(id||'gallery'));
  const link='<a class="'+(id?'flamo-co-trigger':'hero-newsletter')+'" href="'+href+'" data-zh="'+(id?'试改此工程':'试改开源工程')+'">'+(id?'Edit a copy':'Edit an open project')+'</a> ';
  return html.replace(anchor,link+anchor);
}

export async function buildProjectList(root, out) {
  const projects = (await readdir(join(root,'flamo-projects'), {withFileTypes:true})).filter(file => file.isDirectory()).map(file => file.name).sort();
  const links = projects.map(id => {
    if (!/^[\w-]{1,80}$/.test(id)) throw Error('Invalid project name');
    return '<li><a href="/studio/?riff=' + id + '">' + id + '</a></li>';
  }).join('');
  await mkdir(join(out,'projects'), {recursive:true});
  await writeFile(join(out,'projects/index.html'), '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Open projects · Flamo Riffs</title><link rel="stylesheet" href="/riffs/common/riffs.css"><script type="module" src="/account-nav.js"></script><script type="module" src="/riffs/common/riffs-shell.js"></script><header data-riffs-header></header><main class="riffs-wrap" id="main"><h1 data-zh="试改开源工程">Edit an open project</h1><ul>'+links+'</ul></main><footer data-riffs-footer></footer></html>');
}

export async function buildTrialArchives(root,out,revision) {
  const framework=resolve(process.env.RIFFS_FRAMEWORK_ROOT || join(root,'../flamo'));
  const temp=await mkdtemp(join(tmpdir(),'riffs-projects-'));
  try {
    const tar=join(temp,'projects.tar');
    execFileSync('git',['archive','--format=tar','--output='+tar,revision,'flamo-projects'],{cwd:root});
    const files=join(temp,'src');await mkdir(files);
    execFileSync('tar',['-xf',tar,'-C',files]);
    execFileSync('bun',[join(framework,'scripts/build-riffs-projects.ts'),join(files,'flamo-projects'),join(out,'projects')],{cwd:framework,stdio:'inherit'});
  } finally {await rm(temp,{recursive:true,force:true});}
}
