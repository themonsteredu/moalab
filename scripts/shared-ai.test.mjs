import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allowedCaller,createHandler} from '../supabase/functions/moakit-ai-key/core.mjs';
const claims={owner:'themonsteredu',owner_id:'team_XboDIrxx45loHnmZwo54PKam',project:'3class',project_id:'prj_2CkId4Qskd3OTpBi4Pz3rnGXiS3B',environment:'production',sub:'owner:themonsteredu:project:3class:environment:production'};
const req=(action='status',token='test')=>new Request('https://example.test',{method:'POST',headers:{'x-moakit-oidc':token},body:JSON.stringify({action})});
test('only the specific team project production identity is allowed',()=>{
 assert.equal(allowedCaller(claims),true);
 for(const [k,v] of [['owner_id','other'],['owner','other'],['project_id','other'],['project','exam-maker'],['environment','preview'],['sub','owner:other:project:3class:environment:production']])assert.equal(allowedCaller({...claims,[k]:v}),false);
});
test('missing, invalid or unapproved identity never reads the key',async()=>{
 let reads=0;
 const handler=createHandler({verifyToken:async()=>{throw Error('bad signature')},readKey:async()=>{reads++}});
 assert.equal((await handler(req('key',''))).status,401);
 assert.equal((await handler(req('key'))).status,401);
 const denied=createHandler({verifyToken:async()=>({...claims,environment:'preview'}),readKey:async()=>{reads++}});
 assert.equal((await denied(req('key'))).status,403);assert.equal(reads,0);
});
test('status is redacted, storage is read fresh after rotation and deletion',async()=>{
 let key='sk-ant-first';const handler=createHandler({verifyToken:async()=>claims,readKey:async()=>key});
 const status=await handler(req());assert.deepEqual(await status.json(),{configured:true});assert.equal(status.headers.get('cache-control'),'no-store');assert.equal(status.headers.get('access-control-allow-origin'),null);
 assert.deepEqual(await (await handler(req('key'))).json(),{key});
 key='sk-ant-replaced';assert.deepEqual(await (await handler(req('key'))).json(),{key});
 key=null;assert.deepEqual(await (await handler(req('key'))).json(),{key:null});
 assert.deepEqual(await (await handler(req())).json(),{configured:false});
});
test('unknown actions and storage exceptions cannot leak key material',async()=>{
 let reads=0;const handler=createHandler({verifyToken:async()=>claims,readKey:async()=>{reads++;throw Error('sk-ant-secret')}});
 assert.equal((await handler(req('save'))).status,400);assert.equal(reads,0);
 const bad=await handler(req('key'));assert.equal(bad.status,503);assert.doesNotMatch(await bad.text(),/sk-ant-secret/);
});
