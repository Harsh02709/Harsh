"""Build Moth, a jointed, interchangeable traveller. Run from the repository root."""
import bpy, math, os
from mathutils import Vector
from math import pi, sin, cos

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
def empty(name, at, parent=None):
    ob = bpy.data.objects.new(name, None)
    scene.collection.objects.link(ob)
    ob.parent, ob.location = parent, at
    return ob

def material(name, color, metal=0, rough=.4, glow=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color,1)
    m.use_nodes = True
    bs = m.node_tree.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value = m.diffuse_color
    bs.inputs['Metallic'].default_value = metal
    bs.inputs['Roughness'].default_value = rough
    if glow:
        bs.inputs['Emission Color'].default_value = m.diffuse_color
        bs.inputs['Emission Strength'].default_value = glow
    return m

skin=material('Honey',(.90,.588,.422),0,.52)
cheek=material('Warmth',(.72,.298,.199),0,.63)
lips=material('Smile',(.066,.012,.008),0,.63)
hair=material('Espresso',(.021,.009,.006),0,.46)
crown=material('Chestnut',(.041,.017,.009),0,.48)
coal=material('Ink',(.006,.003,.002),0,.32)
water=material('Eye whites',(.85,.765,.69),0,.4)
iris=material('Dark amber',(.114,.042,.012),0,.24)
gleam=material('Reflection',(1,.96,.91),0,.25,.7)
gold=material('Marigold',(.92,.243,.019),0,.52)
red=material('Madder',(.64,.061,.009),0,.54)
brass=material('Brass',(.71,.35,.11),.68,.31)
cloth=material('Night wool',(.029,.044,.068),0,.72)
denim=material('Twill',(.058,.089,.124),0,.7)
leather=material('Saddle',(.14,.049,.02),0,.58)
sole=material('Charcoal',(.017,.016,.018),0,.66)
def obj(name,par,at,scale,m):
    o = bpy.context.object
    o.name,o.parent,o.location,o.scale = name,par,at,scale
    o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth=True
    return o
def ball(par,at,scale,m,name='Shell',n=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=round(n*.66),radius=1)
    return obj(name,par,at,scale,m)
def box(par,at,dims,rad,m,name='Block'):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = obj(name,par,at,dims,m)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Machined edges','BEVEL')
    mod.width=rad
    mod.segments=3
    bpy.ops.object.modifier_apply(modifier=mod.name)
    o.modifiers.new('Faces','WEIGHTED_NORMAL')
    bpy.ops.object.modifier_apply(modifier='Faces')
    return o
def tube(par,at,r,lenz,m,rot=(0,0,0),n=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=lenz)
    o=obj('Seal',par,at,(1,1,1),m)
    o.rotation_euler=rot
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return o
def rod(par,a,b,r,m):
    v=Vector(b)-Vector(a)
    o=tube(par,(Vector(a)+Vector(b))*.5,r,v.length,m,n=12)
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return o


# A curved spindle with an elliptical cross section. Used for individual
# overlapping locks, fine brows and the short stitched smile.
def strand(par,points,mat,flat=.76,facets=9):
    vs,fs=[],[]
    if facets>10:
        curved=[points[0]]
        for a,b in zip(points,points[1:]):
            curved.extend([tuple(x*(1-t)+y*t for x,y in zip(a,b)) for t in [.25,.75]])
        points=curved+[points[-1]]
    prev=Vector((0,-1,0))
    for j,(*p,r) in enumerate(points):
        a=Vector(points[max(j-1,0)][:3])
        b=Vector(points[min(j+1,len(points)-1)][:3])
        axis=(b-a).normalized()
        side=axis.cross(prev).normalized()
        prev=side.cross(axis).normalized()
        for i in range(facets):
            t=i*2*pi/facets
            vs.append(Vector(p)+r*(side*cos(t)+prev*flat*sin(t)))
            if j:
                k=(j-1)*facets+i
                l=(j-1)*facets+(i+1)%facets
                fs.append((k,k+facets,l+facets,l))
    mesh=bpy.data.meshes.new('Loft')
    mesh.from_pydata(vs,[],fs)
    o=bpy.data.objects.new('Loft',mesh)
    scene.collection.objects.link(o)
    o.parent=par
    mesh.materials.append(mat)
    for f in mesh.polygons:f.use_smooth=True
    return o

