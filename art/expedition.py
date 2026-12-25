"""Moth in a field jacket. Run from the repository root with Blender 4.3.

    blender -b --factory-startup --python-exit-code 1 -P art/expedition.py

The original traveller and all its poses are retained. Coarse silhouette and
seam details are geometry. Fine weave and wool nap are procedural in Cycles
and generated in the real-time shader. Export before adding Cycles textures.
"""
import sys
import bpy
import os, random, subprocess, tempfile
from mathutils.bvhtree import BVHTree
from math import pi, sin, cos, exp, sqrt
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random.seed(1879)
# Preserve the authored silhouette at a distance. Reduce subpixel fibres,
# chamfers and circular cross sections before the occlusion bake.
distance = bool(os.environ.get('MOTH_DISTANCE'))
tau=2*pi
def empty(name, at, parent=None):
    ob=bpy.data.objects.new(name,None)
    scene.collection.objects.link(ob)
    ob.parent,ob.location=parent,at
    return ob

def material(name,color,rough=.62,metal=0,glow=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    bs=m.node_tree.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value=m.diffuse_color
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    if glow:
        bs.inputs['Emission Color'].default_value=m.diffuse_color
        bs.inputs['Emission Strength'].default_value=glow
    return m

skin=material('Porcelain',(.71,.400,.273),.69)
cheek=material('Rose',(.51,.157,.106))
lips=material('Lip',(.101,.023,.016))
hair=material('Ebony',(.006,.004,.004),.70)
crown=material('Umber',(.013,.009,.007),.65)
streak=material('Filament',(.028,.018,.012),.65)
coal=material('Ink',(.002,.001,.001),.27)
water=material('Sclera',(.88,.78,.665),.34)
iris=material('Amber',(.18,.057,.012),.18)
gleam=material('Reflection',(1,.96,.91),.24,0,.55)
gold=material('Cashmere',(1,.139,.004),.85)
red=material('Saffron',(.71,.057,.002),.85)
trim=material('Hem',(1,.384,.033),.78)
brass=material('Brass',(.69,.35,.107),.31,.78)
cloth=material('Wool',(.017,.027,.049),.87)
denim=material('Twill',(.033,.068,.101),.84)
edge=material('Braid',(.085,.141,.18),.81)
leather=material('Buffalo',(.075,.023,.01),.56)
suede=material('Suede',(.17,.057,.021),.68)
sole=material('Carbon',(.007,.009,.011),.69)
def geometry(name,par,vs,fs,mat):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs)
    o=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(o)
    o.parent=par
    mesh.materials.append(mat)
    for f in mesh.polygons:f.use_smooth=True
    return o

# Elliptical cross-sections give the jacket and boots a cut and a silhouette.
# Each ring carries height, radii and centre. Ruffle amplitude is in model units.
def loft(par,rows,mat,n=22,ruffle=0):
    vs,fs=[],[]
    for i,(z,rx,ry,x,y) in enumerate(rows):
        for k in range(n):
            a=k*tau/n
            l=ruffle*sin(pi*i/(len(rows)-1))
            r=1+l*(.6*sin(7*a+z*25)+.4*sin(12*a-z*15))
            vs.append((x+rx*r*sin(a),y-ry*r*cos(a),z+l*.37*sin(a*3+8*z)))
            if i:
                u=(i-1)*n+k
                v=(i-1)*n+(k+1)%n
                fs.append((u,v,v+n,u+n))
    fs.append(tuple(range(n))[::-1])
    fs.append(tuple(range(len(vs)-n,len(vs))))
    return geometry('Panel',par,vs,fs,mat)
def band(par,z,x,y,w,h,m,bevel=.008):
    return loft(par,[(k,x*r,y*r,0,0) for k,r in
        [(z-w/2,.97),(z-w/2+bevel,1),(z+w/2-bevel,1),(z+w/2,.97)]],m,h)
def ball(par,at,scale,m,n=14):
    if distance:n=42 if n==76 else max(6,2*int(n*.35))
    vs=[(0,0,-1)]
    fs=[]
    rings=n//2+1
    for i in range(1,rings):
        a=pi*i/rings-pi/2
        for j in range(n):
            t=tau*j/n
            vs.append((sin(t)*cos(a),-cos(t)*cos(a),sin(a)))
            u=1+(i-1)*n+j
            v=1+(i-1)*n+(j+1)%n
            if i==1:fs.append((0,v,u))
            else:fs.append((u-n,v-n,v,u))
            if i==rings-1:fs.append((u,v,1+(rings-1)*n))
    vs.append((0,0,1))
    return geometry('Shell',par,[tuple(a+b*v for a,b,v in zip(at,scale,p)) for p in vs],fs,m)
def box(par,at,dims,rad,m):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object
    o.parent,o.location,o.scale=par,at,dims
    o.data.materials.append(m)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Chamfer','BEVEL')
    mod.width=rad
    mod.segments=1 if distance else 2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for f in o.data.polygons:f.use_smooth=True
    o.modifiers.new('Faces','WEIGHTED_NORMAL')
    bpy.ops.object.modifier_apply(modifier='Faces')
    return o

def smooth(points):
    curved=[points[0]]
    for a,b in zip(points,points[1:]):
        curved.extend([tuple(x*(1-t)+y*t for x,y in zip(a,b)) for t in [.25,.75]])
    return curved+[points[-1]]
