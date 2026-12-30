"""Motion study of Moth, for machines without WebGL. Uses the shipped rig."""
import bpy, math, os
from mathutils import Vector
from math import pi

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('public/moth.glb'))
scene = bpy.context.scene
nodes = bpy.data.objects
scene.render.engine = 'CYCLES'
scene.cycles.samples = 42
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = 384
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 92
scene.world = bpy.data.worlds.new('Sky')
scene.world.color = (.14,.17,.29)
pivot = Vector((0,0,1.24))
bpy.ops.object.camera_add(location=(0,6.4,3.9))
cam = bpy.context.object
cam.data.lens = 60
cam.rotation_euler = (pivot - cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera = cam
for point, power, size, color in [((2,-4,4),2300,2.2,(1,.65,.29)),((-4,0,3),1300,2,(.35,.68,1)),((1,4,5),195,4,(.66,.77,1))]:
    bpy.ops.object.light_add(type='AREA', location=point)
    light = bpy.context.object
    light.data.energy, light.data.size, light.data.color = power, size, color
    light.rotation_euler = (pivot - light.location).to_track_quat('-Z','Y').to_euler()

root = nodes['Moth']
for node in list(nodes):
    if node.type not in ('LIGHT','CAMERA'): node.rotation_mode='XYZ'
for i in range(12):
    t = 2*pi*i/12
    root.rotation_euler = (1.04+.035*math.sin(t),.06*math.sin(t),.08)
    root.location = pivot - root.rotation_euler.to_matrix() @ pivot
    nodes['Head'].rotation_euler.x = -.18
    for side, sign in [('L',1), ('R',-1)]:
        nodes['Arm'+side].rotation_euler.y = sign*(1.33+.09*math.sin(t))
        nodes['Arm'+side].rotation_euler.x = .29+sign*.1*math.sin(t)
        nodes['Boot'+side].rotation_euler.x = .13+sign*.34*math.sin(t)
        nodes['Boot'+side].rotation_euler.y = sign*.22
    for j, name in enumerate(['Ribbon','Lining']):
        nodes[name].rotation_euler.y = .26+.22*math.sin(t+j)
        nodes[name].rotation_euler.z = .16+.18*math.cos(t+j)
    scene.render.filepath=os.path.abspath(os.path.join(os.environ.get('MOTH_FRAMES','public/cinema'),'glide-%02d.webp')%i)
    bpy.ops.render.render(write_still=True)
