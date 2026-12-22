import {z} from 'zod';
import {Client,query} from '../db';
import {User,passwordHash} from '../auth';
import {fail,id,short,password,requireAdmin,audit} from './common';

export const activityModules=['home','dashboard','requests','messages','meetings','documents','reports','clients','tasks','deliverables','billing','sites','analytics','automations','settings','profile','platform'] as const;
export async function recordActivity(c:Client,u:User,module:string){
 if(!activityModules.includes(module as typeof activityModules[number]))return;
 await query("INSERT INTO user_activity(tenant_id,user_id,activity_date,module) VALUES($1,$2,(now() AT TIME ZONE 'UTC')::date,$3) ON CONFLICT(user_id,activity_date,module) DO UPDATE SET event_count=user_activity.event_count+1,last_active_at=now()",[u.tenant_id,u.id,module],c);
}
async function requirePlatform(c:Client,u:User){
 const [actor]=await query('SELECT id FROM users WHERE id=$1 AND active AND is_platform_admin',[u.id],c);
 if(!actor)fail(403,'Platform administrator access required');
}
const activityCounts=`count(DISTINCT a.user_id) FILTER(WHERE a.activity_date=(now() AT TIME ZONE 'UTC')::date)::int AS daily_active_users,count(DISTINCT a.user_id) FILTER(WHERE a.activity_date>=(now() AT TIME ZONE 'UTC')::date-6)::int AS weekly_active_users,count(DISTINCT a.user_id)::int AS monthly_active_users`;
async function metrics(c:Client,tenant?:string){
 const [counts]=await query(`SELECT ${activityCounts} FROM user_activity a WHERE a.activity_date>=(now() AT TIME ZONE 'UTC')::date-29 AND a.activity_date<=(now() AT TIME ZONE 'UTC')::date AND ($1::uuid IS NULL OR a.tenant_id=$1)`,[tenant??null],c);
 const [total]=await query('SELECT count(*)::int AS total_users FROM users WHERE ($1::uuid IS NULL OR tenant_id=$1)',[tenant??null],c);
 return {...counts,...total,window_timezone:'UTC',as_of:new Date().toISOString()};
}
export async function usageUsers(c:Client,tenant:string){return query(`SELECT u.id,u.name,u.email,u.role,u.is_platform_admin,u.active,u.client_id,(u.password_hash IS NOT NULL) AS activated,u.created_at,max(a.last_active_at) AS last_active_at,coalesce(sum(a.event_count) FILTER(WHERE a.activity_date=(now() AT TIME ZONE 'UTC')::date),0)::int AS events_today,coalesce(sum(a.event_count) FILTER(WHERE a.activity_date>=(now() AT TIME ZONE 'UTC')::date-6),0)::int AS events_7,count(DISTINCT a.activity_date) FILTER(WHERE a.activity_date>=(now() AT TIME ZONE 'UTC')::date-6)::int AS active_days_7,count(DISTINCT a.activity_date) FILTER(WHERE a.activity_date>=(now() AT TIME ZONE 'UTC')::date-29)::int AS active_days_30,coalesce(sum(a.event_count) FILTER(WHERE a.activity_date>=(now() AT TIME ZONE 'UTC')::date-29),0)::int AS events_30 FROM users u LEFT JOIN user_activity a ON a.user_id=u.id AND a.activity_date<=(now() AT TIME ZONE 'UTC')::date WHERE u.tenant_id=$1 GROUP BY u.id ORDER BY u.name`,[tenant],c);}
export async function usage(c:Client,u:User){
 requireAdmin(u);
 return {metrics:await metrics(c,u.tenant_id),users:await usageUsers(c,u.tenant_id),modules:await query("SELECT module,sum(event_count)::int AS events,count(DISTINCT user_id)::int AS active_users FROM user_activity WHERE tenant_id=$1 AND activity_date>=(now() AT TIME ZONE 'UTC')::date-29 AND activity_date<=(now() AT TIME ZONE 'UTC')::date GROUP BY module ORDER BY events DESC",[u.tenant_id],c)};
}
export async function updateIdentity(c:Client,u:User,uid:string,b:Record<string,unknown>,tenant?:string){
 if(uid===u.id)fail(400,'Use your profile to change your own account');
 const d=z.object({name:short,email:z.string().trim().toLowerCase().pipe(z.email().max(254)),password:password.optional()}).strict().parse(b);
 const [target]=await query('SELECT id,tenant_id,is_platform_admin FROM users WHERE id=$1 AND ($2::uuid IS NULL OR tenant_id=$2) FOR UPDATE',[id.parse(uid),tenant??null],c);
 if(!target)fail(404,'Member not found');
 if(target.is_platform_admin&&!u.is_platform_admin)fail(403,'Only a platform administrator can manage this account');
 const hash=d.password?await passwordHash(d.password):null;
 await query('UPDATE users SET name=$2,email=$3,password_hash=coalesce($4,password_hash) WHERE id=$1',[uid,d.name,d.email,hash],c);
 await query('DELETE FROM sessions WHERE user_id=$1',[uid],c);
 await query("WITH ended AS (UPDATE calls SET status='Ended',ended_at=now(),end_reason='ended' WHERE (caller_id=$1 OR callee_id=$1) AND ended_at IS NULL RETURNING id) DELETE FROM signals s USING ended e WHERE s.call_id=e.id",[uid],c);
 await query('UPDATE invitations SET used_at=now() WHERE user_id=$1 AND used_at IS NULL',[uid],c);
 if(tenant)await audit(c,u,'Member identity updated',uid);
 else await query("INSERT INTO platform_audit(actor_id,tenant_id,target_user_id,action,detail) VALUES($1,$2,$3,'User identity updated',$4)",[u.id,target.tenant_id,uid,{password_changed:!!d.password}],c);
 return {ok:true};
}
export async function platform(c:Client,u:User,path:string[],method:string,b:Record<string,unknown>){
 await requirePlatform(c,u);
 const [,resource,rid,sub]=path;
 if(resource==='companies'&&!rid&&method==='GET'){
  const companies=await query(`SELECT t.*,(SELECT count(*)::int FROM users u WHERE u.tenant_id=t.id) AS total_users,coalesce(a.daily_active_users,0) AS daily_active_users,coalesce(a.weekly_active_users,0) AS weekly_active_users,coalesce(a.monthly_active_users,0) AS monthly_active_users FROM tenants t LEFT JOIN LATERAL (SELECT ${activityCounts} FROM user_activity a WHERE a.tenant_id=t.id AND a.activity_date>=(now() AT TIME ZONE 'UTC')::date-29 AND a.activity_date<=(now() AT TIME ZONE 'UTC')::date) a ON true ORDER BY CASE t.approval_status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,t.created_at DESC`,[],c);
  return {companies,metrics:{...await metrics(c),total_companies:companies.length,pending_companies:companies.filter(t=>t.approval_status==='pending').length}};
 }
 if(resource==='companies'&&rid){
  id.parse(rid);
  if(method==='GET'&&sub==='users'){
   if(!(await query('SELECT id FROM tenants WHERE id=$1',[rid],c)).length)fail(404,'Company not found');
   return usageUsers(c,rid);
  }
  if(method==='GET'&&sub==='activity')return {metrics:await metrics(c,rid),modules:await query("SELECT module,sum(event_count)::int AS events,count(DISTINCT user_id)::int AS active_users FROM user_activity WHERE tenant_id=$1 AND activity_date>=(now() AT TIME ZONE 'UTC')::date-29 AND activity_date<=(now() AT TIME ZONE 'UTC')::date GROUP BY module ORDER BY events DESC",[rid],c),history:await query('SELECT p.id,p.action,p.detail,p.created_at,u.name AS actor_name FROM platform_audit p JOIN users u ON u.id=p.actor_id WHERE p.tenant_id=$1 ORDER BY p.id DESC LIMIT 100',[rid],c)};
  if(method==='PATCH'&&!sub){
   const d=z.object({status:z.enum(['approved','rejected']),reason:z.string().trim().max(2000),version:z.number().int().positive()}).strict().parse(b);
   if(d.status==='rejected'&&!d.reason)fail(400,'Add a reason for rejecting the company');
   const [tenant]=await query('SELECT * FROM tenants WHERE id=$1 FOR UPDATE',[rid],c);if(!tenant)fail(404,'Company not found');
   if(d.status==='rejected'&&(await query('SELECT 1 FROM users WHERE tenant_id=$1 AND active AND is_platform_admin LIMIT 1',[rid],c)).length)fail(400,'A company with active platform administrators cannot be rejected');
   if(tenant.approval_version!==d.version)fail(409,'Company changed. Refresh before reviewing it again');
   const [saved]=await query('UPDATE tenants SET approval_status=$2,approval_reason=$3,approval_version=approval_version+1,reviewed_at=now(),reviewed_by=$4 WHERE id=$1 RETURNING *',[rid,d.status,d.reason,u.id],c);
   await query("INSERT INTO platform_audit(actor_id,tenant_id,action,detail) VALUES($1,$2,$3,$4)",[u.id,rid,'Company '+d.status,{previous_status:tenant.approval_status,reason:d.reason}],c);
   if(d.status==='rejected'){await query('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id=$1)',[rid],c);await query("WITH ended AS (UPDATE calls SET status='Ended',ended_at=now(),end_reason='ended' WHERE tenant_id=$1 AND ended_at IS NULL RETURNING id) DELETE FROM signals s USING ended e WHERE s.call_id=e.id",[rid],c);}
   return saved;
  }
 }
 if(resource==='users'&&rid&&method==='PATCH'&&!sub)return updateIdentity(c,u,rid,b);
 fail(404,'Endpoint not found');
}