def curve(points,flat):
    prev=Vector((0,-1,0))
    for j,(*p,r) in enumerate(points):
        a=Vector(points[max(j-1,0)][:3])
        b=Vector(points[min(j+1,len(points)-1)][:3])
        axis=(b-a).normalized()
        side=axis.cross(prev)
        if side.length<1e-5:side=axis.cross(Vector((0,0,1)))
        side.normalize()
        prev=side.cross(axis).normalized()
        yield Vector(p),side*r,prev*flat*r
def strand(par,points,mat,flat=.8,facets=7):
    vs,fs=[],[]
    for j,(p,a,b) in enumerate(curve(points,flat)):
        for i in range(facets):
            t=i*tau/facets
            vs.append(p+a*cos(t)+b*sin(t))
            if j:
                k=(j-1)*facets+i
                l=(j-1)*facets+(i+1)%facets
                fs.append((k,k+facets,l+facets,l))
    return geometry('Loft',par,vs,fs,mat)
def seam(par,points,r,m):
    return strand(par,[(*p,r) for p in points],m,1,5)

root=empty('Moth',(0,0,0))
body=empty('Coat',(0,0,1.005),root)
# Flared field coat. Side seams meet at the trim above each hip.
loft(body,[(z,w,h,0,y) for z,w,h,y in [
    (-.054,.339,.232,.005),(-.022,.368,.253,.006),(.033,.364,.252,.008),
    (.11,.35,.233,0),(.17,.327,.222,0),(.213,.316,.224,0),(.24,.309,.209,0),
    (.37,.307,.22,0),(.46,.328,.24,0),(.58,.33,.239,0),(.67,.339,.228,.004),
    (.73,.327,.211,.003),(.795,.239,.177,0),(.85,.132,.139,0)]],denim,36,.028)
band(body,-.02,.369,.26,.047,32,cloth)
band(body,.187,.333,.235,.083,28,leather)
band(body,.211,.334,.236,.011,28,suede,.002)
box(body,(0,-.239,.183),(.116,.036,.077),.015,brass)
box(body,(0,-.253,.183),(.084,.019,.045),.006,leather)
seam(body,[(.02,-.256,-.024),(.02,-.226,.232),(.02,-.234,.435),(.02,-.242,.61),(.02,-.21,.713)],.009,cloth)
for i in range(4):
    ball(body,(-.012,-.236-.005*i,.281+i*.109),(.018,.013,.018),brass,n=10)
# Twin lines of real top stitching on the placket and raised collar seam.
for side in (-1,1):
    for i in range(16):
        x=.025+side*.027
        z=.268+.026*i
        y=-.228-.017*sin(6*(z-.29))
        seam(body,[(x,y,z),(x+.001,y,z+.015)],.0029,edge)
    for i in range(12):
        a=.1+.105*i
        seam(body,[(.36*side*sin(u),-.26*cos(u),-.011) for u in (a,a+.056)],.0033,suede)
# Expedition pack with stitched leather lid, frame rails and folded bedroll.
box(body,(0,.242,.419),(.53,.223,.651),.069,leather)
box(body,(0,.334,.404),(.474,.102,.526),.038,suede)
box(body,(0,.385,.538),(.493,.046,.208),.02,leather)
# Brass compass rose on the back and top-stitched lid.
ball(body,(0,.403,.527),(.079,.019,.079),brass,16)
ball(body,(0,.411,.527),(.064,.017,.065),cloth,16)
needle=box(body,(0,.431,.527),(.021,.011,.096),.005,gold)
needle.rotation_euler[1]=.49
ball(body,(0,.441,.527),(.017,.01,.017),brass,8)
for z in (.309,.601):
    seam(body,[(-.226,.408,z),(.226,.408,z)],.0045,suede)
bed=ball(body,(0,.296,.716),(.369,.111,.115),denim,22)
for s in (-1,1):
    box(body,(s*.184,.389,.446),(.052,.04,.453),.012,leather)
    box(body,(s*.184,.419,.393),(.068,.018,.074),.008,brass)
    box(body,(s*.184,.427,.393),(.044,.012,.049),.006,leather)
    box(body,(s*.26,.296,.391),(.038,.068,.484),.018,brass)
    box(body,(s*.269,.304,.427),(.06,.074,.345),.021,denim)
    bedband=band(body,0,.101,.104,.035,16,leather)
    bedband.location=(s*.18,.296,.716)
    bedband.rotation_euler[1]=pi/2
    seam(body,[(s*.229,-.195,-.021),(s*.198,-.178,.14),(s*.17,-.187,.329),(s*.19,-.199,.55),(s*.229,-.161,.713)],.006,edge)
# Wide strap and cross-body instrument pouch.
strap=[(-.268,-.208,.082),(-.164,-.239,.234),(-.048,-.253,.389),(.075,-.257,.54),(.205,-.203,.72),(.244,-.11,.757),(.259,.038,.729),(.238,.18,.653)]
seam(body,strap,.035,leather)
for s in (-1,1):
    seam(body,[(x+s*.02,y-.027,z-s*.012) for x,y,z in strap[:6]],.004,suede)
