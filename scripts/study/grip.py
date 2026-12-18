"""Run in Blender on para's FPS ARMS RIG 1.blend, auto-execution disabled."""
from pathlib import Path
import bpy as b
from mathutils import Vector
from math import sin,cos
import sys
sys.path.insert(0,str(Path(__file__).parent))
from prepare import save,clear,load,remove
o=next(o for o in b.context.scene.objects if o.type=='MESH')
world=o.matrix_world.copy()
o.parent=None;o.modifiers.clear();o.matrix_world.identity()
for n in list(b.context.scene.objects):
 if n!=o:remove(n)
# Project into a palm frame, then wrap the fingertips around the fore-end.
depth=o.data.attributes.new('palm_axis','FLOAT','POINT')
for v in o.data.vertices:
 p=world@v.co
 s=1 if p.x>0 else -1
 p.x=abs(p.x)
 p-=Vector((4.977,1.955,-3.085))
 forward=Vector((.38,.855,-.59)).normalized()
 across=Vector((-.28,.62,.32));across=(across-forward*across.dot(forward)).normalized()
 normal=across.cross(forward)
 u,w,h=(p.dot(k)*.09 for k in (forward,across,normal))
 depth.data[v.index].value=u
 if s<0:
  # Keep palm and thumb in the same coordinate frame. Bend only distal fingers.
  a=max(0,u-.09)/.048
  thumb=max(0,min(1,(w-.027)*40))
  q=Vector((-.045+w+min(u,0)*.76,
            .078-.92*min(u,.09)+h*.65-(.043-h)*sin(a)+thumb*.012,
            -.034+min(u,.09)*.22+min(u,0)*.57+.043-(.043-h*.79)*cos(a)+thumb*.012))
  # Close the distal grip around the tapered wooden fore-end. Keep the
  # wrist fixed at its sleeve marker and blend the bend through the palm.
  closure=max(0,min(1,u/.055))
  q.y+=closure*(-.018*thumb-.26*min(0,q.y))
  q.z+=closure*(.012+.005*thumb)
 else:
  if u<0:q=Vector((-.396+u,-.038+u*.58+h,-.04+w+u*.58))
  else:
   a=u/.051
   q=Vector((-.396+(.051-h)*sin(a),-.038+.051-(.051-h)*cos(a),-.04+w))
 v.co=q
# Restore outward normals after transforming the two sides separately.
import bmesh
mesh=bmesh.new();mesh.from_mesh(o.data)
bmesh.ops.recalc_face_normals(mesh,faces=list(mesh.faces))
mesh.to_mesh(o.data);mesh.free()
o.name='Support'
o.data.materials.clear()
m=b.data.materials.new('Field gloves');m.use_nodes=True
p=m.node_tree.nodes.get('Principled BSDF')
p.inputs['Base Color'].default_value=(.049,.052,.041,1);p.inputs['Roughness'].default_value=.88
o.data.materials.append(m)
for f in o.data.polygons:f.use_smooth=True
b.context.view_layer.objects.active=o
o.select_set(True)
sub=o.modifiers.new('smooth','SUBSURF');sub.levels=1
b.ops.object.modifier_apply(modifier=sub.name)
# Split at the glove cuff. Third person uses these same hands, with sleeves
# driven by the scout rig instead of the camera mesh.
b.ops.object.select_all(action='DESELECT')
depth=o.data.attributes['palm_axis']
for f in o.data.polygons:
 f.select=sum(depth.data[i].value for i in f.vertices)/len(f.vertices)<-.02
o.select_set(True)
b.ops.object.mode_set(mode='EDIT');b.ops.mesh.separate(type='SELECTED');b.ops.object.mode_set(mode='OBJECT')
for part in b.context.scene.objects:
 if part!=o:part.name='Forearms'
def material(name,color):
 m=b.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1)
 p.inputs['Roughness'].default_value=.79
 return m
trim=material('Cuff binding',(.022,.023,.019))
band=material('Cuff canvas',(.098,.097,.066))
def cuff(center,axis,name):
 axis=Vector(axis).normalized()
 for i,(z,r,l) in enumerate([(-.022,.048,.056),(-.044,.05,.008),(.001,.046,.008),(-.017,.049,.017)]):
  b.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=l,location=Vector(center)+axis*z)
  c=b.context.object;c.name=name
  c.rotation_mode='QUATERNION';c.rotation_quaternion=Vector((0,0,1)).rotation_difference(axis)
  c.data.materials.append(band if i==0 else trim)
  edge=c.modifiers.new('Bound edge','BEVEL');edge.width=.002;edge.segments=2
  b.ops.object.modifier_apply(modifier=edge.name)
cuff((-.045,.078,-.034),(.76,-.92,.57),'Support cuff')
cuff((-.396,-.038,-.04),(1,.58,.58),'Grip cuff')
save('support')
clear()
load('bolt_action_rifle_7_62')
save('walnut')
