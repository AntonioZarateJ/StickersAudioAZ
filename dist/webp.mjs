// RIFF animation container, following Google's WebP Container Specification.
const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
function u24(data,offset,n){data[offset]=n&255;data[offset+1]=(n>>8)&255;data[offset+2]=(n>>16)&255}
export function chunk(name,data){const out=new Uint8Array(8+data.length+(data.length%2));out.set(ascii(name));new DataView(out.buffer).setUint32(4,data.length,true);out.set(data,8);return out}
export function concat(parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const part of parts){out.set(part,at);at+=part.length}return out}
export function framePayload(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')throw new Error('El navegador no puede exportar WebP.');
 const parts=[];for(let at=12;at+8<=bytes.length;){const name=String.fromCharCode(...bytes.slice(at,at+4)),size=view.getUint32(at+4,true),end=at+8+size+(size%2);if(end>bytes.length)throw new Error('WebP incompleto.');if(['ALPH','VP8 ','VP8L'].includes(name))parts.push(bytes.slice(at,end));at=end}
 if(!parts.length)throw new Error('WebP sin imagen.');return concat(parts)
}
export function animatedWebP(frames,{width=512,height=512,frameMs=100}={}){
 if(!frames.length)throw new Error('Faltan cuadros.');
 const extended=new Uint8Array(10);extended[0]=0x02;u24(extended,4,width-1);u24(extended,7,height-1);
 const animation=new Uint8Array(6); // transparent background; infinite loop
 const parts=[chunk('VP8X',extended),chunk('ANIM',animation)];
 frames.forEach(frame=>{const header=new Uint8Array(16);u24(header,6,width-1);u24(header,9,height-1);u24(header,12,frame.duration??frameMs);header[15]=2;parts.push(chunk('ANMF',concat([header,framePayload(frame.bytes??frame)])))});
 const body=concat([ascii('WEBP'),...parts]);const out=new Uint8Array(8+body.length);out.set(ascii('RIFF'));new DataView(out.buffer).setUint32(4,body.length,true);out.set(body,8);return new Blob([out],{type:'image/webp'})
}