box(body,(-.27,-.206,.075),(.236,.139,.204),.031,leather)
box(body,(-.27,-.275,.125),(.24,.021,.106),.01,suede)
box(body,(-.27,-.292,.072),(.044,.018,.077),.007,leather)
ball(body,(-.27,-.306,.063),(.015,.011,.015),brass,n=10)
for s,side in [(-1,'L'),(1,'R')]:
    leg=empty('Boot'+side,(s*.159,0,1.049),root)
    loft(leg,[(z,w,h,0,y) for z,w,h,y in [
        (-.52,.11,.128,0),(-.472,.124,.14,-.011),
        (-.373,.128,.128,.007),(-.319,.12,.14,.008),(-.174,.143,.151,0),
        (-.075,.159,.176,0),(.028,.153,.169,0)]],cloth,18,.055)
    seam(leg,[(s*.126,0,-.457),(s*.123,0,-.312),(s*.154,0,-.085)],.006,edge)
    box(leg,(s*.117,0,-.274),(.066,.207,.195),.029,denim)
    box(leg,(s*.142,0,-.215),(.033,.216,.079),.012,cloth)
    knee=empty('Knee'+side,(0,0,-.47),leg)
    ball(knee,(0,0,0),(.128,.133,.119),cloth,12)
    loft(knee,[(z+.47,w,h,0,y) for z,w,h,y in [
        (-.74,.109,.106,0),(-.656,.116,.131,0),(-.596,.12,.13,.002),
        (-.568,.11,.124,.006),(-.506,.134,.129,-.012),(-.469,.122,.13,-.011)]],cloth,18,.048)
    seam(knee,[(s*.118,0,-.154),(s*.135,0,-.014)],.006,edge)
    loft(knee,[(z+.47,w,h,0,y) for z,w,h,y in [
        (-.988,.13,.207,-.051),(-.959,.136,.216,-.061),(-.91,.139,.221,-.06),
        (-.872,.128,.209,-.064),(-.841,.117,.169,-.041),(-.789,.11,.128,-.008),
        (-.739,.114,.126,.001),(-.706,.109,.133,.004),(-.632,.127,.134,0)]],leather,20,.021)
    band(knee,-.172,.134,.143,.061,20,suede)
    band(knee,-.233,.12,.136,.021,20,sole)
    box(knee,(0,-.059,-.533),(.277,.441,.09),.031,sole)
    for j in range(3):
        z=-.27-j*.055
        y=-.137-j*j*.019
        for k in [-1,1]:
            seam(knee,[(k*.053,y+.009,z),(0,y-.009,z-.018),(-k*.053,y-.012,z-.037)],.007,suede)
            ball(knee,(k*.053,y+.009,z),(.009,.008,.01),brass,n=8)
    arm=empty('Arm'+side,(s*.322,0,.686),body)
    arm.rotation_euler[1]=-s*.142
    loft(arm,[(z,x,x*1.09,0,y) for z,x,y in [
        (-.359,.097,-.005),(-.291,.112,0),(-.261,.096,0),
        (-.212,.119,0),(-.085,.126,0),(.02,.118,0),(.068,.078,0),(.091,.018,0)]],denim,19,.048)
    elbow=empty('Elbow'+side,(0,0,-.333),arm)
    ball(elbow,(0,0,0),(.111,.117,.11),denim,12)
    loft(elbow,[(z+.333,x,x*1.09,0,y) for z,x,y in [
        (-.601,.087,-.039),(-.543,.105,-.034),(-.478,.119,-.024),(-.435,.104,-.02),
        (-.386,.121,-.014),(-.331,.104,-.005)]],denim,19,.047)
    for z,w,m in [(-.574,.079,cloth),(-.534,.017,suede),(-.525,.008,brass)]:
        cuff=band(elbow,z+.333,.112,.123,w,17,m,.002)
        cuff.location.y=-.034
    seam(elbow,[(s*.09,-.019,-.253),(s*.111,0,-.057)],.0065,edge)
    seam(arm,[(s*.119,0,-.25),(s*.124,0,-.099),(s*.104,-.019,.031)],.0065,edge)
    patch=ball(arm,(s*.12,-.004,-.13),(.016,.072,.083),cloth)
    bandage=ball(arm,(s*.136,-.004,-.13),(.004,.039,.039),gold,10)
    ball(elbow,(0,-.056,-.34),(.089,.091,.106),leather)
    ball(elbow,(-s*.047,-.128,-.343),(.04,.04,.073),suede,12)
    for j in range(3):
        ball(elbow,(s*.017,-.11+j*.053,-.397),(.063,.034,.059),leather,10)
# Folded high collar and windblown, striped knitted scarf.
for z,r,m,tilt in [(.767,.337,red,.15),(.829,.374,gold,-.129),(.882,.356,red,.105),(.918,.317,gold,.04)]:
    collar=loft(body,[(q,r*k,r*k*.859,0,0) for q,k in [
        (-.096,.78),(-.082,.93),(-.046,.989),(.011,1),(.058,.98),(.087,.869)]],m,38,.036)
    collar.location.z=z
    collar.rotation_euler[1]=tilt
