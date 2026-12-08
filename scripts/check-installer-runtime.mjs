// @editedBy SherrySherry 2026-12-08
import { strict as assert } from 'node:assert';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root = resolve(process.argv[2]);
const bin = process.platform === 'win32' ? join(root,'runtime','win-x64','node.exe')
  : join(root,'runtime','darwin-'+process.arch,'node');
const ownerId = 'demo';
const entry = join(root, 'common', 'connect.mjs');
async function open() {
  const child = fork(entry, ['--qa-ipc'], {cwd:root,execPath:bin,execArgv:[],stdio:['ignore','ignore','ignore','ipc']});
  const exit = once(child,'exit');
  try {
    const [ready] = await Promise.race([
      once(child,'message',{signal:AbortSignal.timeout(30000)}),
      exit.then(()=>{throw Error('Installer exited before pairing')})
    ]);
    assert.equal(ready.type,'thunder.test.ready');
    const d=ready.descriptor, origin=new URL(d.baseUrl).origin;
    assert.equal(new URL(origin).hostname,'127.0.0.1');
    let token;
    async function post(path,body,paired) {
      const url=new URL(path,origin);
      assert.equal(url.origin,origin);
      const headers={'content-type':'application/json',origin:d.webOrigin};
      if(paired)headers[d.sessionHeader]=token;
      const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(10000)});
      return {status:r.status,value:await r.json()};
    }
    const probe={operation:'storage.status',input:{}};
    const denied=await post(d.requestPath,probe,false);assert.ok([401,403].includes(denied.status));
    const paired=await post(d.pairingPath,{code:ready.code},false);
    assert.equal(paired.status,200);token=paired.value.token;assert.ok(token);
    return {
      async call(operation,input={}) {
        const r=await post(d.requestPath,{operation,input},true);
        assert.ok(r.status>=200 && r.status<300,operation+' returned '+r.status);
        return r.value;
      },
      async close(){
        child.disconnect();
        const kill=setTimeout(()=>child.kill(),5000);
        try{await exit}finally{clearTimeout(kill)}
      }
    };
  }catch(e){child.kill();throw e}
}
let runtime=await open();
const ids=new Map();
try {
  const status=await runtime.call('storage.status');assert.ok(status.connected);
  for(const name of ['핑크','아빠','까페']){
    const created=await runtime.call('memory.create',{ownerId,value:{jjumName:name,type:'인물',summary:'합성 테스트'}});
    assert.equal(created.jjum.jjumName,name);assert.ok(created.jjum.jjumId);
    ids.set(name,created.jjum.jjumId);
  }
}finally{await runtime.close()}
runtime=await open();
try {
  const {jjums}=await runtime.call('memory.list',{ownerId});
  for(const [name,id] of ids)assert.ok(jjums.some(j=>j.jjumId===id && j.jjumName===name));
  const folder=join(root,'🧠장기기억저장소_feat.해마🧠','🪣쩜통🪣');
  const files=await readdir(folder,{recursive:true});
  assert.ok(files.some(f=>f.endsWith('.jj')));
  console.log('Passed native pairing and local Korean memory create/reload on '+process.platform+' '+process.arch);
}finally{await runtime.close()}