root=empty('Moth',(0,0,0))
body=empty('Coat',(0,0,.68),root)
ball(body,(0,0,.16),(.361,.286,.42),denim,n=20)
ball(body,(0,0,.003),(.375,.297,.188),cloth)
ball(body,(0,0,.06),(.373,.297,.203),denim)
box(body,(0,.256,.17),(.59,.27,.61),.085,leather)
box(body,(0,.345,.29),(.598,.14,.31),.047,cloth)
box(body,(0,.413,.188),(.09,.028,.101),.012,brass)
for i in range(3):
    ball(body,(0,-.292,.046+i*.106),(.021,.016,.021),brass,n=10)
strap=box(body,(-.011,-.288,.17),(.073,.042,.682),.014,leather)
strap.rotation_euler[1]=.96
box(body,(-.295,-.218,-.011),(.244,.14,.207),.046,leather)
box(body,(-.295,-.29,.029),(.25,.037,.105),.015,leather)
ball(body,(-.295,-.311,.009),(.023,.014,.023),brass,n=10)
for s,side in [(-1,'L'),(1,'R')]:
    leg=empty('Boot'+side,(s*.153,0,.613),root)
    ball(leg,(0,0,-.174),(.145,.141,.25),cloth)
    tube(leg,(0,0,-.31),.129,.125,leather)
    tube(leg,(0,0,-.265),.141,.059,sole)
    ball(leg,(0,-.058,-.473),(.149,.206,.136),leather)
    box(leg,(0,-.061,-.561),(.295,.391,.103),.051,sole)
    for z in [-.399,-.359]:
        rod(leg,(-.069,-.151,z),(.072,-.151,z+.01),.013,brass)
    arm=empty('Arm'+side,(s*.324,0,.323),body)
    arm.rotation_euler[1]=-s*.185
    ball(arm,(0,0,-.149),(.130,.141,.246),denim)
    tube(arm,(0,0,-.304),.117,.092,cloth)
    tube(arm,(0,0,-.278),.12,.017,brass)
    ball(arm,(0,-.026,-.407),(.102,.102,.137),skin)
    ball(arm,(-s*.053,-.115,-.402),(.052,.055,.079),skin,n=10)
for z,r,m,tilt in [(.36,.426,red,.19),(.42,.459,gold,-.12),(.49,.426,red,.11)]:
    collar=ball(body,(0,0,z),(r,r*.86,.127),m,n=24)
    collar.rotation_euler[1]=tilt
ball(body,(.371,.026,.413),(.143,.152,.138),gold)
# Curved cloth with two uneven forked tails
def tail(length,width,rise,y,mat,name):
    vs,fs=[],[]
    for j in range(27):
        t=j/26
        for k in range(5):
            p=k/4-.5
            u=t*(1-.065*(1-abs(p*2))*t**9)
            vs.append((length*u,y*u+.12*sin(8*u)+p*p*.058,.12*sin(7*u)+rise*u+p*width*(1+.22*sin(4*u))+.023*cos(10*u+7*p)))
            a=j*5+k
            if j and k:fs.append((a-6,a-5,a,a-1))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs)
    o=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(o)
    o.parent=body
    o.location=(.40,.028,.447)
    mesh.materials.append(mat)
    mat.use_backface_culling=False
    for f in mesh.polygons:f.use_smooth=True
tail(1.03,.23,.30,.20,red,'Ribbon')
tail(.84,.16,.02,.16,gold,'Lining')
head=empty('Head',(0,0,.545),body)
# Round cheeks taper to a soft chin.
face=ball(head,(0,-.059,.544),(.635,.56,.594),skin,n=40)
for v in face.data.vertices:
    if v.co.z<-.45:v.co.x*=1+.17*(v.co.z+.45)