ball(body,(.343,.021,.844),(.114,.126,.126),gold)
def tail(length,width,rise,y,mat,name):
    vs,fs=[],[]
    steps=46
    for j in range(steps+1):
        t=j/steps
        for k in range(8):
            p=k/7-.5
            u=t*(1-.068*(1-abs(p*2))*t**9)
            vs.append((length*u,y*u+.127*sin(7*u)+p*p*.122+.088*p*sin(9*u)+.011*cos(3*u-15*p),
                       .141*sin(7*u)+rise*u+p*width*(1+.21*sin(4*u))+.029*cos(10*u+8*p)+.005*sin(4*u+21*p)))
            a=j*8+k
            if j and k:fs.append((a-9,a-8,a,a-1))
    o=geometry(name,body,vs,fs,mat)
    o.location=(.334,.028,.867)
    o.data.materials.append(trim)
    for f in o.data.polygons:
        if f.index//7 in (steps-5,steps-4,steps-2):f.material_index=1
    for m in [mat,trim]:m.use_backface_culling=False
tail(1.12,.229,.273,.257,gold,'Ribbon')
tail(.864,.151,-.032,.328,red,'Lining')
# Keep Moth's original fringe and expression rig, with softer eyes, hollow
# sockets, a narrower jaw, sculpted cheeks, a nose bridge and warm skin.
head=empty('Head',(0,0,.915),body)
head.scale=(.745,.785,.825)
face=ball(head,(0,-.059,.544),(.635,.56,.594),skin,n=76)
def relief(x,z):
    def hill(x0,z0,a,b):
        return exp(-(((x-x0)/a)**2+((z-z0)/b)**2))
    return .037*hill(.241,.478,.15,.12)-.018*hill(.284,.326,.16,.11)-.034*hill(0,.396,.048,.14)-.018*hill(.231,.65,.17,.06)-.023*hill(0,.21,.184,.114)
for v in face.data.vertices:
    x,y,z=v.co
    if y<-.18:v.co.y+=relief(abs(x),z)*min(1,(-y-.18)/.238)
    if z<.397:v.co.x*=1-.173*((.397-z)/.447)**1.43
ball(head,(0,.086,.78),(.672,.592,.603),hair,n=32)
ball(head,(0,.242,.465),(.582,.429,.486),hair,n=24)
for s,side in [(-1,'L'),(1,'R')]:
    ball(head,(s*.597,-.075,.426),(.105,.08,.143),skin)
    ball(head,(s*.629,-.145,.43),(.064,.023,.093),cheek)
    strand(head,smooth([(s*.66,-.163,.466,.009),(s*.64,-.174,.494,.013),(s*.593,-.168,.49,.011),(s*.61,-.169,.412,.013)]),skin)
    eye=empty('Eye'+side,(s*.229,-.536,.475),head)
    eye.rotation_euler[2]=s*.36
    eye.rotation_euler[0]=.093
    ball(eye,(0,0,0),(.124,.04,.085),water,n=20)
    ball(eye,(-.006,-.022,.008),(.085,.029,.087),coal,n=18)
    ball(eye,(-.006,-.027,.004),(.074,.03,.077),iris,n=18)
    ball(eye,(-.009,-.039,.016),(.055,.027,.062),coal,n=16)
    ball(eye,(-.041,-.06,.048),(.014,.006,.013),gleam,n=10)
    ball(eye,(.028,-.058,-.018),(.008,.005,.008),gleam,n=8)
    strand(eye,smooth([(-.139,-.005,.013,.002),(-.095,-.018,.085,.012),(-.014,-.031,.107,.015),(.072,-.019,.092,.014),(.142,-.004,.026,.003)]),crown)
    strand(eye,smooth([(-.135,-.002,-.009,.001),(-.073,-.016,-.073,.008),(.002,-.02,-.092,.011),(.087,-.011,-.071,.008),(.137,-.001,-.019,.002)]),cheek)
    # Warm lower lid and a few curved lashes, kept within the eye joint.
    for q in range(4):
        x=s*(.061+.016*q)
        z=.094-.01*q
        strand(eye,[(x,-.026,z,.004),(x+.013*s,-.037,z+.013,.003),
                    (x+.024*s,-.034,z+.016,.0003)],hair,1,4)
    for q in range(16):
        a=q*tau/16
        x=.058*cos(a)-.008
        z=.063*sin(a)+.004
        strand(eye,[(x,-.048,z,.001),(x*1.16,-.042,z*1.12,.003)],iris,1,4)
    d=.012 if s>0 else 0
    brow=strand(head,smooth([(s*.11,-.61,.648+d,.004),(s*.167,-.61,.674+d,.021),(s*.247,-.579,.692+d,.025),(s*.334,-.538,.668+d,.014),(s*.402,-.468,.611+d,.001)]),hair)
    brow.name='Brow'+side
    brow.shape_key_add(name='Basis')
    sad=brow.shape_key_add(name='Wistful')
    for v in sad.data:
        dz=.059*(.237-abs(v.co.x))/.14+.01
        v.co.z+=dz
        v.co.y+=.184*dz-.006
    for k in range(6):
        x=.284+.024*k
        z=.315+random.uniform(-.039,.028)
        rim=1-.173*((.397-z)/.447)**1.43
        y=-.059-.56*sqrt(1-(x/rim/.635)**2-((z-.544)/.594)**2)+relief(x/rim,z)
        sz=random.uniform(.005,.012)
        ball(head,(s*x,y-.001,z),(sz,.008,sz*.79),suede,n=8)
