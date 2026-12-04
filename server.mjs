import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {pipeline} from 'node:stream/promises';
import {ImportError,validateImport,importVideo,runProcess} from './importer.mjs';
const root=fileURLToPath(new URL('./dist/',import.meta.url));
export function createApp({enabled=false,importer=importVideo,trustProxy=false}={}){
 let active=0;const rates=new Map();
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
 const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');res.setHeader('Permissions-Policy','microphone=(self), camera=()');
 try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/health'&&req.method==='GET')return json(res,200,{ok:true});
 if(url.pathname==='/api/capabilities'&&req.method==='GET')return json(res,200,{importLinks:enabled,maxImportSeconds:30});
 if(url.pathname==='/api/import'){
  if(req.method!=='POST'){res.setHeader('Allow','POST');return json(res,405,{error:'Usa POST.'})}
  if(!enabled)return json(res,503,{error:'Importación no disponible. Sube un video descargado.'});
  // Only same-origin JSON requests. The endpoint does not enable cross-origin access.
  if(req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'Solicitud no permitida.'});
  if(req.headers.origin){let origin;try{origin=new URL(req.headers.origin)}catch{return json(res,403,{error:'Origen inválido.'})}if(origin.host!==req.headers.host)return json(res,403,{error:'Solicitud no permitida.'})}
  if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,{error:'Usa JSON.'});
  const ip=trustProxy?(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim():req.socket.remoteAddress;
  const now=Date.now();for(const [key,value]of rates)if(now-value.since>600000)rates.delete(key);
  const rate=rates.get(ip)||{since:now,count:0};if(rate.count>=5||rates.size>5000)return json(res,429,{error:'Has hecho varias importaciones. Intenta de nuevo en unos minutos.'});
  if(active>=1)return json(res,429,{error:'Hay otra importación en curso. Intenta en un momento.'});
  let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096)throw new ImportError('Solicitud demasiado grande.',413)}
  let body;try{body=JSON.parse(raw)}catch{throw new ImportError('JSON inválido.')}
  const input=validateImport(body);rate.count++;rates.set(ip,rate);active++;
  const controller=new AbortController(),abort=()=>{if(!res.writableEnded)controller.abort()};res.on('close',abort);let result;
  try{result=await importer(input,{signal:controller.signal});if(controller.signal.aborted)return;res.writeHead(200,{'Content-Type':'video/mp4','Cache-Control':'no-store','Content-Disposition':'attachment; filename="sonito-fragmento.mp4"'});await pipeline(createReadStream(result.file),res)}finally{active--;res.removeListener('close',abort);await result?.cleanup()}
  return;
 }
 if(url.pathname.startsWith('/api/'))return json(res,404,{error:'Ruta no encontrada.'});
 if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'Método no permitido.'});
 const filename=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!filename.startsWith(root)||filename.includes('\0'))return json(res,403,{error:'Ruta no permitida.'});
 let info;try{info=await stat(filename)}catch{return json(res,404,{error:'Archivo no encontrado.'})}if(!info.isFile())return json(res,404,{error:'Archivo no encontrado.'});
 const type={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}[path.extname(filename)]||'application/octet-stream';
 res.writeHead(200,{'Content-Type':type,'Content-Length':info.size,'Cache-Control':'no-cache'});if(req.method==='HEAD')res.end();else await pipeline(createReadStream(filename),res);
 }catch(e){if(!res.headersSent&&!res.destroyed)json(res,e.status||500,{error:e instanceof ImportError?e.message:'No se pudo completar la solicitud. Intenta de nuevo.'});else if(!res.destroyed)res.destroy()}
 });server.requestTimeout=150000;server.headersTimeout=15000;return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 let enabled=false,checking='yt-dlp';
 if(process.env.ENABLE_LINK_IMPORT!=='false')try{
  // Cold Python imports can exceed ten seconds on a small shared instance.
  const version=await runProcess(process.env.PYTHON_BIN||'python3',['-m','yt_dlp','--version'],{timeout:60000});
  console.log('Importador: yt-dlp '+version.trim());checking='FFmpeg';
  await runProcess(process.env.FFMPEG_PATH||'ffmpeg',['-version'],{timeout:60000});enabled=true;
 }catch(error){console.warn(`Importación de enlaces desactivada: ${checking} ${error.status===504?'no respondió durante la comprobación de arranque.':'no está disponible. Revisa su instalación y configuración.'}`)}
 const server=createApp({enabled,trustProxy:process.env.TRUST_PROXY==='true'}),port=Number(process.env.PORT)||4173;
 server.listen(port,'0.0.0.0',()=>console.log(`Sonito: http://localhost:${port} · enlaces ${enabled?'disponibles':'no disponibles'}`));
 for(const event of ['SIGTERM','SIGINT'])process.on(event,()=>server.close(()=>process.exit(0)));
}
