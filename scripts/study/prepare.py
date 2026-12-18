"""Blender 4.3, run offline in a directory of reviewed source assets. See docs/STUDY.md."""
import bpy as b
from mathutils import Vector,Matrix
from math import pi,sin,cos
from pathlib import Path
base=Path.cwd()
out=Path(__file__).resolve().parents[2]/'public/study'
def save(name,animate=False):
 b.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_animations=animate,export_frame_range=True,export_animation_mode='SCENE',export_force_sampling=True,export_cameras=False,export_lights=False,export_jpeg_quality=86)
def clear():
 b.ops.wm.read_factory_settings(use_empty=True)
def load(name):
 b.ops.import_scene.gltf(filepath=str(base/name/'model.gltf'))
def remove(o):
 b.data.objects.remove(o,do_unlink=True)
def wall():
 clear()
 load('modular_factory_facade')
 load('modular_industrial_pipes_01')
 source=list(b.context.scene.objects)
 def part(name,x,y,z):
  a=b.data.objects[name];o=a.copy();o.parent=None;b.context.collection.objects.link(o)
  o.matrix_world=Matrix.Translation(Vector((x,y,z)))@a.matrix_world
 for i in range(6):
  x=-9+i*3
  for z in [0,3,6]:
   if z or i not in (2,3):
    for k in ('wall_window_tall_large_01','window_tall_large_01'):part(k,x+12,0,z-4)
   part('wall_pier_standard_01',x+28,-.01,z)
   part('cornice02_standard_standard_01',x+20,-.015,z-2)
  part('crown_standard_standard_01',x+20,0,2.16)
 for k in ('wall_door_garage_door_01','door_garage_door_01'):part(k,-4,0,0)
 for x in [-6,3,6]:
  for i in range(4):part('modular_industrial_pipes_01_pipe02',x+.6,-.25,1.002+i*1.949)
  part('modular_industrial_pipes_01_pipe08',x+.3,-.46,1.06)
 for o in source:remove(o)
 b.ops.object.select_all(action='SELECT');b.context.view_layer.objects.active=next(iter(b.context.scene.objects))
 b.ops.object.join()
 save('works')