ball(head,(0,-.603,.359),(.058,.045,.044),skin)
for s in (-1,1):
    ball(head,(s*.047,-.591,.341),(.033,.026,.025),skin,12)
    ball(head,(s*.039,-.616,.334),(.012,.006,.005),cheek,n=8)
smile=strand(head,smooth([(-.129,-.533,.232,.004),(-.085,-.533,.216,.011),(0,-.535,.204,.012),(.086,-.533,.215,.012),(.134,-.536,.245,.004)]),lips,1)
smile.name='Mouth'
smile.shape_key_add(name='Basis')
sad=smile.shape_key_add(name='Wistful')
for v in sad.data:
    t=min(1,abs(v.co.x)/.133)
    dz=.027-.071*t*t
    v.co.z+=dz
    v.co.y-=.65*dz+.002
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
    lock=smooth(lock)
    strand(head,lock,crown if j in (1,4,6,9,11) else hair,.8,7 if distance else 10)
    # Fine, tapered fibres follow each lock, lifting above it near the tip.
    # Vary root density, parting, length and curl across each hair bundle.
    groom=random.Random(421+j)
    for k in range(2 if distance else 17):
        samples=[]
        offset=.14+k*.37+groom.uniform(-.16,.12)
        loose=k%4==0
        spread=groom.uniform(-.05,.085)
        lift=groom.uniform(.04,.106) if loose else groom.uniform(.008,.03)
        for i,(p,a,b) in enumerate(curve(lock,.8)):
            t=i/(len(lock)-1)
            theta=offset+.22*sin(t*4+j)+.28*spread*cos(t*9)
            pos=p+(1.018+.16*t*t)*(a*cos(theta)+b*sin(theta))
            pos+=Vector((spread*t,-lift*(.65+.29*sin(theta)),lift*cos(theta)))*sin(pi*t)
            pos+=Vector((spread+.021,-.018,-lift))*t**4
            samples.append((*pos,.00025+(.0019 if loose else .0031)*sin(pi*t)**.55))
        strand(head,samples,streak if k%3==0 else hair if k%3==1 else crown,1,4)
# Break the round crown outline with wind-combed locks and tapered wisps.
groom=random.Random(571)
for i in range(9 if distance else 69):
    s=1 if i%2 else -1
    a=groom.uniform(-1.17,1.54)
    start=groom.uniform(.04,.63)
    length=groom.uniform(.67,1.56)
    wave=groom.uniform(-.18,.24)
    height=groom.uniform(.018,.083)
    path=[]
    for j in range(9):
        u=j/8
        t=start+length*u
        az=a+wave*sin(u*pi)+.09*cos(u*6)
        r=.646+height*sin(pi*u)+.072*u**4
        path.append((s*r*sin(t)*cos(az)+.063*u**4,.082+.962*r*sin(t)*sin(az),
                     .781+(.622+height)*cos(t)+.028*sin(10*u+i)-.055*u*u,.00035+.0044*sin(pi*u)**.65))
    strand(head,path,hair if i%3 else crown,1,4)
# Directional hair at the nape reads clearly in the chase camera.
for i in range(12):
    a=pi*(i/11-.5)*.84
    path=[]
    for k,(z,rad,width) in enumerate([(1.387,.136,.049),(1.147,.498,.173),(.858,.645,.217),(.479,.639,.197),(.245,.59,.126),(.049,.598,.002)]):
        theta=a+.257*cos(.8*k)-.17*sin(i*.997+.91*k)+.02*i
        path.append((.946*rad*sin(theta),.075+rad*cos(theta),z+random.uniform(-.07,.069),width*.89))
    strand(head,smooth(path),hair if i%3 else crown,.84,6 if distance else 8)
    for k in (() if distance else (-1.3,-1,-.5,0,.5,1,1.3)):
        tuft=[]
        for j,(x,y,z,w) in enumerate(path):
            strand_dir=a+.51*k+.125*j
            tuft.append((x+.794*w*sin(strand_dir),y+.79*w*cos(strand_dir),z-.031*k,.0006 if j==len(path)-1 else .0048))
        strand(head,smooth(tuft),streak if k==1 else hair,.85,4)

# Merge meshes within each rigid joint. Keep shape keys, eyes and both
# independent scarf tails movable. Bake soft local occlusion into vertex colour.
for joint in [o for o in scene.objects if o.type=='EMPTY']:
    pieces=[o for o in joint.children if o.type=='MESH' and o.name not in ['Ribbon','Lining','BrowL','BrowR','Mouth']]
    if not pieces:continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in pieces:o.select_set(True)
    bpy.context.view_layer.objects.active=pieces[0]
    bpy.ops.object.join()
    pieces[0].name=joint.name+'Mesh'
# The head is authored in canonical units. The underlying diffuse material
# remains shared. Vertex colours carry only local variation, avoiding UVs.
def tint(o):
    layer=o.data.color_attributes.new(name='Flush',domain='POINT',type='BYTE_COLOR')
    for v in o.data.vertices:
        x,y,z=v.co
        x=abs(x)
        blush=exp(-(((x-.301)/.169)**2+((z-.333)/.103)**2))
        ao=1-.44*exp(-((z-.008)/.18)**2)-.235*exp(-((z-.829)/.148)**2)
        if y>-.19:blush=0
        layer.data[v.index].color=(ao,ao*(1-.29*blush),ao*(1-.23*blush),1)