ball(head,(0,.058,.752),(.689,.604,.649),hair,n=32)
ball(head,(0,.214,.443),(.604,.453,.498),hair,n=24)
for s,side in [(-1,'L'),(1,'R')]:
    ball(head,(s*.605,-.105,.426),(.119,.085,.146),skin)
    ball(head,(s*.632,-.177,.428),(.064,.023,.079),cheek)
    eye=empty('Eye'+side,(s*.224,-.529,.461),head)
    eye.rotation_euler[2]=s*.355
    eye.rotation_euler[0]=.114
    ball(eye,(0,0,0),(.116,.052,.128),water,n=20)
    ball(eye,(-.01,-.031,.01),(.1,.046,.117),coal,n=20)
    ball(eye,(-.01,-.045,.001),(.084,.036,.1),iris,n=20)
    ball(eye,(-.016,-.059,.017),(.067,.032,.087),coal,n=20)
    ball(eye,(-.045,-.088,.056),(.024,.012,.024),gleam,n=10)
    ball(eye,(.03,-.078,-.024),(.01,.008,.01),gleam,n=10)
    strand(eye,[(-.12,-.006,.036,.002),(-.079,-.023,.105,.016),(-.016,-.032,.137,.016),(.062,-.021,.119,.014),(.124,-.003,.056,.004)],hair)
    d=.017 if s>0 else 0
    brow=strand(head,[(s*.109,-.597,.657+d,.002),(s*.176,-.579,.693+d,.025),(s*.238,-.555,.698+d,.028),(s*.306,-.52,.677+d,.023),(s*.378,-.478,.642+d,.001)],hair)
    brow.name='Brow'+side
    brow.shape_key_add(name='Basis')
    sad=brow.shape_key_add(name='Wistful')
    for v in sad.data:
        dz=.086*(.237-abs(v.co.x))/.14+.015
        v.co.z+=dz
        v.co.y+=.26*dz-.009
    for k in range(3):
        x=.334+.031*k
        z=.305+.012*cos(k*3)
        y=-.059-.56*math.sqrt(1-(x/.635)**2-((z-.544)/.594)**2)
        ball(head,(s*x,y,z),(.011,.008,.011),leather,n=8)
ball(head,(0,-.588,.338),(.055,.043,.039),skin)
smile=strand(head,[(-.116,-.522,.238,.002),(-.068,-.512,.209,.01),(0,-.512,.198,.013),(.067,-.512,.21,.011),(.114,-.519,.24,.002)],lips,1)
smile.name='Mouth'
smile.shape_key_add(name='Basis')
sad=smile.shape_key_add(name='Wistful')
for v in sad.data:
    # Lift the middle and tuck the corners around the curve of the chin.
    t=min(1,abs(v.co.x)/.116)
    dz=.034-.091*t*t
    v.co.z+=dz
    v.co.y-=.67*dz+.004
    v.co.x*=.85
# An uneven part and cowlick give the silhouette direction.
locks=[
 [(.31,-.07,1.21,.06),(.21,-.285,1.239,.176),(.014,-.451,1.116,.2),(-.25,-.51,.899,.171),(-.456,-.47,.709,.087),(-.536,-.378,.55,.003)],
 [(.31,-.156,1.145,.06),(.241,-.397,1.097,.144),(.119,-.515,.95,.144),(-.022,-.594,.831,.096),(-.141,-.591,.723,.003)],
 [(.28,-.306,1.01,.042),(.235,-.471,.939,.104),(.221,-.555,.841,.079),(.278,-.568,.757,.002)],
 [(.225,-.057,1.208,.031),(.375,-.295,1.107,.18),(.449,-.4,.975,.164),(.571,-.363,.792,.123),(.669,-.275,.669,.042),(.747,-.22,.677,.002)],
 [(-.12,.09,1.243,.108),(-.211,-.191,1.255,.155),(-.428,-.314,1.091,.153),(-.593,-.339,.932,.115),(-.758,-.223,.839,.002)],
 [(.143,.046,1.308,.046),(.009,-.024,1.391,.081),(-.14,-.071,1.446,.049),(-.242,-.091,1.512,.003)],
 [(.311,.041,1.274,.056),(.33,-.026,1.393,.069),(.415,-.044,1.452,.041),(.524,-.06,1.447,.003)]
]
for s in [-1,1]:
    locks.extend([
        [(s*.421,-.19,.996,.112),(s*.562,-.268,.914,.149),(s*.605,-.298,.702,.106),(s*.546,-.33,.436,.002)],
        [(s*.484,.196,1.01,.09),(s*.613,.111,.862,.128),(s*.694,.054,.708,.066),(s*.789,.024,.673,.004)],
        [(s*.43,.309,.79,.126),(s*.565,.239,.542,.135),(s*.635,.176,.381,.068),(s*.693,.117,.345,.002)],
        [(s*.44,.209,.52,.111),(s*.496,.189,.315,.114),(s*.564,.145,.176,.048),(s*.629,.105,.115,.002)]])
