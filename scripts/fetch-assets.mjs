import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const assets={
  "concrete": "concrete",
  "brick": "brick_wall_02",
  "steel": "green_metal_rust",
  "rust": "rusty_metal_02",
  "paint": "green_metal_rust",
  "earth": "brown_mud_leaves_01",
  "ground-grass": "sparse_grass",
  "sheet": "metal_plate",
  "pipe": "rusty_metal_02",
  "rail": "metal_plate",
  "asphalt": "aerial_asphalt_01"
};
const root=resolve('public/assets/pbr');
const LIMIT=8*1024*1024;
async function get(url,host,max){
 const u=new URL(url);
 if(u.protocol!=='https:'||u.hostname!==host||u.username||u.password||u.port)throw Error('Rejected asset URL');
 const res=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(60000),headers:{'User-Agent':'FORSAKEN/0.2.7 (build-time CC0 asset importer)'}});
 if(!res.ok||!res.body)throw Error('Asset HTTP '+res.status+' '+u.pathname);
 const reader=res.body.getReader(), chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max)throw Error('Asset size limit');chunks.push(Buffer.from(value));}}finally{await reader.cancel();}
 return Buffer.concat(chunks,total);
}
await mkdir(root,{recursive:true});
const receipt=[];
for(const [name,id] of Object.entries(assets)){
 const info=JSON.parse((await get('https://api.polyhaven.com/files/'+id,'api.polyhaven.com',2*1024*1024)).toString('utf8'));
 for(const [kind,key] of ((name==='earth'||name==='ground-grass')?[['color','diff']]:[['color','diff'],['normal','nor_gl'],['arm','arm']])){
  const aliases={diff:['diff','Diffuse','diffuse','Color','col'],nor_gl:['nor_gl','Normal (GL)','Normal'],arm:['arm','ARM','AO/Rough/Metal']};
  const item=aliases[key].map(k=>info[k]?.['1k']?.jpg).find(Boolean);
  const digest=typeof item?.md5==='string'&&/^[a-f0-9]{1,32}$/i.test(item.md5)?item.md5.toLowerCase().padStart(32,'0'):null;
  if(!item||!Number.isInteger(item.size)||item.size<4||item.size>LIMIT||!digest)throw Error('Missing/invalid 1K JPG metadata: '+id+'/'+key+'; available keys: '+Object.keys(info).join(',')+'; item fields: '+Object.keys(item??{}).join(','));
  const bytes=await get(item.url,'dl.polyhaven.org',LIMIT);
  if(bytes.length!==item.size||createHash('md5').update(bytes).digest('hex')!==digest||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)throw Error('Asset integrity/type mismatch: '+id+'/'+key);
  await writeFile(resolve(root,name+'-'+kind+'.jpg'),bytes);
  receipt.push({name,kind,id,url:item.url,sha256:createHash('sha256').update(bytes).digest('hex'),size:bytes.length});
  console.log('Verified '+name+'/'+kind+' '+bytes.length+' bytes');
 }
}
await writeFile(resolve(root,'manifest.json'),JSON.stringify(receipt,null,2));
console.log('Powered by Poly Haven — CC0 assets. '+receipt.length+' maps verified.');
