import {randomUUID,createHmac} from 'node:crypto';
import {z} from 'zod';
import {query,Client} from '../db';
import {User,staff} from '../auth';
import {audit,fail,id,person} from './common';

const candidate=z.object({candidate:z.string().max(8192),sdpMid:z.string().max(256).nullable().optional(),sdpMLineIndex:z.number().int().min(0).max(65535).nullable().optional(),usernameFragment:z.string().max(256).nullable().optional()}).strict();
const signalSchema=z.discriminatedUnion('type',[
 z.object({type:z.literal('screen'),sharing:z.boolean(),revision:z.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional()}).strict(),
 z.object({type:z.literal('offer'),sdp:z.string().min(1).max(30000)}).strict(),
 z.object({type:z.literal('answer'),sdp:z.string().min(1).max(30000)}).strict(),
 z.object({type:z.literal('candidate'),candidate}).strict(),
]);
const live="ended_at IS NULL AND created_at>now()-interval '2 hours' AND (accepted_at IS NOT NULL OR created_at>now()-interval '2 minutes')";

function iceServers(uid:string){
 const configured=JSON.parse(process.env.RTC_ICE_SERVERS??'[]');
 const secret=process.env.RTC_TURN_SECRET,urls=(process.env.RTC_TURN_URLS??'').split(',').map(s=>s.trim()).filter(Boolean);
 if(secret&&urls.length){
  const ttl=Math.min(86400,Math.max(3600,Number(process.env.RTC_TURN_TTL_SECONDS)||10800));
  const username=String(Math.floor(Date.now()/1000)+ttl)+':'+uid;
  configured.push({urls,username,credential:createHmac('sha1',secret).update(username).digest('base64')});
 }
 return configured;
}

export async function calls(c:Client,u:User,method:string,rid:string|undefined,sub:string|undefined,b:Record<string,unknown>,search:URLSearchParams){
 if(u.role==='kiosk')fail(403,'Calls unavailable on shared kiosk');
 if(method==='POST'&&!rid){
  const d=z.object({callee_id:z.uuid(),mode:z.enum(['audio','video'])}).strict().parse(b);
  if(d.callee_id===u.id)fail(400,'Choose another participant');
  await person(c,u,d.callee_id,staff(u)?['employee','consultant','specialist','delivery']:['consultant','specialist','delivery']);
  // Lock both identities in stable order so simultaneous calls cannot bypass busy checks.
  for(const uid of [u.id,d.callee_id].sort())await query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['call:'+uid],c);
  const busy=await query(`SELECT id,caller_id,callee_id,mode FROM calls WHERE tenant_id=$1 AND ${live} AND (caller_id=ANY($2::uuid[]) OR callee_id=ANY($2::uuid[])) ORDER BY created_at DESC LIMIT 1`,[u.tenant_id,[u.id,d.callee_id]],c);
  if(busy.length){if(busy[0].caller_id===u.id&&busy[0].callee_id===d.callee_id&&busy[0].mode===d.mode)return {id:busy[0].id};fail(409,'You or this contact already have an active call. End it before starting another.');}
  const cid=randomUUID();
  await query('INSERT INTO calls(id,tenant_id,caller_id,callee_id,mode) VALUES($1,$2,$3,$4,$5)',[cid,u.tenant_id,u.id,d.callee_id,d.mode],c);
  await audit(c,u,'Call started',cid);return {id:cid};
 }
 if(!rid)fail(404,'Call not found');
 const [call]=await query(`SELECT c.*,a.name AS caller_name,b.name AS callee_name FROM calls c JOIN users a ON a.id=c.caller_id JOIN users b ON b.id=c.callee_id WHERE c.id=$1 AND c.tenant_id=$2 AND (caller_id=$3 OR callee_id=$3) AND a.active AND b.active FOR UPDATE OF c`,[id.parse(rid),u.tenant_id,u.id],c);
 if(!call)fail(404,'Call not found');
 const expired=!call.ended_at&&(+new Date(call.created_at)<Date.now()-7200000||!call.accepted_at&&+new Date(call.created_at)<Date.now()-120000);
 if(expired){await query("UPDATE calls SET status='Expired',ended_at=now(),end_reason='missed' WHERE id=$1",[rid],c);await query('DELETE FROM signals WHERE call_id=$1',[rid],c);call.status='Expired';call.ended_at=new Date().toISOString();call.end_reason='missed';}
 if(method==='GET'&&!sub){
  const after=z.coerce.number().int().nonnegative().safe().parse(search.get('after')??0);
  return {call,signals:call.ended_at?[]:await query('SELECT id,payload FROM signals WHERE call_id=$1 AND sender_id<>$2 AND id>$3 ORDER BY id LIMIT 100',[rid,u.id,after],c),isCaller:call.caller_id===u.id,iceServers:iceServers(u.id)};
 }
 if(method==='PATCH'&&!sub){
  z.object({}).strict().parse(b);
  if(!call.ended_at){await query("UPDATE calls SET status='Ended',ended_at=now(),end_reason=$2 WHERE id=$1",[rid,call.accepted_at?'ended':'cancelled'],c);await query('DELETE FROM signals WHERE call_id=$1',[rid],c);await audit(c,u,'Call ended',rid);}
  return {ok:true};
 }
 if(call.ended_at)fail(410,'Call ended');
 if(method==='POST'&&['accept','join','decline'].includes(sub??'')){
  z.object({}).strict().parse(b);
  if(sub==='accept'||sub==='decline'){
   if(call.callee_id!==u.id)fail(403,'Only the invited contact can accept or decline');
   if(sub==='decline'){
    if(call.accepted_at)fail(409,'This call was already accepted. End the call instead.');
    await query("UPDATE calls SET status='Ended',ended_at=now(),end_reason='declined' WHERE id=$1",[rid],c);
    await query('DELETE FROM signals WHERE call_id=$1',[rid],c);await audit(c,u,'Call declined',rid);return {ok:true};
   }
   await query('UPDATE calls SET accepted_at=COALESCE(accepted_at,now()) WHERE id=$1',[rid],c);return {ok:true};
  }
  if(call.callee_id===u.id)await query('UPDATE calls SET accepted_at=COALESCE(accepted_at,now()),callee_joined_at=COALESCE(callee_joined_at,now()) WHERE id=$1',[rid],c);
  else await query('UPDATE calls SET caller_joined_at=COALESCE(caller_joined_at,now()) WHERE id=$1',[rid],c);
  return {ok:true};
 }
 if(method==='POST'&&sub==='signal'){
  const payload=signalSchema.parse(b);
  if(payload.type==='offer'&&u.id!==call.caller_id||payload.type==='answer'&&u.id!==call.callee_id)fail(403,'Invalid signaling role');
  await query('INSERT INTO signals(call_id,sender_id,payload) VALUES($1,$2,$3)',[rid,u.id,payload],c);return {ok:true};
 }
 fail(404,'Endpoint not found');
}
