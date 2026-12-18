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
  # Cross-sections through the outsole, toe box, instep and boot collar.
  rings=[(10,-187,84,58),(14,-193,88,65),(35,-193,88,65),(42,-189,86,63),
         (47,-185,83,61),(65,-183,80,60),(80,-172,79,59),(90,-144,78,57),
         (101,-115,77,56),(130,-86,76,54),(166,-69,75,55),(172,-73,78,58),
         (192,-73,78,58),(197,-65,70,53)]
  verts=[];faces=[];count=32
  for z,front,back,width in rings:
   for i in range(count):
    a=i*2*pi/count
    x=sin(a);y=cos(a)
    def curve(v):return v/max(abs(v),.0001)**.32
    verts.append((s*.14+width*curve(x)*(.96-.06*y)/1000,
                  ((front+back)+(back-front)*curve(y))/2000,z/1000))
  for j in range(len(rings)-1):
   for i in range(count):
    k=j*count+i;l=j*count+(i+1)%count
    faces.append((k,k+count,l+count,l))
  faces.extend([tuple(range(count)),tuple(reversed(range(len(verts)-count,len(verts))))])
  mesh=b.data.meshes.new('Field boot');mesh.from_pydata(verts,[],faces);mesh.update()
  boot=b.data.objects.new('sole',mesh);b.context.collection.objects.link(boot)
  mesh.materials.append(rubber);mesh.materials.append(edge)
  for f in mesh.polygons:
   f.use_smooth=True
   f.material_index=int(f.index//count in (3,7,8,9,11))
  for j in range(9):
   piece('sole',(s*.14,-.17+j*.03,.008),(.095 if j in (0,8) else .112,.021,.016),rubber,.004)
  for i,y in enumerate([-.121,-.104,-.091,-.084,-.077]):
   piece('sole',(s*.14,y,.101+.016*i),(.076,.013,.007),web,.003,.2*(-1)**i)
  piece('collar',(s*.146,-.01,1.462),(.084,.249,.069),edge,.022)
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

# Blender world is Z-up, facing -Y. The stock runs diagonally across the chest.
mount=Matrix.Translation(Vector((-.185,-.145,1.404)))@Matrix.Rotation(-.93,4,'Z')@Matrix.Rotation(.24,4,'Y')@Matrix.Translation(Vector((.59,0,.039)))
def arm_chain(s):
 shoulder=Vector((s*.19,-.008,1.419))
 wrist=mount@Vector((-.045,.078,-.034) if s>0 else (-.396,-.038,-.04))
 axis=wrist-shoulder
 distance=axis.length
 axis.normalize()
 along=(.303**2-.262**2+distance**2)/(2*distance)
 pole=Vector((s*.82,.38,-1))
 pole=(pole-axis*pole.dot(axis)).normalized()
 elbow=shoulder+along*axis+pole*max(.0,.303**2-along**2)**.5
 return shoulder,elbow,wrist

def agent():
 clear()
 b.ops.wm.obj_import(filepath=str(base/'elite/elite.obj'))
 for o in list(b.context.scene.objects):
  if o.name.startswith('MP5') or o.name=='hands':remove(o)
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
  if o.name in ('legs','boots','arms'):
   for v in o.data.vertices:
    x,y,z=v.co;s=1 if x>0 else -1
    if o.name in ('legs','boots'):
     v.co.x+=s*.053*min(1,max(0,(.93-z)/.7))
     if o.name=='boots':
      v.co.z=max(.029,z)
      v.co.y*=.91
     if o.name=='legs':
      v.co.z-=.025 if z<.34 else 0
      v.co.y+=.005*sin(z*91+6*x)*cos(21*x)
    else:
     # Fit the sleeve to the same wrist markers used by grip.py.
     shoulder,elbow,wrist=arm_chain(s)
     t=(abs(x)-.184)/(.661-.184)
     axis=Vector((s,0,0))
     def sleeve(start,end,along):
      offset=axis.rotation_difference((end-start).normalized())@Vector((0,y,z-1.422))
      return start.lerp(end,along)+offset
     bend=max(0,min(1,(t-.415)/.16))
     a=sleeve(shoulder,elbow,t/.5)
     c=sleeve(elbow,wrist,(t-.5)/.5)
     v.co=a.lerp(c,bend)
     v.co.y+=.005*sin(65*t+z*19)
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
  # Parallel bind axes let the browser solve limb rotations in actor space.
  for tag,head,parent in [('thigh',(s*.095,0,.93),'hips'),('shin',(s*.13,0,.5),'thigh'+str(s)),('boot',(s*.14,0,.09),'shin'+str(s))]:
   bone(tag+str(s),head,Vector(head)+Vector((0,0,.075)),parent)
  shoulder,elbow,wrist=arm_chain(s)
  bone('upper'+str(s),shoulder,shoulder+Vector((0,0,.08)),'chest')
  bone('lower'+str(s),elbow,elbow+Vector((0,0,.08)),'upper'+str(s))
 origin=mount.translation
 bone('carry',origin,origin+Vector((0,0,.12)),'chest')
 b.ops.object.mode_set(mode='OBJECT')
 for o in objects:
  groups={k.name:o.vertex_groups.new(name=k.name) for k in rig.bones}
  for v in o.data.vertices:
   x,y,z=v.co;s=str(1 if x>0 else -1)
   if o.name=='arms':
    # Upper and lower sleeves blend around the elbow, even near the centreline.
    def distance(side):
     arm=arm_chain(side)
     return min((v.co-a.lerp(c,max(0,min(1,(v.co-a).dot(c-a)/(c-a).length_squared)))).length for a,c in zip(arm,arm[1:]))
    side=min([-1,1],key=distance)
    a,c,d=arm_chain(side)
    blend=max(0,min(1,.5+(v.co-c).dot((d-a).normalized())/.108))
    weights={'upper'+str(side):1-blend,'lower'+str(side):blend}
   elif o.name.startswith('sole'):weights={'boot'+s:1}
   elif o.name=='boots':
    flex=max(0,min(1,(z-.166)/.08))
    weights={'boot'+s:1-flex,'shin'+s:flex}
   elif o.name.startswith(('pad','holster')):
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
 # Bind pose only. Procedural foot placement is driven by the actual route.
 save('scout')
if __name__=='__main__':
 agent()
 if '--scout-only' not in __import__('sys').argv:wall()
