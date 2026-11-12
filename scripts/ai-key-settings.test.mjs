import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

function compile(path, deps, extra={}) {
  const exports={};
  const js=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  runInNewContext(js,{exports,require:name=>{if(!(name in deps))throw Error(`unexpected import ${name}`);return deps[name]},Date,Request,Response,AbortSignal,...extra});
  return exports;
}
const identity=compile('src/lib/chatServer.ts',{'./chat':{}});
const token='11111111-1111-4111-8111-111111111111';
const key='sk-ant-new-key-for-unit-test-only';
function fixture({role='admin',expired=false,providerOk=true,writeError=null}={}) {
  let stored={hint:'old1',model:'existing-model',updated_at:'2026-11-12',value:'sk-ant-existing-test-key'};
  let keyReads=0,writes=0,providerCalls=0;
  const admin={from(table){
    const q={select(){return q},eq(k,v){q[k]=v;return q},
      async maybeSingle(){
        if(table==='sessions') return {data:q.token===token?{member_id:'admin-id',expires_at:new Date(Date.now()+(expired?-1:1)*86400000).toISOString(),member:{id:'admin-id',name:'test',role,active:true}}:null};
        if(table==='app_secrets'){keyReads++;return {data:stored}};
        throw Error('unexpected table');
      },
      update(){return q},
      insert(){return Promise.resolve({error:null})},
      upsert(value){writes++;if(!writeError)stored=value;return Promise.resolve({error:writeError})},
      delete(){writes++;stored=null;return q},
      then(resolve){resolve({error:null})},
    };return q;
  }};
  const api=compile('src/app/api/settings/ai/route.ts',{
    'next/server':{NextResponse:{json:(body,options)=>Response.json(body,options)}},
    '@/lib/supabaseAdmin':{getAdminClient:()=>admin},
    '@/lib/chatServer':identity,
    '@/lib/ai':{AI_MODEL_DEFAULT:'existing-model',resolveModel:m=>m||'existing-model'},
  },{fetch:async(url,options)=>{providerCalls++;assert.match(url,/api.anthropic.com\/v1\/models/);assert.equal(options.headers['x-api-key'],key);return {ok:providerOk,status:providerOk?200:401}}});
  return {api,state:()=>({stored,writes,keyReads,providerCalls})};
}
const req=(method,sessionToken='',body)=>new Request('https://moalab.test/api/settings/ai',{
  method,headers:{'x-actor-id':'admin-id','x-session-token':sessionToken,'Content-Type':'application/json'},
  ...(body && method==='POST'?{body:JSON.stringify(body)}:{}),
});
test('a forged actor id cannot read, save or delete the shared settings',async()=>{
 const f=fixture();for(const method of ['GET','POST','DELETE'])assert.equal((await f.api[method](req(method,'',{key}))).status,401);
 assert.equal(f.state().keyReads,0);assert.equal(f.state().writes,0);
});
test('expired sessions and teacher sessions cannot manage the shared key',async()=>{
 for(const [options,status] of [[{expired:true},401],[{role:'teacher'},403]]){
   const f=fixture(options);for(const method of ['GET','POST','DELETE'])assert.equal((await f.api[method](req(method,token,method==='POST'?{key}:null))).status,status);
   assert.equal(f.state().writes,0);assert.equal(f.state().keyReads,0);
 }
});
test('valid owner can save once and status only returns a hint',async()=>{
 const f=fixture();assert.equal((await f.api.POST(req('POST',token,{key}))).status,200);
 assert.equal(f.state().stored.value,key);assert.equal(f.state().providerCalls,1);
 const response=await f.api.GET(req('GET',token));const data=await response.json();assert.equal(data.configured,true);assert.equal(data.hint,key.slice(-4));assert.equal(data.value,undefined);assert.equal(data.key,undefined);
});
test('invalid replacement keeps previous key; storage errors are redacted',async()=>{
 const f=fixture({providerOk:false});assert.equal((await f.api.POST(req('POST',token,{key}))).status,400);assert.equal(f.state().stored.value,'sk-ant-existing-test-key');assert.equal(f.state().writes,0);
 const bad=fixture({writeError:{message:`detail ${key}`}});const response=await bad.api.POST(req('POST',token,{key}));assert.equal(response.status,400);assert.doesNotMatch(await response.text(),/sk-ant/);
});
