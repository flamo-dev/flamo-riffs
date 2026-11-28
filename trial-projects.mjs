import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export function addTrialEntry(html, id, source) {
  const project = source?.match(/^flamo-projects\/([\w-]+)\//)?.[1] || id;
  const href='https://flamo.dev/studio/?riff='+encodeURIComponent(project||'');
  const anchor=id?'<a class="flamo-co-trigger" data-co-create="work"':'<a class="hero-newsletter"';
  if (!html.includes(anchor)) throw Error('Missing trial entry placement: '+(id||'gallery'));
  const link='<a class="'+(id?'flamo-co-trigger':'hero-newsletter')+'" href="'+href+'" data-zh="'+(id?'试改此工程':'试改开源工程')+'">'+(id?'Edit a copy':'Edit an open project')+'</a> ';
  return html.replace(anchor,link+anchor);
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
