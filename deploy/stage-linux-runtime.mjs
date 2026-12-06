// SPDX-License-Identifier: MIT
// Assisted-by: Briar. Immutable release asset, hash-keyed cache, same-origin Pages files.
import {createHash} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {readFile,mkdir,mkdtemp,lstat,rename,copyFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {Readable,Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export function validateManifest(m){
  if(m?.schema!==1||!/^https:\/\/github\.com\/active-esl\/enclosure-concepts-site\/releases\/download\/[a-zA-Z0-9._-]+\/linux-screen-runtime\.tar\.gz$/.test(m.runtime?.url)) throw new Error('Unexpected runtime release URL.');
  if(!/^[a-f0-9]{64}$/.test(m.runtime.sha256)||!Number.isSafeInteger(m.runtime.bytes)||m.runtime.bytes<=0) throw new Error('Invalid runtime identity.');
  if(m.image?.sha256!=='b57506c53f7e22919b8dbc0cc21bd532dd2f8e6e06ffc614485b6ea8b033a221'||m.image.bytes!==244212736) throw new Error('Unexpected accepted image.');
  if(!/^https:\/\/github\.com\/active-esl\/enclosure-concepts-site\/releases\/download\/[a-zA-Z0-9._-]+\/linux-screen-sources\.tar\.gz$/.test(m.sources?.url)||!/^[a-f0-9]{64}$/.test(m.sources.sha256)) throw new Error('Missing corresponding-source identity.');
  return m;
}
export function validateMember(name){
  const clean=name.replace(/^\.\//,'').replace(/\/$/,'');
  if(name==='./')return;
  if(!clean||clean.startsWith('/')||clean.includes('\\')||clean.split('/').some(p=>p==='..'||p==='.'||!p)||/[\x00-\x1f\x7f]/.test(clean)) throw new Error('Unsafe archive member.');
  if(clean!=='briar-desktop-image.ext4'&&clean!=='unkernel-web'&&!clean.startsWith('unkernel-web/')) throw new Error('Unexpected archive member.');
}
export async function identity(path){
  const stat=await lstat(path);
  if(!stat.isFile()) throw new Error('Expected a regular artifact file.');
  const hash=createHash('sha256');
  for await(const chunk of createReadStream(path)) hash.update(chunk);
  return {bytes:stat.size,sha256:hash.digest('hex')};
}
async function matches(path,expected){
  try {const actual=await identity(path);return actual.bytes===expected.bytes&&actual.sha256===expected.sha256;}
  catch(error){if(error.code==='ENOENT')return false;throw error;}
}
export async function stage(siteDir,manifestPath){
  const manifest=validateManifest(JSON.parse(await readFile(manifestPath,'utf8')));
  const cache=join(process.env.RUNNER_TOOL_CACHE||tmpdir(),'aesl-linux-runtime');
  await mkdir(cache,{recursive:true});
  const archive=join(cache,`${manifest.runtime.sha256}.tar.gz`);
  if(!await matches(archive,manifest.runtime)){
    const scratch=await mkdtemp(join(cache,'download-'));
    const download=join(scratch,'runtime.tar.gz');
    const response=await fetch(manifest.runtime.url,{signal:AbortSignal.timeout(600000)});
    if(!response.ok||!response.body)throw new Error(`Runtime download failed: HTTP ${response.status}`);
    let received=0;
    const declaredSize=new Transform({transform(chunk,encoding,callback){
      received+=chunk.length;
      callback(received>manifest.runtime.bytes?new Error('Runtime exceeded its declared size.'):null,chunk);
    }});
    await pipeline(Readable.fromWeb(response.body),declaredSize,createWriteStream(download,{flags:'wx',mode:0o600}));
    if(!await matches(download,manifest.runtime))throw new Error('Downloaded runtime hash/size mismatch.');
    // Replace only this task's exact hash-keyed cache artifact after validation.
    await rename(download,archive);
  }
  const members=execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).trimEnd().split('\n');
  for(const name of members)validateMember(name);
  const listing=execFileSync('tar',['-tvzf',archive],{encoding:'utf8'}).trimEnd().split('\n');
  if(listing.some(line=>line[0]!=='d'&&line[0]!=='-'))throw new Error('Links and special files are not allowed in the runtime.');
  await mkdir(siteDir,{recursive:true});
  execFileSync('tar',['-xzf',archive,'--no-same-owner','--no-same-permissions','-C',siteDir]);
  if(!await matches(join(siteDir,'briar-desktop-image.ext4'),manifest.image)) throw new Error('Staged image differs from the accepted build.');
  await copyFile(manifestPath,join(siteDir,'linux-screen','runtime.json'));
  console.log(`Staged accepted Linux image from runtime ${manifest.runtime.sha256}.`);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.argv[2]||!process.argv[3])throw new Error('Usage: stage-linux-runtime.mjs SITE_DIR MANIFEST');
  await stage(resolve(process.argv[2]),resolve(process.argv[3]));
}
