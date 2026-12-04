import test from 'node:test';import assert from 'node:assert/strict';
import {validateImport,downloadArgs,runProcess} from '../importer.mjs';
test('acepta videos individuales de las cuatro plataformas y conserva el tramo',()=>{for(const url of ['https://www.youtube.com/watch?v=BaW_jenozKc','https://youtu.be/BaW_jenozKc','https://youtube.com/shorts/BaW_jenozKc','https://www.tiktok.com/@test/video/123456789','https://vm.tiktok.com/ZMabc/','https://www.instagram.com/reel/abc_def/','https://www.facebook.com/reel/123456','https://fb.watch/abc_def/']){const result=validateImport({url,start:65.2,duration:7.5});assert.equal(result.start,65.2);assert.equal(result.duration,7.5)}});
test('rechaza hosts falsos, rutas genéricas, credenciales y límites inválidos',()=>{for(const url of ['http://youtube.com/watch?v=BaW_jenozKc','https://youtube.com.attacker.test/watch?v=BaW_jenozKc','https://127.0.0.1/video','https://www.youtube.com:444/watch?v=BaW_jenozKc','https://user:pass@youtu.be/BaW_jenozKc','https://youtube.com/playlist?list=abc','file:///etc/passwd','https://youtube.com/redirect?q=http://localhost'])assert.throws(()=>validateImport({url}));for(const patch of [{duration:31},{start:-1},{start:NaN},{start:'1;bad'},{duration:0},{duration:'10'}])assert.throws(()=>validateImport({url:'https://youtu.be/BaW_jenozKc',...patch}))});
test('pasa argumentos separados, tramo preciso y desactiva plugins y configuración ajena',()=>{const args=downloadArgs(validateImport({url:'https://youtu.be/BaW_jenozKc',start:60,duration:4}),'/tmp/test','ffmpeg');assert.equal(args[args.indexOf('--download-sections')+1],'*60-64');assert.ok(args.includes('--ignore-config'));assert.ok(args.includes('--no-plugin-dirs'));assert.equal(args.at(-2),'--');assert.ok(!args.includes('--cookies-from-browser'))});
test('interrumpe procesos que exceden el tiempo',async()=>{await assert.rejects(runProcess(process.execPath,['-e','setTimeout(()=>{},10000)'],{timeout:100}),{status:504})});
test('explica restricciones de la plataforma sin exponer la salida privada del proceso',async()=>{
 await assert.rejects(runProcess(process.execPath,['-e',"console.error('Sign in to confirm you are not a bot. https://example.test/private-token');process.exit(1)"]),error=>{
  assert.equal(error.status,422);assert.equal(error.reason,'platform_login_required');assert.match(error.message,/iniciar sesión/);assert.ok(!error.message.includes('private-token'));return true;
 });
});
test('distingue errores de formato de una restricción de acceso',async()=>{
 await assert.rejects(runProcess(process.execPath,['-e',"console.error('Requested format is not available');process.exit(1)"]),{reason:'format_unavailable'});
 await assert.rejects(runProcess(process.execPath,['-e',"console.error('HTTP Error 403 Forbidden');process.exit(1)"]),{reason:'platform_access_restricted'});
});
