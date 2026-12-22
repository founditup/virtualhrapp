import {spawn} from 'node:child_process';
import {mkdir,writeFile,chmod} from 'node:fs/promises';
import {resolve} from 'node:path';
import pg from 'pg';
const out=resolve(process.argv[2]??'../database');await mkdir(out,{recursive:true,mode:0o700});
const url=new URL(process.env.DATABASE_URL);
const env={...process.env,PGHOST:url.hostname,PGPORT:url.port||'5432',PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGDATABASE:decodeURIComponent(url.pathname.slice(1)),PGSSLMODE:process.env.DB_SSL==='true'?'verify-full':'prefer'};
const excluded=['sessions','invitations','signals','rate_limits','idempotency'];
const bin=process.env.PG_DUMP_BIN||'pg_dump';
async function dump(file,args){await new Promise((res,rej)=>{const p=spawn(bin,['--schema=octifex','--no-owner','--no-acl',...excluded.map(t=>'--exclude-table-data=octifex.'+t),...args,'--file='+resolve(out,file)],{env,stdio:['ignore','ignore','pipe']});let err='';p.stderr.on('data',b=>err+=b);p.on('error',rej);p.on('exit',c=>c===0?res():rej(Error('pg_dump failed: '+(env.PGPASSWORD?err.replaceAll(env.PGPASSWORD,'[redacted]'):err))));});await chmod(resolve(out,file),0o600);}
await dump('octifex.sql',[]);await dump('octifex.dump',['--format=custom']);await dump('octifex-schema.sql',['--schema-only']);
const db=new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.DB_SSL==='true'?{rejectUnauthorized:true,ca:process.env.DB_CA_CERT?.replace(/\\n/g,'\n')}:undefined});
try{const tables=(await db.query("SELECT tablename FROM pg_tables WHERE schemaname='octifex' ORDER BY tablename")).rows;const counts={};for(const {tablename} of tables){counts[tablename]=Number((await db.query('SELECT count(*) AS n FROM octifex."'+tablename.replaceAll('"','""')+'"')).rows[0].n);}await writeFile(resolve(out,'manifest.json'),JSON.stringify({exportedAt:new Date().toISOString(),schema:'octifex',formatVersion:1,excludedTableData:excluded,rows:counts},null,2)+'\n',{mode:0o600});console.log('Exported SQL, custom archive, schema, and row manifest to '+out);}finally{await db.end();}
