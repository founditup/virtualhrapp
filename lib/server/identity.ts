import {NextRequest} from 'next/server';
import {randomUUID,randomBytes} from 'node:crypto';
import {z} from 'zod';
import {query,transaction,Client} from '../db';
import {User,setSession,passwordHash,passwordValid,digest} from '../auth';
import {updateIdentity} from './platform';
import {fail,id,short,password,nullableId,requireAdmin,relation,audit,limit,timezone} from './common';

const roles=z.enum(['employee','consultant','delivery','specialist','kiosk']);
const email=z.string().trim().toLowerCase().pipe(z.email().max(254));
const tokenSchema=z.string().regex(/^[a-f0-9]{64}$/);
const localRequest=(req:NextRequest)=>['localhost','127.0.0.1','[::1]'].includes(req.nextUrl.hostname)&&['localhost','127.0.0.1'].includes((req.headers.get('host')??'').split(':')[0]);
const localSetup=(req:NextRequest)=>process.env.ALLOW_LOCAL_SETUP==='true'&&localRequest(req);
const signupSchema=z.object({organization:short.max(160),name:short,email,password,timezone:short.refine(timezone,'Choose a valid time zone')}).strict();

async function demoCredentials(req:NextRequest){
 if(process.env.SHOW_DEMO_ACCOUNTS!=='true'||!process.env.LOCAL_DEMO_PASSWORD)return {};
 let database:URL;try{database=new URL(process.env.DATABASE_URL??'');}catch{return {};}
 const localDemo=localRequest(req)&&['localhost','127.0.0.1'].includes(database.hostname)&&database.pathname.endsWith('_demo');
 const workspace=process.env.DEMO_WORKSPACE_ID;
 if(!localDemo&&(!workspace||!z.uuid().safeParse(workspace).success))return {};
 // Only deliberately seeded identities are shown, never newly registered customers.
 const emails=['aarav@northstar.example','priya@octifex.example','meera@octifex.example','anita@octifex.example','desk@northstar.example'];
 const demoAccounts=await query('SELECT name,email,role FROM users WHERE email=ANY($1::text[]) AND active AND ($2::uuid IS NULL OR tenant_id=$2) ORDER BY name',[emails,workspace??null]);
 return demoAccounts.length?{demoAccounts,demoPassword:process.env.LOCAL_DEMO_PASSWORD}:{};
}