tint(bpy.data.objects['HeadMesh'])
# Bake short-range occlusion in the rest pose, then group primitives by
# shader response, retaining each part's original pigment per vertex. This
# keeps texture requests at zero and avoids drawing every seam separately.
def bake():
    bpy.context.view_layer.update()
    meshes=[o for o in scene.objects if o.type=='MESH']
    vertices,faces=[],[]
    for o in meshes:
        start=len(vertices)
        vertices.extend(o.matrix_world@v.co for v in o.data.vertices)
        faces.extend([tuple(k+start for k in p.vertices) for p in o.data.polygons])
    tree=BVHTree.FromPolygons(vertices,faces)
    directions=[]
    for j in range(34):
        z=(j+.5)/17-1
        a=j*2.39996
        r=sqrt(1-z*z)
        directions.append(Vector((r*cos(a),r*sin(a),z)))
    sewn=material('Fieldcloth',(1,1,1),.79)
    locks=material('Locks',(1,1,1),.69)
    wax=material('Hide',(1,1,1),.59)
    knit=material('Knit',(1,1,1),.86)
    knit.use_backface_culling=False
    eye=material('Glass',(1,1,1),.24)
    groups={cloth:sewn,denim:sewn,edge:sewn,gold:knit,red:knit,trim:knit,
            hair:locks,crown:locks,streak:locks,leather:wax,suede:wax,sole:wax,
            water:eye,iris:eye,coal:eye}
    changed=[]
    for o in meshes:
        mesh=o.data
        normal_matrix=o.matrix_world.inverted().transposed().to_3x3()
        old=list(mesh.materials)
        changed.append((mesh,old,[p.material_index for p in mesh.polygons]))
        pigment=[None]*len(mesh.vertices)
        for f in mesh.polygons:
            for k in f.vertices:pigment[k]=old[f.material_index]
        layer=mesh.color_attributes.new(name='Light',domain='POINT',type='FLOAT_COLOR')
        mesh.color_attributes.active_color=layer
        mesh.color_attributes.render_color_index=len(mesh.color_attributes)-1
        for v,m in zip(mesh.vertices,pigment):
            normal=(normal_matrix@v.normal).normalized()
            pos=o.matrix_world@v.co+normal*.0025
            ao=0
            if m not in (water,iris,coal,gleam,gold,red,trim):
                for d in directions:
                    n=d.dot(normal)
                    if n<.13:continue
                    dist=tree.ray_cast(pos,d,.109)[3]
                    if dist is not None:ao+=n*(1-dist/.109)**2
            occlusion=1-min(.54,.095*ao)
            rgb=list(m.diffuse_color[:3]) if m in groups else [1,1,1]
            if m==skin:
                blush=mesh.color_attributes['Flush'].data[v.index].color
                rgb=[a*b for a,b in zip(rgb,blush[:3])]
            if m in (streak,hair,crown):
                occlusion*=1+.17*sin(v.co.x*468+v.co.y*261+v.co.z*74)
            layer.data[v.index].color=(*(a*occlusion for a in rgb),1)
        slots=[groups.get(m,m) for m in old]
        index=[slots.index(m) for m in slots]
        for p in mesh.polygons:p.material_index=index[p.material_index]
        for i,m in enumerate(slots):mesh.materials[i]=m
    return changed
changed=bake()

os.makedirs('public/poses',exist_ok=True)
quick=os.environ.get('MOTH_PREVIEW')
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/expedition-low.glb' if distance else 'public/expedition.glb'),export_format='GLB',export_yup=True,export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)

if distance:sys.exit(0)

for mesh,materials,indices in changed:
    for i,m in enumerate(materials):mesh.materials[i]=m
    for f,i in zip(mesh.polygons,indices):f.material_index=i
