// SPDX-License-Identifier: MIT
// Lock upstream dependencies by hash; publish only verified same-origin files.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join,dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
export function validateVendor(m){
  if(m?.version!=='0.160.0'||m.base!=='https://unpkg.com/three@0.160.0/'||!Array.isArray(m.files)||m.files.length!==6)throw new Error('Unexpected dependency lock.');
  const targets=new Set();
  for(const entry of m.files){
    if(!Array.isArray(entry)||entry.length!==3)throw new Error('Invalid dependency entry.');
    const [source,target,sha]=entry;
    for(const path of [source,target])if(typeof path!=='string'||!path||path.startsWith('/')||path.split('/').some(s=>!s||s==='.'||s==='..')||/[^a-zA-Z0-9._/-]/.test(path))throw new Error('Unsafe dependency path.');
    if(!/^[a-f0-9]{64}$/.test(sha)||targets.has(target))throw new Error('Invalid dependency identity.');
    targets.add(target);
  }
  if(!targets.has('THREE-LICENSE.txt'))throw new Error('Missing licence.');
  return m;
}
export async function stageVendor(site,lockPath){
  const m=validateVendor(JSON.parse(await readFile(lockPath,'utf8')));
  for(const [source,target,sha] of m.files){
    const response=await fetch(m.base+source,{redirect:'error',signal:AbortSignal.timeout(60000)});
    if(!response.ok)throw new Error(`Dependency download failed: ${response.status}`);
    const data=Buffer.from(await response.arrayBuffer());
    if(createHash('sha256').update(data).digest('hex')!==sha)throw new Error(`Dependency hash mismatch: ${target}`);
    const path=join(site,'linux-screen','vendor',target);
    await mkdir(dirname(path),{recursive:true});await writeFile(path,data);
  }
  console.log('Staged six checksum-verified Three.js files, including licence.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.argv[2]||!process.argv[3])throw new Error('Usage: stage-linux-vendor.mjs SITE_DIR LOCK');
  await stageVendor(resolve(process.argv[2]),resolve(process.argv[3]));
}