export async function auth(req:NextRequest,route:string,method:string,b:Record<string,unknown>){
 if(route==='state'&&method==='GET')return {setupAvailable:localSetup(req)&&!(await query('SELECT 1 FROM users LIMIT 1')).length,signupAvailable:process.env.ALLOW_SIGNUP!=='false',...await demoCredentials(req)};
 if((route==='signup'||route==='setup')&&method==='POST'){
  if(route==='setup'&&!localSetup(req))fail(403,'Initial setup is restricted to the local server');
  if(route==='signup'&&process.env.ALLOW_SIGNUP==='false')fail(403,'New workspace registration is currently disabled');
  const d=signupSchema.parse(b);
  await limit('signup-global',20);await limit('signup:'+digest(d.email),5);
  const hash=await passwordHash(d.password);
  const account=await transaction(async c=>{
   if(route==='setup'){await query('SELECT pg_advisory_xact_lock(987612001)',[],c);if((await query('SELECT 1 FROM users LIMIT 1',[],c)).length)fail(409,'Workspace setup has already been completed');}
   const tenant=randomUUID(),uid=randomUUID();
   await query('INSERT INTO tenants(id,name,timezone,approval_status) VALUES($1,$2,$3,$4)',[tenant,d.organization,d.timezone,route==='signup'?'pending':'approved'],c);
   const [account]=await query<User>("INSERT INTO users(id,tenant_id,name,email,password_hash,role) VALUES($1,$2,$3,$4,$5,'delivery') RETURNING id,tenant_id,name,email,role,employee_id,client_id",[uid,tenant,d.name,d.email,hash],c);
   await audit(c,account,'Workspace created',tenant);
   await setSession(uid,c);
   return account;
  });
  return {ok:true,role:account.role,tenant_id:account.tenant_id,approval_status:route==='signup'?'pending':'approved'};
 }
 if(route==='login'&&method==='POST'){
  const d=z.object({email,password:z.string().max(128)}).strict().parse(b);
  await limit('login-global',100);await limit('login:'+digest(d.email),8);
  return transaction(async c=>{
   // Serialize password verification and session creation against resets and deactivation.
   const [account]=await query('SELECT * FROM users WHERE email=$1 AND active FOR UPDATE',[d.email],c);
   const valid=await passwordValid(d.password,account?.password_hash??'0000000000000000:'+('00'.repeat(64)));
   if(!account||!valid)fail(401,'Invalid email or password');
   await setSession(account.id,c);return {ok:true,role:account.role};
  });
 }
 if(route==='invitation'&&method==='POST'){
  const {token}=z.object({token:tokenSchema}).strict().parse(b);await limit('invite-info-global',100);await limit('invite-info:'+digest(token),20);
  const [invite]=await query('SELECT u.name,u.email,u.role,t.name AS organization,i.expires_at FROM invitations i JOIN users u ON u.id=i.user_id JOIN tenants t ON t.id=i.tenant_id WHERE i.token_hash=$1 AND i.used_at IS NULL AND i.expires_at>now()',[digest(token)]);
  if(!invite)fail(400,'Invitation is invalid, expired or already used');return invite;
 }
 if(route==='accept'&&method==='POST'){
  const d=z.object({token:tokenSchema,password}).strict().parse(b);await limit('invite-global',100);await limit('invite:'+digest(d.token),8);
  const hash=await passwordHash(d.password);
  return transaction(async c=>{
   const [candidate]=await query('SELECT user_id FROM invitations WHERE token_hash=$1',[digest(d.token)],c);
   if(!candidate)fail(400,'Invitation is invalid, expired or already used');
   // Use the same lock ordering as IAM mutations to serialize revocation and acceptance.
   await query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[candidate.user_id],c);
   const [invite]=await query('SELECT * FROM invitations WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now() FOR UPDATE',[digest(d.token)],c);
   if(!invite)fail(400,'Invitation is invalid, expired or already used');
   const [account]=await query<User>('UPDATE users SET password_hash=$2,active=true WHERE id=$1 RETURNING id,tenant_id,name,email,role,employee_id,client_id',[invite.user_id,hash],c);
   await query('UPDATE invitations SET used_at=now() WHERE user_id=$1 AND used_at IS NULL',[invite.user_id],c);
   await query('DELETE FROM sessions WHERE user_id=$1',[invite.user_id],c);
   if(account.role==='specialist')await query('UPDATE requests SET owner_id=$1,version=version+1 WHERE tenant_id=$2 AND sealed AND owner_id IS NULL',[account.id,account.tenant_id],c);
   await audit(c,account,'Invitation accepted',account.id);await setSession(account.id,c);
   return {ok:true,role:account.role};
  });
 }
 fail(404,'Endpoint not found');
}