# Cycles uses the same geometry and lighting direction as the WebGL rig.
for m in [skin,cheek,denim,cloth,gold,red,trim,leather,suede,hair,crown]:
    nt=m.node_tree
    shader=nt.nodes['Principled BSDF']
    noise=nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=162 if m in (skin,cheek,hair,crown) else 94
    noise.inputs['Detail'].default_value=2
    bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.23
    bump.inputs['Distance'].default_value=.001 if m in (skin,cheek) else .007
    nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    if m==skin:
        attr=nt.nodes.new('ShaderNodeVertexColor')
        attr.layer_name='Flush'
        mul=nt.nodes.new('ShaderNodeMixRGB')
        mul.blend_type='MULTIPLY'
        mul.inputs[0].default_value=1
        mul.inputs[1].default_value=m.diffuse_color
        nt.links.new(attr.outputs[0],mul.inputs[2])
        nt.links.new(mul.outputs[0],shader.inputs['Base Color'])
        shader.inputs['Subsurface Weight'].default_value=.26
        shader.inputs['Subsurface Scale'].default_value=.038
        shader.inputs['Specular IOR Level'].default_value=.26
    if m in [denim,cloth,gold,red,trim]:
        shader.inputs['Sheen Weight'].default_value=.24
        # Crossed warp and weft displaced in local coordinates, independent of UV.
        axes=nt.nodes.new('ShaderNodeTexCoord')
        weave=nt.nodes.new('ShaderNodeMath')
        weave.operation='MULTIPLY'
        for i,axis in enumerate(['X','Z']):
            wave=nt.nodes.new('ShaderNodeTexWave')
            wave.bands_direction=axis
            wave.inputs['Scale'].default_value=(31 if m in [gold,red,trim] else 52)*(1+i*.36)
            wave.inputs['Distortion'].default_value=1.6
            nt.links.new(axes.outputs['Object'],wave.inputs['Vector'])
            nt.links.new(wave.outputs['Fac'],weave.inputs[i])
        nt.links.new(weave.outputs[0],bump.inputs['Height'])
        bump.inputs['Strength'].default_value=.42
        bump.inputs['Distance'].default_value=.0034
    if m in (hair,crown,streak):
        shader.inputs['Specular IOR Level'].default_value=.29
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.engine='CYCLES'
scene.cycles.samples=12 if quick else 54
scene.cycles.max_bounces=4
scene.cycles.use_denoising=False
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.019
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=660 if quick else 880
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Space")
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.096,.126,.19,1)
def aim(o):
    o.rotation_euler=(Vector((.119,0,1.588))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.127,-8.65,2.38))
cam=bpy.context.object
cam.data.lens=84
aim(cam)
scene.camera=cam
for at,power,size,color in [((-3.5,-3.6,5.8),325,4.6,(1,.842,.711)),((2,3,4.6),585,3.45,(.56,.734,1)),((3,-3,1.98),98,3,(.61,.78,1)),((-3.5,1.4,3.17),895,2.35,(1,.475,.211))]:
    bpy.ops.object.light_add(type='AREA',location=at)
    l=bpy.context.object
    l.data.energy=power
    l.data.size=size
    l.data.color=color
    aim(l)
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=93
def render(name):
    scene.render.filepath=os.path.abspath('public/poses/'+name+'.webp')
    bpy.ops.render.render(write_still=True)
def pose(name,legs,arms,swivel=-.416,lean=.056,sad=0):
    root.rotation_euler[2]=swivel
    head.rotation_euler[0]=lean
    head.rotation_euler[2]=.12
    head.rotation_euler[1]=-.046+.11*sad
    for i,side in enumerate(['L','R']):
        bpy.data.objects['Boot'+side].rotation_euler[0]=legs[i]
        bpy.data.objects['Arm'+side].rotation_euler[0]=arms[i]
        bpy.data.objects['Knee'+side].rotation_euler[0]=(1.06+i*.286 if name.startswith('sit') else .039+max(0,legs[i]-.17)*.65)
        bpy.data.objects['Elbow'+side].rotation_euler[0]=(-.998 if name.startswith('sit') else -.167-.31*abs(arms[i]))
    for part in ['BrowL','BrowR','Mouth']:
        bpy.data.objects[part].data.shape_keys.key_blocks['Wistful'].value=sad
    render(name)
def environment_poses():
    # Keep contact points fixed across the various offline lighting rigs.
    # Each tuple is a set of key, rim, bounce and edge source energies/colours.
    lights=[o for o in scene.objects if o.type=='LIGHT']
    settings=[(o.data.energy,tuple(o.data.color),o.location.copy()) for o in lights]
    sky=scene.world.node_tree.nodes['Background'].inputs[0]
    default_sky=tuple(sky.default_value)
    scene.render.resolution_x=scene.render.resolution_y=660
    scene.cycles.samples=36
    for rig,atmosphere,energy,colors,source in [
        ('frost',(.065,.126,.22),(255,810,162,630),[(.72,.84,1),(.38,.71,1),(.44,.64,1),(1,.79,.51)],1),
        ('embers',(.14,.046,.021),(143,360,139,1520),[(1,.73,.56),(1,.28,.067),(1,.34,.13),(1,.51,.157)],1),
        ('twilight',(.047,.048,.117),(211,580,96,830),[(1,.807,.74),(.35,.41,1),(.34,.67,.9),(1,.57,.38)],-1)]:
        sky.default_value=(*atmosphere,1)
        for i,o in enumerate(lights):
            o.location.x=settings[i][2].x*-source
            o.data.energy=energy[i]
            o.data.color=colors[i]
            aim(o)
        # Pass the seated joint configuration directly to pose().
        pose('sit-'+rig,(-1.39,-1.46),(-.321,-.252),-.48,-.075)
    for lamp,(power,col,at) in zip(lights,settings):
        lamp.location=at
        aim(lamp)
        lamp.data.energy=power
        lamp.data.color=col
    sky.default_value=default_sky
    scene.render.resolution_x=scene.render.resolution_y=880
    scene.cycles.samples=54

if not quick:
    environment_poses()
    if os.environ.get('MOTH_LIGHTS_ONLY'):
        sys.exit(0)

pose('idle',(-.053,.037),(.058,-.091))
if not quick:
    pose('wistful',(-.053,.037),(.058,-.091),lean=-.049,sad=.85)
    scene.render.resolution_x=scene.render.resolution_y=600
    scene.cycles.samples=36
    pose('sit',(-1.39,-1.46),(-.321,-.252),-.48,-.075)
    pose('stride',(.46,-.47),(-.36,.49),-1.02)
    pose('walk',(-.45,.48),(.48,-.36),-1.02)