def kit():
 def material(name,rgb,rough=.74,metal=0):
  m=b.data.materials.new(name);m.use_nodes=True
  p=m.node_tree.nodes.get('Principled BSDF')
  p.inputs['Base Color'].default_value=(*rgb,1)
  p.inputs['Roughness'].default_value=rough
  p.inputs['Metallic'].default_value=metal
  return m
 rubber=material('Graphite',(.019,.022,.024))
 web=material('Olive',(.093,.092,.059))
 edge=material('Binding',(.05,.051,.034))
 trim=material('Trim',(.166,.142,.088))
 lens=material('Smoked glass',(.024,.041,.049),.13,.68)
 def piece(tag,loc,size,m,bevel=.004,tilt=0):
  b.ops.mesh.primitive_cube_add(size=1,location=loc)
  o=b.context.object;o.name=tag;o.dimensions=size;o.rotation_euler.z=tilt
  o.data.materials.append(m)
  b.ops.object.transform_apply(location=False,rotation=False,scale=True)
  mod=o.modifiers.new('edges','BEVEL');mod.width=bevel;mod.segments=3
  b.ops.object.modifier_apply(modifier=mod.name)
  b.ops.object.transform_apply(location=True,rotation=True,scale=True)
  return o
 for s in [-1,1]:
  piece('visor',(s*.046,-.127,1.664),(.102,.048,.065),rubber,.016,s*.23)
  piece('visor',(s*.045,-.146,1.664),(.087,.02,.048),lens,.012,s*.23)
  piece('visor',(s*.086,-.041,1.663),(.019,.155,.032),edge,.006)
  piece('visor',(s*.092,-.031,1.606),(.032,.083,.099),web,.015)
  piece('visor',(s*.106,-.031,1.605),(.018,.059,.073),rubber,.008)
  for z in [1.39,1.42,1.45,1.48]:
   piece('strapweb',(s*.109,-.126,z),(.067,.055,.028),edge,.007,s*.24)
  piece('strapweb',(s*.119,-.161,1.43),(.055,.017,.059),rubber,.006)
  piece('strapweb',(s*.119,-.171,1.43),(.036,.005,.035),web)
  for i in range(3):
   piece('strapweb',(s*.15,-.146,1.32-.026*i),(.063,.033,.017),web,.004,s*.4)
  piece('pad',(s*.135,-.112,.492),(.139,.054,.172),edge,.025)
  piece('pad',(s*.135,-.14,.494),(.11,.028,.123),rubber,.014)
  for i in range(3):piece('pad',(s*.135,-.155,.456+.04*i),(.084,.009,.009),edge)
  piece('sole',(s*.14,-.051,.028),(.13,.28,.05),rubber,.018)
  for i in range(5):piece('sole',(s*.139,-.104+.009*i,.106+.019*i),(.091,.026,.011),edge,.004,.19*(-1)**i)
  piece('holster',(s*.203,-.011,.73),(.06,.15,.196),edge,.012)
  piece('holster',(s*.232,-.011,.779),(.034,.16,.071),web,.011)
 piece('bib',(0,-.163,1.302),(.237,.051,.24),edge,.022)
 for i in range(4):
  for j in range(5):piece('bib',((j-2)*.043,-.191,1.35-i*.026),(.041,.018,.019),web,.003)
 piece('bib',(0,-.194,1.391),(.128,.013,.035),rubber)
 for i in range(5):piece('bib',((i-2)*.018,-.202,1.39),(.012,.006,.019),trim)
 for i in range(3):
  x=(i-1)*.084
  piece('pouch',(x,-.187,1.16),(.082,.091,.163),edge,.012)
  piece('pouch',(x,-.217,1.2),(.082,.05,.085),web,.008)
  piece('pouch',(x,-.244,1.178),(.022,.011,.052),edge)
  piece('pouch',(x,-.25,1.173),(.018,.01,.016),rubber)