export async function members(c:Client,u:User,method:string,rid:string|undefined,sub:string|undefined,b:Record<string,unknown>){
 requireAdmin(u);
 if(method==='GET'&&!rid)return query('SELECT u.id,u.name,u.email,u.role,u.is_platform_admin,u.employee_id,u.client_id,u.active,(u.password_hash IS NOT NULL) AS activated,u.created_at,(SELECT max(i.expires_at) FROM invitations i WHERE i.user_id=u.id AND i.used_at IS NULL AND i.expires_at>now()) AS invitation_expires_at FROM users u WHERE u.tenant_id=$1 ORDER BY u.name',[u.tenant_id],c);
 await query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[u.tenant_id],c);
 const [actor]=await query("SELECT id,is_platform_admin FROM users WHERE id=$1 AND tenant_id=$2 AND active AND role='delivery'",[u.id,u.tenant_id],c);
 if(!actor)fail(403,'Workspace administrator access required');
 u.is_platform_admin=actor.is_platform_admin;
 if(method==='POST'&&!rid){
  const d=z.object({name:short,email,role:roles,employee_id:z.string().trim().max(100).nullable().default(null),client_id:nullableId}).strict().parse(b);
  await relation(c,u,'clients',d.client_id);const uid=randomUUID();
  await query('INSERT INTO users(id,tenant_id,name,email,role,employee_id,client_id,active) VALUES($1,$2,$3,$4,$5,$6,$7,false)',[uid,u.tenant_id,d.name,d.email,d.role,d.employee_id||null,d.client_id],c);
  const token=randomBytes(32).toString('hex');
  await query("INSERT INTO invitations(id,tenant_id,user_id,token_hash,expires_at,created_by) VALUES($1,$2,$3,$4,now()+interval '48 hours',$5)",[randomUUID(),u.tenant_id,uid,digest(token),u.id],c);
  await audit(c,u,'Member invited',uid);return {id:uid,inviteUrl:process.env.APP_ORIGIN+'/invite#'+token};
 }
 if(rid){
  id.parse(rid);
  if(rid===u.id)fail(400,'Use your profile to change your own account');
  const [target]=await query('SELECT * FROM users WHERE id=$1 AND tenant_id=$2 FOR UPDATE',[rid,u.tenant_id],c);
  if(!target)fail(404,'Member not found');
  if(target.is_platform_admin&&!u.is_platform_admin)fail(403,'Only a platform administrator can manage this account');
  if(method==='PATCH'&&sub==='identity')return updateIdentity(c,u,rid,b,u.tenant_id);
  if(method==='PATCH'){
   const d=z.object({active:z.boolean(),role:roles,client_id:nullableId}).strict().parse(b);await relation(c,u,'clients',d.client_id);
   if(d.active&&!target.password_hash)fail(400,'This member must accept their invitation before activation');
   await query('UPDATE users SET active=$3,role=$4,client_id=$5 WHERE id=$1 AND tenant_id=$2',[rid,u.tenant_id,d.active,d.role,d.client_id],c);
   await query('DELETE FROM sessions WHERE user_id=$1',[rid],c);
   // Access changes terminate existing calls as well as sessions; otherwise a disabled
   // participant can leave their peer permanently busy until the room expires.
   await query("WITH ended AS (UPDATE calls SET status='Ended',ended_at=now(),end_reason='ended' WHERE tenant_id=$1 AND (caller_id=$2 OR callee_id=$2) AND ended_at IS NULL RETURNING id) DELETE FROM signals s USING ended e WHERE s.call_id=e.id",[u.tenant_id,rid],c);
   // A disabled account cannot reactivate itself through a previously issued token.
   if(!d.active)await query('UPDATE invitations SET used_at=now() WHERE user_id=$1 AND used_at IS NULL',[rid],c);
   await audit(c,u,'Member access updated',rid);return {ok:true};
  }
  if(method==='POST'&&(sub==='reset'||sub==='revoke')){
   z.object({}).strict().parse(b);
   await query('UPDATE invitations SET used_at=now() WHERE user_id=$1 AND used_at IS NULL',[rid],c);
   if(sub==='revoke'){await audit(c,u,'Member invitation revoked',rid);return {ok:true};}
   const token=randomBytes(32).toString('hex');
   await query("INSERT INTO invitations(id,tenant_id,user_id,token_hash,expires_at,created_by) VALUES($1,$2,$3,$4,now()+interval '1 hour',$5)",[randomUUID(),u.tenant_id,rid,digest(token),u.id],c);
   await audit(c,u,'Access reset link created',rid);return {inviteUrl:process.env.APP_ORIGIN+'/invite#'+token};
  }
 }
 fail(404,'Endpoint not found');
}
