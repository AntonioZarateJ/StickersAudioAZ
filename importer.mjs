import {spawn} from 'node:child_process';
import {mkdtemp,readdir,stat,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

export class ImportError extends Error{constructor(message,status=400){super(message);this.status=status}}
function processFailure(output){
 const text=output.toLowerCase();
 let reason='conversion_failed',message='No se pudo procesar ese fragmento. Prueba otro enlace o sube el archivo descargado.';
 if(/sign in|login required|log in|authentication|not a bot|cookies.*required/.test(text)){
  reason='platform_login_required';message='La plataforma pide iniciar sesión para descargar este video. Puedes subir el archivo desde tu dispositivo.';
 }else if(/403|forbidden|access denied|ip.*blocked|rate.limit|429/.test(text)){
  reason='platform_access_restricted';message='La plataforma restringió la descarga desde este servidor. Prueba otro enlace o sube el video desde tu dispositivo.';
 }else if(/requested format.*not available|no video formats|no suitable formats/.test(text)){
  reason='format_unavailable';message='No hay un formato compatible disponible para ese enlace. Puedes subir el video descargado.';
 }else if(/certificate_verify_failed|certificate verify failed|ssl.*certificate/.test(text)){
  reason='certificate_error';message='No se pudo verificar la conexión con la plataforma. Intenta más tarde o sube el archivo.';
 }else if(/video.*unavailable|video.*private|video.*removed|does not exist/.test(text)){
  reason='video_unavailable';message='El video no está disponible para descargar. Comprueba el enlace o sube el archivo.';
 }
 const error=new ImportError(message,422);error.reason=reason;return error;
}
export function validateImport(body){
 if(!body||typeof body.url!=='string'||body.url.length>2048)throw new ImportError('Pega un enlace público válido.');
 let url;try{url=new URL(body.url)}catch{throw new ImportError('El enlace no es válido.')}
 if(url.protocol!=='https:'||url.username||url.password||url.port)throw new ImportError('Usa un enlace HTTPS de una plataforma compatible.');
 const host=url.hostname.toLowerCase(),p=url.pathname;
 const youtube=['youtube.com','www.youtube.com','m.youtube.com'].includes(host)&&((p==='/watch'&&/^[\w-]{11}$/.test(url.searchParams.get('v')||''))||/^\/(shorts|embed|live)\/[\w-]{11}\/?$/.test(p));
 const shortYT=host==='youtu.be'&&/^\/[\w-]{11}\/?$/.test(p);
 const tiktok=['tiktok.com','www.tiktok.com','m.tiktok.com'].includes(host)&&/^\/@[^/]+\/video\/\d+\/?$/.test(p);
 const shortTik=['vm.tiktok.com','vt.tiktok.com'].includes(host)&&/^\/[\w-]+\/?$/.test(p);
 const instagram=['instagram.com','www.instagram.com'].includes(host)&&/^\/(reel|reels|p)\/[\w-]+\/?$/.test(p);
 const facebook=['facebook.com','www.facebook.com','m.facebook.com','web.facebook.com'].includes(host)&&(/^\/reel\/\d+\/?$/.test(p)||/^\/[^/]+\/videos\/\d+\/?$/.test(p)||/^\/share\/[vr]\/[\w-]+\/?$/.test(p)||(p==='/watch/'&&/^\d+$/.test(url.searchParams.get('v')||'')));
 const shortFB=host==='fb.watch'&&/^\/[\w-]+\/?$/.test(p);
 if(![youtube,shortYT,tiktok,shortTik,instagram,facebook,shortFB].some(Boolean))throw new ImportError('Usa el enlace de un video de TikTok, Instagram, Facebook o YouTube.');
 const start=body.start??0,duration=body.duration??15;
 if(typeof start!=='number'||!Number.isFinite(start)||start<0||start>86400)throw new ImportError('El inicio debe estar entre 0 y 86400 segundos.');
 if(typeof duration!=='number'||!Number.isFinite(duration)||duration<1||duration>30)throw new ImportError('Importa entre 1 y 30 segundos.');
 url.hash='';return {url:url.href,start:Math.round(start*1000)/1000,duration:Math.round(duration*1000)/1000};
}
export function downloadArgs({url,start,duration},dir,ffmpeg){
 return ['--ignore-config','--no-plugin-dirs','--js-runtimes','node','--no-playlist','--playlist-items','1','--no-progress','--no-warnings','--no-cache-dir','--restrict-filenames','--socket-timeout','15','--retries','1','--fragment-retries','1','--match-filters','!is_live','--use-extractors','youtube.*,tiktok.*,instagram.*,facebook.*,end','--download-sections',`*${start}-${start+duration}`,'--force-keyframes-at-cuts','-f','bv*[height<=480]+ba/b[height<=480]/worst','--merge-output-format','mp4','--remux-video','mp4','--ffmpeg-location',ffmpeg,'-o',path.join(dir,'source.%(ext)s'),'--',url];
}
export function runProcess(command,args,{signal,timeout=110000,cwd}={}){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted)return reject(new ImportError('Importación cancelada.',499));
  const child=spawn(command,args,{cwd,shell:false,windowsHide:true,detached:process.platform!=='win32',stdio:['ignore','pipe','pipe']});
  let output='',done=false,killTimer;
  const kill=()=>{if(!child.pid)return;if(process.platform==='win32')spawn('taskkill',['/pid',String(child.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'});else try{process.kill(-child.pid,'SIGKILL')}catch{}};
  const finish=(error)=>{if(done)return;done=true;clearTimeout(killTimer);signal?.removeEventListener('abort',abort);error?reject(error):resolve(output)};
  const abort=()=>{kill();finish(new ImportError('Importación cancelada.',499))};signal?.addEventListener('abort',abort,{once:true});
  killTimer=setTimeout(()=>{kill();finish(new ImportError('La plataforma tardó demasiado. Prueba otro enlace o sube el video descargado.',504))},timeout);
  for(const stream of [child.stdout,child.stderr])stream.on('data',d=>{output=(output+d.toString()).slice(-65536)});
  child.on('error',()=>finish(new ImportError('La importación no está disponible en este servidor.',503)));
  child.on('close',code=>finish(code===0?null:processFailure(output)));
 });
}
async function directorySize(dir){let total=0;for(const entry of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);total+=entry.isDirectory()?await directorySize(p):(await stat(p)).size}return total}
export async function importVideo(input,{signal,python=process.env.PYTHON_BIN||'python3',ffmpeg=process.env.FFMPEG_PATH||'ffmpeg'}={}){
 const dir=await mkdtemp(path.join(tmpdir(),'sonito-'));const localAbort=new AbortController();const abort=()=>localAbort.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)localAbort.abort();
 let monitor,oversized=false;
 try{
 monitor=setInterval(async()=>{try{if(await directorySize(dir)>80*1024*1024){oversized=true;localAbort.abort()}}catch{}},1000);
 await runProcess(python,['-m','yt_dlp',...downloadArgs(input,dir,ffmpeg)],{signal:localAbort.signal,cwd:dir,timeout:100000});
 const source=path.join(dir,'source.mp4');let info;try{info=await stat(source)}catch{throw new ImportError('No se pudo obtener un video compatible. Prueba otro enlace.',422)}
 if(!info.size||info.size>30*1024*1024)throw new ImportError('El fragmento es demasiado grande. Importa menos segundos.',422);
 // Normalize codecs for mobile playback, regardless of the site's source format.
 const output=path.join(dir,'clip.mp4');await runProcess(ffmpeg,['-nostdin','-v','error','-y','-i',source,'-t',String(input.duration),'-map','0:v:0','-map','0:a:0?','-vf',"scale='min(480,iw)':-2",'-c:v','libx264','-preset','veryfast','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-ac','2','-ar','48000','-b:a','96k','-movflags','+faststart',output],{signal:localAbort.signal,timeout:20000,cwd:dir});
 const result=await stat(output);if(!result.size||result.size>30*1024*1024)throw new ImportError('El fragmento supera el límite. Importa menos segundos.',422);
 return {file:output,cleanup};
 }catch(e){await cleanup();if(oversized)throw new ImportError('El fragmento supera el límite. Importa menos segundos.',422);if(e.reason)console.warn('Importación no completada: '+e.reason);throw e}
 finally{clearInterval(monitor);signal?.removeEventListener('abort',abort)}
 async function cleanup(){const resolved=path.resolve(dir),base=path.resolve(tmpdir());if(path.dirname(resolved)!==base||!path.basename(resolved).startsWith('sonito-'))throw new Error('Ruta temporal inválida');await rm(resolved,{recursive:true,force:true,maxRetries:4,retryDelay:200})}
}
