import assert from 'node:assert/strict';
import { validName, reserve, createExchange } from './exchange.mjs';
for(const name of ['hello.txt','results.bin','test file.txt']) assert.equal(validName(name),true);
for(const name of ['','..','.','../x','a/b','a\\b','a\0b','a\nb']) assert.equal(validName(name),false);
const fail = () => new Error('quota');
const sizes = new Map(); reserve(sizes,1,16*1024*1024,fail); reserve(sizes,2,16*1024*1024,fail);
assert.throws(()=>reserve(sizes,3,1,fail),/quota/);
reserve(sizes,1,0,fail); assert.equal(sizes.get(1),16*1024*1024);
for(const size of [-1,NaN,Infinity,16*1024*1024+1]) assert.throws(()=>reserve(new Map(),1,size,fail));
const slots=new Map(Array.from({length:128},(_,i)=>[i,0]));
assert.throws(()=>reserve(slots,129,0,fail));
const removals=[];
class FsContract {setattr(){} remove(...args){removals.push(args);}}
createExchange(FsContract,Error).fs.remove('/guest.txt',false);
assert.deepEqual(removals,[['/guest.txt',false]]);
console.log('PASS: safe flat names, file/session quotas, high-water accounting, slot limit');
