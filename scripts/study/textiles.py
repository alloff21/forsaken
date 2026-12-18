"""Generate tileable field cloth in Blender, with metric UVs in the bind pose."""
import bpy
import numpy as np
from math import atan2, pi

def textile_maps():
 size=512
 rng=np.random.default_rng(62)
 y,x=np.indices((size,size),dtype=np.float32)
 def noise(n):
  grid=rng.normal(size=(n,n))
  def axis(a):
   v=a*n/size
   i=v.astype(int)
   t=v-i
   return i,(i+1)%n,t*t*(3-2*t)
  i,j,u=axis(x)
  k,l,v=axis(y)
  return (1-v)*((1-u)*grid[k,i]+u*grid[k,j])+v*((1-u)*grid[l,i]+u*grid[l,j])
 def image(name,rgb,linear=False):
  img=bpy.data.images.new(name,size,size,alpha=False)
  if linear:img.colorspace_settings.name='Non-Color'
  pixels=np.ones((size,size,4),dtype=np.float32)
  pixels[:,:,:3]=np.clip(rgb,0,1)
  img.pixels.foreach_set(pixels.ravel())
  img.update();img.pack()
  return img
 # Broken patches over a finer weave, with reinforced threads every 8 mm.
 pattern=noise(7)+.47*noise(15)+.21*noise(36)+.12*noise(68)
 cloth=np.array([[.15,.155,.127],[.255,.255,.186],[.354,.33,.246],[.425,.404,.313]])[np.digitize(pattern,[-.88,.05,.85])]
 mottle=noise(19)+.45*noise(53)+.17*noise(126)
 cloth[mottle>1.13]=[.206,.184,.146]
 cloth[mottle<-1.48]=[.51,.478,.38]
 warp=np.cos(x*pi/2)*np.cos(y*pi/2)
 rib=((x%8<1)|(y%8<1)).astype(float)
 grain=rng.normal(size=x.shape)
 wear=.039*grain+.042*warp+.043*rib+.077*noise(32)+.082*noise(5)
 field=image('Field print',cloth*(1+wear[:,:,None]))
 canvas=image('Weathered canvas',(.71+.87*wear)[:,:,None])
 height=.17*warp+.116*rib+.065*grain+.21*noise(80)+.6*noise(24)
 normal=np.stack([np.roll(height,1,axis)-np.roll(height,-1,axis) for axis in [1,0]]+[np.ones_like(x)],axis=2)
 normal/=np.linalg.norm(normal,axis=2,keepdims=True)
 return field,canvas,image('Ripstop weave',normal*.5+.5,True)

def dress(objects):
 field,canvas,normal=textile_maps()
 colors={'camo':(.167,.156,.134),'Binding':(.195,.176,.124),'Olive':(.29,.268,.188),
         'rubber':(.055,.054,.048),'leather':(.081,.07,.059),'Graphite':(.055,.057,.051)}
 for m in bpy.data.materials:
  if m.name not in colors:continue
  nodes=m.node_tree.nodes
  link=m.node_tree.links.new
  p=nodes.get('Principled BSDF')
  texture=nodes.new('ShaderNodeTexImage')
  texture.image=field if m.name=='camo' else canvas
  mix=nodes.new('ShaderNodeMix');mix.data_type='RGBA';mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
  mix.inputs[7].default_value=(*colors[m.name],1)
  link(texture.outputs[0],mix.inputs[6]);link(mix.outputs[2],p.inputs['Base Color'])
  bump=nodes.new('ShaderNodeTexImage');bump.image=normal
  n=nodes.new('ShaderNodeNormalMap');n.inputs['Strength'].default_value=.68
  link(bump.outputs[0],n.inputs['Color']);link(n.outputs[0],p.inputs['Normal'])
  p.inputs['Roughness'].default_value=.81
 for o in objects:
  mesh=o.data
  uv=mesh.uv_layers.active or mesh.uv_layers.new()
  for face in mesh.polygons:
   if mesh.materials[face.material_index].name not in colors:continue
   axis=max(range(3),key=lambda i:abs(face.normal[i]))
   coords=[]
   for idx in face.loop_indices:
    p=mesh.vertices[mesh.loops[idx].vertex_index].co
    x,y,z=p
    if o.name=='legs':
     u,v=atan2(y,abs(x)-.107)/(2*pi),z/.57
    else:
     u,v=[(y,z),(x,z),(x,y)][axis]
     u/=.512;v/=.512
    coords.append((idx,u,v))
   seam=o.name=='legs' and max(u for _,u,_ in coords)-min(u for _,u,_ in coords)>.5
   for idx,u,v in coords:uv.data[idx].uv=(u+int(seam and u<0),v)
