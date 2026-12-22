import test from 'node:test';import assert from 'node:assert/strict';
import {readApiResponse,ApiResponseError} from '../lib/api-response.ts';
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8'}});
test('API response preserves JSON payloads and permission failures',async()=>{
 assert.deepEqual(await readApiResponse(json({ok:true})),{ok:true});
 await assert.rejects(()=>readApiResponse(json({error:'Sign in to continue'},401)),e=>e instanceof ApiResponseError&&e.status===401&&!e.retryable&&e.message==='Sign in to continue');
});
test('HTML and malformed successful responses become recoverable errors without leaking markup',async()=>{
 for(const response of [new Response('<html>gateway</html>',{headers:{'content-type':'text/html'}}),new Response('<broken>',{headers:{'content-type':'application/json'}}),new Response('gateway',{status:503})]){
  await assert.rejects(()=>readApiResponse(response),e=>e instanceof ApiResponseError&&e.retryable&&![...'<>{}'].some(c=>e.message.includes(c)));
 }
});
test('HTML gateway denials cannot masquerade as application permission failures',async()=>{
 await assert.rejects(()=>readApiResponse(new Response('<html>forbidden</html>',{status:403,headers:{'content-type':'text/html'}})),e=>e.status===502&&e.retryable);
});
