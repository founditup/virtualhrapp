import pg from 'pg';
const g=globalThis as unknown as {pool?:pg.Pool};
export const db=g.pool??new pg.Pool({connectionString:process.env.DATABASE_URL,max:Number(process.env.DB_POOL_SIZE??5),connectionTimeoutMillis:5000,idleTimeoutMillis:30000,keepAlive:true,options:'-c search_path=octifex,pg_catalog -c statement_timeout=15000',ssl:process.env.DB_SSL==='true'?{rejectUnauthorized:true,ca:process.env.DB_CA_CERT?.replace(/\\n/g,'\n')}:undefined});
g.pool=db;
export type Client=pg.PoolClient;
export async function query<T extends pg.QueryResultRow=pg.QueryResultRow>(sql:string,values:unknown[]=[],c?:Client){return (await (c??db).query<T>(sql,values)).rows;}
export async function transaction<T>(fn:(c:Client)=>Promise<T>){const c=await db.connect();try{await c.query('BEGIN');const r=await fn(c);await c.query('COMMIT');return r;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