def glide():
    # Render chase-camera poses, keeping lift, centre of rotation and bank
    # consistent with the live animation. ImageMagick packs a lossless grid.
    cam.location=(0,8.55,1.936)
    pivot=Vector((0,0,1.55))
    cam.rotation_euler=(pivot-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=91
    scene.render.resolution_x=scene.render.resolution_y=320
    scene.cycles.samples=24 if not quick else 12
    head.rotation_euler=(.147,0,0)
    tails=[bpy.data.objects[n] for n in ('Ribbon','Lining')]
    original=[[v.co.copy() for v in o.data.vertices] for o in tails]
    with tempfile.TemporaryDirectory() as folder:
        files=[]
        for i in range(1 if quick else 12):
            t=tau*i/12
            root.rotation_euler=(1.006+.05*sin(t),.073*sin(t),.073)
            root.location=pivot-root.rotation_euler.to_matrix()@pivot
            for side,sign in [('L',1),('R',-1)]:
                bpy.data.objects['Arm'+side].rotation_euler=(-.302+sign*.132*sin(t),sign*(1.204+.108*sin(t)),0)
                bpy.data.objects['Boot'+side].rotation_euler=(.026+sign*.245*sin(t+.54),sign*.166,0)
                bpy.data.objects['Knee'+side].rotation_euler[0]=.21+.16*sign*sin(t)
                bpy.data.objects['Elbow'+side].rotation_euler[0]=-.13-.039*sign*sin(t)
            for j,o in enumerate(tails):
                for v,source in zip(o.data.vertices,original[j]):
                    x=source.x
                    v.co=(x*.94,source.y-.29*x+.148*x*sin(x*4-t),
                          source.z-.324*x+.211*x*sin(x*6-t+j*.29))
            if i==0:render('pilot')
            if not quick:
                path=os.path.join(folder,'%02d.png'%i)
                files.append(path)
                scene.render.image_settings.file_format='PNG'
                scene.render.filepath=path
                bpy.ops.render.render(write_still=True)
        if not quick:
            subprocess.run(['magick','montage',*files,'-tile','4x3','-geometry','320x320+0+0','-background','none','-quality','91','public/poses/glide.webp'],check=True)
    for tail,positions in zip(tails,original):
        for v,source in zip(tail.data.vertices,positions):v.co=source
glide()

def portrait():
    # Project cover. The plate is mounted far behind the model so the lens
    # can resolve the expression and throw both sky and near dust out of focus.
    pose_camera=Vector((.251,-5.36,2.36))
    target=Vector((.246,0,2.232))
    cam.location=pose_camera
    cam.rotation_euler=(target-pose_camera).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=43
    cam.data.dof.use_dof=True
    cam.data.dof.focus_distance=4.916
    cam.data.dof.aperture_fstop=.218
    cam.data.dof.aperture_blades=8
    root.location=(0,0,0)
    root.rotation_euler=(0,0,-.42)
    head.rotation_euler=(.094,-.061,.087)
    bpy.data.objects['ArmL'].rotation_euler=(-.231,.21,0)
    bpy.data.objects['ElbowL'].rotation_euler=(-.314,0,0)
    bpy.data.objects['ArmR'].rotation_euler=(-.448,-.106,0)
    bpy.data.objects['ElbowR'].rotation_euler=(-1.37,0,-.92)
    for name in ('Ribbon','Lining'):
        tail=bpy.data.objects[name]
        tail.rotation_euler=(.092,-.122,-.043)
        tail.scale.x=1.18
    bpy.ops.mesh.primitive_plane_add(size=1,location=(.12,14,2.104),rotation=(pi/2,0,0))
    plate=bpy.context.object
    plate.scale=(16.9,9.506,1)
    film=material('Vista',(.12,.16,.29))
    plate.data.materials.append(film)
    tree=film.node_tree
    source=tree.nodes.new('ShaderNodeTexImage')
    source.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/cinema/vista.webp'))
    emit=tree.nodes.new('ShaderNodeEmission')
    emit.inputs['Strength'].default_value=.32
    tree.links.new(source.outputs['Color'],emit.inputs['Color'])
    tree.links.new(emit.outputs[0],tree.nodes['Material Output'].inputs[0])
    plate.visible_shadow=plate.visible_diffuse=plate.visible_glossy=False
    for lamp in scene.objects:
        if lamp.type=='LIGHT':
            lamp.data.energy*=1.23 if lamp.location.y>0 else .88
    sand=material('Reflected sun',(1,.432,.137),glow=2.37)
    for i in range(113):
        x=random.choice((-1,1))*random.uniform(.88,2.92)
        z=random.uniform(.693,3.84)
        y=random.uniform(-2.7,3.38)
        r=random.uniform(.001,.0063)
        ball(None,(x,y,z),(r,r,r),sand if i%3 else gleam,6)
    scene.render.image_settings.file_format='WEBP'
    scene.render.resolution_x=720 if quick else 1260
    scene.render.resolution_y=360 if quick else 630
    scene.cycles.samples=10 if quick else 46
    render('portrait')
portrait()
