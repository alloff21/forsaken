import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const assets={
  "concrete": "concrete_wall_006",
  "slab": "concrete_floor_worn_02",
  "timber": "wooden_rough_planks",
  "brick": "brick_wall_02",
  "steel": "green_metal_rust",
  "rust": "rusty_metal_02",
  "paint": "rusty_painted_metal",
  "earth": "brown_mud_leaves_01",
  "ground-grass": "leafy_grass",
  "ground-gravel": "gravel_ground_01",
  "ground-dry": "sparse_grass",
  "sheet": "worn_corrugated_iron",
  "pipe": "rusty_metal_02",
  "rail": "metal_plate",
  "asphalt": "worn_asphalt"
};
const root=resolve('public/assets/pbr');
const LIMIT=16*1024*1024;
async function get(url,host,max){
 const u=new URL(url);
 if(u.protocol!=='https:'||u.hostname!==host||u.username||u.password||u.port)throw Error('Rejected asset URL');
 const res=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(60000),headers:{'User-Agent':'FORSAKEN/0.2.17 (build-time CC0 asset importer)'}});
 if(!res.ok||!res.body)throw Error('Asset HTTP '+res.status+' '+u.pathname);
 const reader=res.body.getReader(), chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max)throw Error('Asset size limit');chunks.push(Buffer.from(value));}}finally{await reader.cancel();}
 return Buffer.concat(chunks,total);
}
await mkdir(root,{recursive:true});
const receipt=[];
const skyUrl='https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/industrial_sunset_02_1k.hdr';
const sky=await get(skyUrl,'dl.polyhaven.org',2*1024*1024);
const skyHash=createHash('sha256').update(sky).digest('hex');
if(skyHash!=='43ad8b5ae5de42a6d0123ed063ba6867488c2f90adf24efdf051781952b5e9cb')throw Error('HDR integrity mismatch');
await writeFile(resolve(root,'industry.hdr'),sky);
receipt.push({id:'industrial_sunset_02',file:'pbr/industry.hdr',url:skyUrl,sha256:skyHash,size:sky.length});
for(const [name,id] of Object.entries(assets)){
 const info=JSON.parse((await get('https://api.polyhaven.com/files/'+id,'api.polyhaven.com',2*1024*1024)).toString('utf8'));
 for(const [kind,key] of ((name==='earth'||name==='ground-gravel')?[['color','diff'],['normal','nor_gl']]:name.startsWith('ground-')?[['color','diff']]:[['color','diff'],['normal','nor_gl'],['arm','arm']])){
  const aliases={diff:['diff','Diffuse','diffuse','Color','col'],nor_gl:['nor_gl','Normal (GL)','Normal'],arm:['arm','ARM','AO/Rough/Metal']};
  const preferred=['concrete','slab','asphalt','earth','ground-grass','ground-gravel','brick','steel','rust','paint','sheet'].includes(name)?'2k':'1k';
  const item=aliases[key].map(k=>info[k]?.[preferred]?.jpg).find(Boolean)??aliases[key].map(k=>info[k]?.['1k']?.jpg).find(Boolean);
  const digest=typeof item?.md5==='string'&&/^[a-f0-9]{1,32}$/i.test(item.md5)?item.md5.toLowerCase().padStart(32,'0'):null;
  if(!item||!Number.isInteger(item.size)||item.size<4||item.size>LIMIT||!digest)throw Error('Missing/invalid JPG metadata: '+id+'/'+key+'; available keys: '+Object.keys(info).join(',')+'; item fields: '+Object.keys(item??{}).join(','));
  const bytes=await get(item.url,'dl.polyhaven.org',LIMIT);
  if(bytes.length!==item.size||createHash('md5').update(bytes).digest('hex')!==digest||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)throw Error('Asset integrity/type mismatch: '+id+'/'+key);
  await writeFile(resolve(root,name+'-'+kind+'.jpg'),bytes);
  receipt.push({name,kind,id,url:item.url,sha256:createHash('sha256').update(bytes).digest('hex'),size:bytes.length});
  console.log('Verified '+name+'/'+kind+' '+bytes.length+' bytes');
 }
}
// Model packages: copy only explicit glTF and its listed binary/image dependencies.
// Reject traversal, external URLs in glTF, executable/unknown formats and optional decoders.
const modelRoot=resolve('public/assets/models');
for(const id of ['grass_medium_01','weed_plant_02','shrub_03','shrub_02','wild_rooibos_bush','metal_tool_chest','hand_truck','industrial_caged_sconce','industrial_pipe_lamp','metal_office_desk','painted_wooden_chair_01','office_notepads','wooden_bookshelf_worn','drawer_cabinet','wooden_crate_01','industrial_storage_cart','portable_welding_cart','rusted_wheel_rim_01','portable_generator','tool_cart','metal_stool_01','metal_toolbox','industrial_microscope','plastic_crate_01','desk_lamp_arm_01']){
 const optional=!['grass_medium_01','weed_plant_02'].includes(id);
 try{
 const info=JSON.parse((await get('https://api.polyhaven.com/files/'+id,'api.polyhaven.com',2*1024*1024)).toString('utf8'));
 const item=info.gltf?.['1k']?.gltf;
 if(!item)throw Error('Missing glTF metadata for '+id+' keys='+Object.keys(info).join(','));
 const folder=resolve(modelRoot,id);await mkdir(folder,{recursive:true});
 async function verified(meta,max){
  const digest=typeof meta?.md5==='string'&&/^[a-f0-9]{1,32}$/i.test(meta.md5)?meta.md5.toLowerCase().padStart(32,'0'):null;
  if(!digest||!Number.isInteger(meta.size)||meta.size<1||meta.size>max)throw Error('Invalid model metadata');
  const bytes=await get(meta.url,'dl.polyhaven.org',max);
  if(bytes.length!==meta.size||createHash('md5').update(bytes).digest('hex')!==digest)throw Error('Model integrity mismatch');
  return bytes;
 }
 const source=await verified(item,4*1024*1024),gltf=JSON.parse(source.toString('utf8'));
 if(gltf.asset?.version!=='2.0'||gltf.extensionsRequired?.length||gltf.extensionsUsed?.some(x=>!['KHR_materials_unlit','KHR_texture_transform','KHR_materials_specular','KHR_materials_ior','KHR_materials_transmission','KHR_materials_clearcoat','KHR_materials_sheen','KHR_materials_emissive_strength'].includes(x)))throw Error('Unsupported glTF extension/version '+id);
 const refs=[...(gltf.buffers??[]),...(gltf.images??[])].filter(x=>x.uri!==undefined);
 const deps=item.include??{};
 for(const ref of refs){
  const uri=ref.uri;
  if(typeof uri!=='string'||! /^(?:textures\/)?[a-zA-Z0-9_.-]+\.(?:bin|png|jpg|jpeg)$/.test(uri)||uri.includes('..'))throw Error('Rejected model resource path');
  const meta=deps[uri]??deps[uri.split('/').pop()];
  const bytes=await verified(meta,16*1024*1024);
  if(/\.png$/.test(uri)&&!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Invalid PNG');
  if(/\.jpe?g$/.test(uri)&&(bytes[0]!==255||bytes[1]!==216||bytes[2]!==255))throw Error('Invalid JPEG');
  if(uri.startsWith('textures/'))await mkdir(resolve(folder,'textures'),{recursive:true});
  await writeFile(resolve(folder,uri),bytes);
  receipt.push({id,uri,sha256:createHash('sha256').update(bytes).digest('hex'),size:bytes.length});
 }
 await writeFile(resolve(folder,'model.gltf'),source);
 receipt.push({id,uri:'model.gltf',sha256:createHash('sha256').update(source).digest('hex'),size:source.length});
 console.log('Verified model '+id);
 }catch(error){if(!optional)throw error;console.warn('Optional interior model rejected: '+id, error.message);}
}
await writeFile(resolve(root,'manifest.json'),JSON.stringify(receipt,null,2));
console.log('Powered by Poly Haven — CC0 assets. '+receipt.length+' maps verified.');