def agent():
 clear()
 b.ops.wm.obj_import(filepath=str(base/'elite/elite.obj'))
 for o in list(b.context.scene.objects):
  if o.name.startswith('MP5'):remove(o)
 for m in b.data.materials:
  if not m.use_nodes:continue
  p=m.node_tree.nodes.get('Principled BSDF')
  p.inputs['Roughness'].default_value=.78
  if m.name=='steel':p.inputs['Metallic'].default_value=.75
  if m.name=='camo':
   # Remap the original camouflage into muted field cloth.
   img=p.inputs['Base Color'].links[0].from_node.image
   import numpy as np
   pixels=np.array(img.pixels[:],dtype=np.float32).reshape(-1,4)
   lum=np.sqrt(pixels[:,:3].mean(axis=1))
   pixels[:,:3]=np.array([.023,.026,.019])+lum[:,None]*np.array([.175,.158,.102])
   img.pixels.foreach_set(pixels.ravel());img.update();img.pack()
  if m.name in ('rubber','leather'):
   m.node_tree.links.remove(p.inputs['Base Color'].links[0])
   p.inputs['Base Color'].default_value=(.029,.032,.028,1)
 kit()
 objects=list(b.context.scene.objects)
 for o in objects:
  b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o
  b.ops.object.transform_apply(location=True,rotation=True,scale=True)
  if o.name in ('arms','legs','boots','vest','hands','head','hat'):
   for p in o.data.polygons:p.use_smooth=True
   sub=o.modifiers.new('cloth','SUBSURF');sub.levels=2
   b.ops.object.modifier_apply(modifier=sub.name)
  if o.name in ('legs','boots','arms','hands'):
   for v in o.data.vertices:
    x,y,z=v.co;s=1 if x>0 else -1
    if o.name in ('legs','boots'):
     v.co.x+=s*.059*min(1,max(0,(.93-z)/.7))
     if o.name=='legs':
      v.co.z-=.025 if z<.34 else 0
      v.co.y+=.005*sin(z*91+6*x)*cos(21*x)
    else:
     # Repose both arms from the source T pose to a two hand carry.
     t=abs(x)-.184
     d=Vector((s*.184,0,1.422))
     upper=Vector((s*.103,-.108,-.255))
     lower=Vector((-.21 if s>0 else .186,-.189,-.009 if s>0 else -.066))
     if t<=.271:
      v.co=d+Vector((s,0,0)).rotation_difference(upper.normalized())@Vector((s*t,y,z-1.422))
     else:
      v.co=d+upper+Vector((s,0,0)).rotation_difference(lower.normalized())@Vector((s*(t-.271),y,z-1.422))
 b.ops.object.select_all(action='DESELECT')
 rig=b.data.armatures.new('Field rig');arm=b.data.objects.new('Patrol',rig)
 b.context.collection.objects.link(arm);b.context.view_layer.objects.active=arm;arm.select_set(True)
 b.ops.object.mode_set(mode='EDIT')
 def bone(name,head,tail,parent=None):
  k=rig.edit_bones.new(name);k.head=head;k.tail=tail
  if parent:k.parent=rig.edit_bones[parent]
 bone('hips',(0,0,.93),(0,0,1.05))
 bone('chest',(0,0,1.05),(0,0,1.52),'hips')
 bone('neck',(0,0,1.52),(0,0,1.79),'chest')
 for s in [-1,1]:
  bone('thigh'+str(s),(s*.095,0,.93),(s*.13,0,.5),'hips')
  bone('shin'+str(s),(s*.13,0,.5),(s*.15,0,.09),'thigh'+str(s))
 b.ops.object.mode_set(mode='OBJECT')
 for o in objects:
  groups={k.name:o.vertex_groups.new(name=k.name) for k in rig.bones}
  for v in o.data.vertices:
   x,y,z=v.co;s=str(1 if x>0 else -1)
   if o.name.startswith(('sole','pad','holster')):
    weights={('shin' if z<.6 else 'thigh')+s:1}
   elif o.name in ('legs','boots') or o.name in ['bladecover','grip','bands','bladeshaft','nobs','stonebag']:
    a=max(0,min(1,(z-.84)/.125));c=max(0,min(1,(.56-z)/.13))
    weights={'hips':a,'thigh'+s:1-a-c,'shin'+s:c}
   else:weights={'neck' if o.name.startswith('visor') or o.name in ('head','hat','innerhat','strap','strapgrip','face') or o.name.startswith(('eye','pupil')) else 'chest':1}
   for k,w in weights.items():
    if w>0:groups[k].add([v.index],w,'REPLACE')
  o.parent=arm;o.modifiers.new('Pose','ARMATURE').object=arm
 b.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 b.context.view_layer.objects.active=objects[0];b.ops.object.join()
 scene=b.context.scene;scene.frame_start=1;scene.frame_end=33;scene.render.fps=24
 for i in range(33):
  t=2*pi*i/32
  for k in arm.pose.bones:
   k.rotation_mode='XYZ'
   if k.name=='hips':k.location=(.024*cos(t),-.018*cos(2*t),0)
   if k.name=='chest':k.rotation_euler=(.035,.066*cos(t),.018*cos(t))
   if k.name=='neck':k.rotation_euler=(-.03,-.09*cos(t),0)
   if k.name.startswith(('thigh','shin')):
    s=-1 if '-' in k.name else 1;lift=max(0,s*cos(t))
    k.rotation_euler.x=(-.36*s*sin(t)-.28*lift) if 'thigh' in k.name else .62*lift
   k.keyframe_insert('rotation_euler',frame=i+1);k.keyframe_insert('location',frame=i+1)
 save('scout',True)
if __name__=='__main__':
 agent();wall()
