import pg from 'pg';
const [operation,email,...extra]=process.argv.slice(2);
if(!['grant','revoke'].includes(operation)||!email||extra.length){console.error('Usage: npm run admin:access -- grant|revoke existing-account@example.com');process.exit(1);}
const db=new pg.Pool({connectionString:process.env.DATABASE_URL,options:'-c search_path=octifex,pg_catalog',ssl:process.env.DB_SSL==='true'?{rejectUnauthorized:true,ca:process.env.DB_CA_CERT?.replace(/\\n/g,'\n')}:undefined});
const c=await db.connect();
try{
 await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(87631244)');
 const {rows:[account]}=await c.query('SELECT u.id,u.tenant_id,u.active,u.password_hash,u.is_platform_admin,t.approval_status FROM users u JOIN tenants t ON t.id=u.tenant_id WHERE u.email=$1 FOR UPDATE OF u',[email.trim().toLowerCase()]);
 if(!account)throw Error('Account not found. Create the operator account through local setup first.');
 if(operation==='grant'&&(!account.active||!account.password_hash||account.approval_status!=='approved'))throw Error('The operator needs an active account in an approved company.');
 if(operation==='revoke'&&account.is_platform_admin){const {rows:[count]}=await c.query('SELECT count(*)::int AS n FROM users WHERE is_platform_admin AND active');if(count.n<=1)throw Error('Cannot revoke the last active platform administrator.');}
 await c.query('UPDATE users SET is_platform_admin=$2 WHERE id=$1',[account.id,operation==='grant']);
 await c.query('DELETE FROM sessions WHERE user_id=$1',[account.id]);
 await c.query('INSERT INTO platform_audit(actor_id,tenant_id,target_user_id,action,detail) VALUES($1,$2,$1,$3,$4)',[account.id,account.tenant_id,'Platform access '+operation,{provisioned_by_database_operator:true}]);
 await c.query('COMMIT');console.log('Platform access '+(operation==='grant'?'granted':'revoked')+'. Existing sessions revoked; sign in again.');
}catch(error){await c.query('ROLLBACK');console.error(error.message);process.exitCode=1;}finally{c.release();await db.end();}
