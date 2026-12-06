// SPDX-License-Identifier: MIT
export function validName(name) {
  return typeof name === 'string' && name.length > 0 && name.length <= 160 &&
    name !== '.' && name !== '..' && !/[\x00-\x1f\x7f/\\]/.test(name);
}
// High-water allocation is charged until Reset, even after unlink/truncate.
// This also bounds unlinked files that are still open in the guest.
export function reserve(sizes, ino, size, fail) {
  if (!Number.isSafeInteger(size) || size < 0 || size > 16 * 1024 * 1024) throw fail();
  const next = Math.max(sizes.get(ino) ?? 0, size);
  let total = next;
  for (const [key,value] of sizes) if (key !== ino) total += value;
  if ((!sizes.has(ino) && sizes.size >= 128) || total > 32 * 1024 * 1024) throw fail();
  sizes.set(ino,next);
}
export function createExchange(MemoryFs, FsError) {
  const mem = new MemoryFs(), sizes = new Map();
  mem.setattr('/',{mode:0o777});
  const fail = () => new FsError('ENOSPC','Exchange capacity reached; download files and Reset.');
  function flat(path) {
    const name = path.replace(/^\//,'');
    if (!validName(name)) throw new FsError('EACCES','Only flat files are supported.');
  }
  function guard(handle) {
    const ino = handle.getattr().ino;
    return {
      read: (...args) => handle.read(...args),
      getattr: () => handle.getattr(),
      write(offset,data) {
        if (!Number.isSafeInteger(offset) || offset < 0) throw fail();
        reserve(sizes,ino,offset + data.length,fail);
        return handle.write(offset,data);
      },
      setattr(attr) {
        if (attr.size !== undefined) reserve(sizes,ino,Number(attr.size),fail);
        return handle.setattr(attr);
      },
    };
  }
  const fs = {
    getattr: path => mem.getattr(path),
    readdir: path => mem.readdir(path),
    open(path,flags) { flat(path); return guard(mem.open(path,flags)); },
    create(path,mode) {
      flat(path);
      // Check slot capacity before allocating even an empty inode.
      if (sizes.size >= 128) throw fail();
      const handle = mem.create(path,mode);
      reserve(sizes,handle.getattr().ino,0,fail);
      return guard(handle);
    },
    setattr(path,attr) {
      flat(path);
      if (attr.size !== undefined) reserve(sizes,mem.getattr(path).ino,Number(attr.size),fail);
      return mem.setattr(path,attr);
    },
    remove(path,dir=false) { flat(path); return mem.remove(path,dir); },
    rename(from,to) { flat(from); flat(to); return mem.rename(from,to); },
    statfs: () => mem.statfs(),
  };
  return {
    fs,
    onChange: fn => mem.onChange(fn),
    list: () => mem.readdir('/').filter(entry => entry.type === 'file').map(entry => ({
      name:entry.name,size:Number(mem.getattr('/'+entry.name).size),
    })),
    put(name,bytes) {
      if (!validName(name)) throw new Error('Unsupported filename.');
      if (mem.exists('/'+name)) throw new Error('That filename already exists. Choose a different name.');
      if (sizes.size >= 128 || bytes.length > 16 * 1024 * 1024) throw fail();
      // Reserve before allocating/copying data; a synthetic key covers the new file.
      const ticket = Symbol(); reserve(sizes,ticket,bytes.length,fail);
      try {
        mem.writeFile('/'+name,bytes,{mode:0o666});
        const ino = mem.getattr('/'+name).ino;
        sizes.delete(ticket); sizes.set(ino,bytes.length);
      } catch(error) { sizes.delete(ticket); throw error; }
    },
    read(name) { if(!validName(name)) throw new Error('Unsupported filename.'); return mem.readFile('/'+name); },
  };
}