for j,lock in enumerate(locks):
    strand(head,lock,crown if j in (1,4,6,9,11) else hair,.8,14)
# Join each rigid piece, retaining the named joints and deformable cloth.
for joint in [o for o in scene.objects if o.type=='EMPTY']:
    pieces=[o for o in joint.children if o.type=='MESH' and o.name not in ['Ribbon','Lining','EyeR','EyeL','BrowL','BrowR','Mouth']]
    if not pieces:continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in pieces:o.select_set(True)
    bpy.context.view_layer.objects.active=pieces[0]
    bpy.ops.object.join()
    pieces[0].name=joint.name+'Mesh'
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/moth.glb'),export_format='GLB',export_yup=True,export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)
# Transparent non-WebGL fallback, using the same geometry
scene.render.engine='CYCLES'
scene.cycles.samples=36
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.resolution_x=660
scene.render.resolution_y=660
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Space")
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.155,.24,1)
root.rotation_euler[2]=-.28
def aim(o):
    o.rotation_euler=(Vector((.18,0,1.36))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.2,-8,1.98))
cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=3.23
aim(cam)
scene.camera=cam
for at,power,size,color in [((-3,-4,6),510,3.3,(1,.93,.8)),((1,3,3.5),820,2.6,(.31,.62,1)),((3,-3,1.8),180,2.4,(.64,.74,1))]:
    bpy.ops.object.light_add(type='AREA',location=at)
    l=bpy.context.object
    l.data.energy=power
    l.data.size=size
    l.data.color=color
    aim(l)
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=96
scene.render.filepath=os.path.abspath('public/moth.webp')
bpy.ops.render.render(write_still=True)


# Render the exact same expression key used for the real-time model.
for name in ['BrowL','BrowR','Mouth']:
    bpy.data.objects[name].data.shape_keys.key_blocks['Wistful'].value=1
scene.render.filepath=os.path.abspath('public/wistful.webp')
bpy.ops.render.render(write_still=True)
for name in ['BrowL','BrowR','Mouth']:
    bpy.data.objects[name].data.shape_keys.key_blocks['Wistful'].value=0
# Additional poses for the low-power path. Each pose is rendered from the same model.
scene.render.resolution_x=384
scene.render.resolution_y=384
scene.cycles.samples=12
def pose(name,legs,arms,swivel=-.39,lean=0):
    root.rotation_euler[2]=swivel
    head.rotation_euler[0]=lean
    for i,side in enumerate(['L','R']):
        bpy.data.objects['Boot'+side].rotation_euler[0]=legs[i]
        bpy.data.objects['Arm'+side].rotation_euler[0]=arms[i]
    scene.render.filepath=os.path.abspath('public/'+name+'.webp')
    bpy.ops.render.render(write_still=True)
pose('sit',(-1.36,-1.49),(-.83,-.62),-.48,-.075)
pose('stride',(.72,-.53),(-.58,.55),-1.02)
pose('step',(-.48,.74),(.56,-.6),-1.02)
pose('pilot',(-.7,-.15),(-.2,.2),pi-.16,-.35)



