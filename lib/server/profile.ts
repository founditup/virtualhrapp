import {z} from 'zod';
import sharp from 'sharp';
import {query,Client} from '../db';
import {User} from '../auth';
import {fail,audit,id} from './common';
export async function profile(c:Client,u:User,method:string,rid:string|undefined,sub:string|undefined,b:Record<string,unknown>){
 if(method==='GET'&&rid&&sub==='avatar'){
  const [p]=await query('SELECT avatar_data FROM users WHERE id=$1 AND tenant_id=$2 AND active',[id.parse(rid),u.tenant_id],c);
  if(!p?.avatar_data)fail(404,'Profile photo not found');
  return new Response(new Uint8Array(p.avatar_data),{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }
 if(rid)fail(404,'Profile not found');
 if(method==='PATCH'){
  if(u.role==='kiosk')fail(403,'Shared kiosks cannot edit personal profiles');
  const d=z.object({name:z.string().trim().min(1).max(200),job_title:z.string().trim().max(120),bio:z.string().trim().max(500),phone:z.string().trim().max(50),photo:z.string().max(2800000).nullable().optional()}).strict().parse(b);
  let photo:Buffer|null|undefined;
  if(d.photo===null)photo=null;
  else if(d.photo!==undefined){
   if(!/^data:image\/(png|jpeg|webp);base64,/.test(d.photo))fail(400,'Choose a PNG, JPEG or WebP image');
   const raw=Buffer.from(d.photo.split(',')[1],'base64');if(raw.length>2097152)fail(413,'Photo must be 2 MB or smaller');
   try{const source=sharp(raw,{limitInputPixels:16000000,failOn:'warning'});const meta=await source.metadata();if(!['png','jpeg','webp'].includes(meta.format??''))fail(400,'Unsupported image');photo=await source.rotate().resize(512,512,{fit:'cover'}).webp({quality:85}).toBuffer();}catch{fail(400,'Unable to read this image. Choose a valid PNG, JPEG or WebP.');}
  }
  await query('UPDATE users SET name=$2,job_title=$3,bio=$4,phone=$5 WHERE id=$1',[u.id,d.name,d.job_title,d.bio,d.phone],c);
  if(photo!==undefined)await query('UPDATE users SET avatar_data=$2,avatar_version=avatar_version+1 WHERE id=$1',[u.id,photo],c);
  await audit(c,u,'Profile updated',u.id);return {ok:true};
 }
 fail(405,'Method not supported');
}
