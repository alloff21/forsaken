"""Run in Blender on para's FPS ARMS RIG 1.blend, auto-execution disabled."""
from pathlib import Path
import bpy as b
from mathutils import Vector
from math import sin,cos
import sys
sys.path.insert(0,str(Path(__file__).parent))
from prepare import save,clear,load,remove,base
o=next(o for o in b.context.scene.objects if o.type=='MESH')
world=o.matrix_world.copy()
o.parent=None;o.modifiers.clear();o.matrix_world.identity()
for n in list(b.context.scene.objects):
 if n!=o:remove(n)
# Project into a palm frame, then wrap the fingertips around the fore-end.
for v in o.data.vertices:
 p=world@v.co
 s=1 if p.x>0 else -1
 p.x=abs(p.x)
 p-=Vector((4.977,1.955,-3.085))
 forward=Vector((.38,.855,-.59)).normalized()
 across=Vector((-.28,.62,.32));across=(across-forward*across.dot(forward)).normalized()
 normal=across.cross(forward)
 u,w,h=(p.dot(k)*.09 for k in (forward,across,normal))
 if s<0:
  # Keep palm and thumb in the same coordinate frame. Bend only distal fingers.
  a=max(0,u-.09)/.048
  q=Vector((-.045+w+min(u,0)*.76,
            .078-.92*min(u,.09)+h*.65-(.043-h)*sin(a),
            -.034+min(u,.09)*.31+min(u,0)*.54+.044-(.044-h)*cos(a)))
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
save('support')
clear()
load('bolt_action_rifle_7_62')
save('walnut')
