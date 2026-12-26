"""The move-in still life. Blender 5.x, no external models or textures.

blender --background --factory-startup --python tools/studio.py -- out.png 1600 64 26 23 still
Optional for the application build. The finished prop is included in src.
"""
from pathlib import Path
import math, random, sys
from math import sin, cos, pi, radians, atan2, sqrt
import bpy
from mathutils import Vector, Matrix, Euler

args = sys.argv[sys.argv.index('--')+1:]
out=Path(args[0])
width,samples=map(int,args[1:3])
azimuth,elevation=map(float,args[3:5])
shot=args[5]
rng=random.Random(43830)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.render.resolution_percentage=100
sc.render.resolution_x=width
sc.render.resolution_y=round(width*.89)
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.color_depth='8'
sc.render.film_transparent=True
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Very High Contrast'
sc.view_settings.exposure=-.21
sc.render.fps=60
sc.render.use_persistent_data=True
cy=sc.cycles
cy.seed=485
cy.samples=samples
cy.max_bounces=6
cy.diffuse_bounces=3
cy.glossy_bounces=3
cy.use_adaptive_sampling=False
cy.use_animated_seed=False
cy.sample_clamp_indirect=4
cy.use_denoising=True
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='OPTIX'
    prefs.refresh_devices()
    for dev in prefs.devices: dev.use=dev.type=='OPTIX'
    if any(d.use for d in prefs.devices):
        cy.device='GPU'
        cy.denoiser='OPTIX'
except (RuntimeError,TypeError):
    cy.device='CPU'

def rgb(hexcode):
    def linear(c):
        return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    return tuple(linear(k/255.) for k in bytes.fromhex(hexcode))+(1.,)

def material(name,col,rough=.52,metal=0,grain=0,glow=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgb(col)
    m.use_nodes=True
    nd=m.node_tree.nodes
    link=m.node_tree.links.new
    b=nd.get('Principled BSDF')
    b.inputs['Base Color'].default_value=m.diffuse_color
    b.inputs['Metallic'].default_value=metal
    b.inputs['Roughness'].default_value=rough
    if glow:
        b.inputs['Emission Color'].default_value=rgb(col)
        b.inputs['Emission Strength'].default_value=glow
    if grain:
        coord=nd.new('ShaderNodeTexCoord')
        noise=nd.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=grain
        noise.inputs['Detail'].default_value=2.3
        noise.inputs['Roughness'].default_value=.67
        link(coord.outputs['Object'],noise.inputs['Vector'])
        bump=nd.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.22
        bump.inputs['Distance'].default_value=.014
        link(noise.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs['Normal'],b.inputs['Normal'])
        ramp=nd.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color=tuple(v*.72 for v in m.diffuse_color[:3])+(1,)
        ramp.color_ramp.elements[1].color=tuple(min(1,v*1.14) for v in m.diffuse_color[:3])+(1,)
        link(noise.outputs['Fac'],ramp.inputs['Fac'])
        link(ramp.outputs[0],b.inputs['Base Color'])
    return m

card=material('Kraft','de9856',.81,0,124)
inside=material('Inner kraft','b77239',.81,0,118)
edge=material('Fluting','f4b770',.77,0,126)
tape=material('Ochre tape','ba6128',.34)
ink=material('Carbon ink','101f3d',.58)
indigo=material('Ultramarine','2928c2',.43,0,46)
china=material('Blue enamel','1b39ec',.25,.04)
metal=material('Dark metal','132135',.26,.45)
nickel=material('Nickel','aabbc2',.26,.8)
brass=material('Brass key','ecac21',.261,.79)
gold=material('Saffron','ffb319',.49,0,164)
spice=material('Vermilion','fa5523',.57,0,114)
chili=material('Orange enamel','ed3c0d',.23,.08)
curd=material('Enamel liner','ffdf9a',.43)
linen=material('Linen','f9e9c3',.7,0,222)
leaf=material('Mid green','208654',.42)
fir=material('Forest green','075c40',.48)
mint=material('Leaf tips','83c841',.46)
dark=material('Deep green','044031',.47)
jade=material('Jade','37aa84',.54)
moss=material('Leaf vein','afda50')
light=material('Ivory','fffde8',.57,0,112)
plum=material('Lilac','b59dff',.53)
sky=material('Pale blue','89c8fc',.61,0,76)
wood=material('Cedar','e98840',.54,0,69)
bulb=material('Frosted glass','fff3cd',.27,0,0,2.4)

def place(name,data,xyz=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,data)
    sc.collection.objects.link(o)
    o.parent=parent
    o.location=xyz
    return o

def group(name,p,rot=(0,0,0),parent=None):
    o=place(name,None,p,parent)
    o.rotation_euler=tuple(radians(a) for a in rot)
    return o

def smooth(o,bevel,rounded):
    if bevel>0:
        b=o.modifiers.new('Small radii','BEVEL')
        b.width=bevel
        b.segments=4
        b.harden_normals=True
        b.angle_limit=radians(26)
    for face in o.data.polygons: face.use_smooth=rounded
    if bevel>0 and not rounded:
        a=o.modifiers.new('Weighted faces','WEIGHTED_NORMAL')
        a.keep_sharp=True
    return o

def mesh(name,verts,faces,mat,p,bev=0,rot=(0,0,0),parent=None,ro=False):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.materials.append(mat)
    data.update()
    o=place(name,data,p,parent)
    o.rotation_euler=tuple(radians(a) for a in rot)
    return smooth(o,bev,ro)

def box(name,p,dim,mat,b=.018,rot=(0,0,0),parent=None):
    a,d,h=[v/2 for v in dim]
    verts=[(-a,-d,-h),(a,-d,-h),(a,d,-h),(-a,d,-h),(-a,-d,h),(a,-d,h),(a,d,h),(-a,d,h)]
    faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return mesh(name,verts,faces,mat,p,min(b,.45*min(dim)),rot,parent)

def ball(name,p,dim,mat,parent=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=18,radius=1)
    o=bpy.context.object
    o.name=name
    o.location=p
    o.parent=parent
    o.scale=dim
    o.data.materials.append(mat)
    o.rotation_euler=tuple(radians(a) for a in rot)
    return smooth(o,0,True)

def tube(name,start,end,r,mat,parent=None,r2=None,b=.006,steps=40):
    a,z=Vector(start),Vector(end)
    d=z-a
    if not d.length: raise ValueError(name)
    q=d.to_track_quat('Z','Y')
    r2=r if r2 is None else r2
    pts=[q@Vector((rad*cos(i*2*pi/steps),rad*sin(i*2*pi/steps),lvl)) for lvl,rad in ((0,r),(d.length,r2)) for i in range(steps)]
    faces=[(j,(j+1)%steps,(j+1)%steps+steps,j+steps) for j in range(steps)]
    faces+=[tuple(reversed(range(steps))),tuple(range(steps,steps*2))]
    o=mesh(name,pts,faces,mat,a,min(b,d.length/4),parent=parent)
    for f in o.data.polygons[:steps]:f.use_smooth=True
    return o

def wire(name,pts,r,mat,parent=None,loop=False,bs=False):
    cv=bpy.data.curves.new(name,'CURVE')
    cv.dimensions='3D'
    cv.bevel_depth=r
    cv.bevel_resolution=3
    cv.resolution_u=16
    sp=cv.splines.new('BEZIER' if bs else 'POLY')
    if bs:
        sp.bezier_points.add(len(pts)-1)
        for v,p in zip(sp.bezier_points,pts):
            v.co=p;v.handle_left_type=v.handle_right_type='AUTO'
    else:
        sp.points.add(len(pts)-1)
        for v,p in zip(sp.points,pts):v.co=(*p,1)
    sp.use_cyclic_u=loop
    cv.materials.append(mat)
    return place(name,cv,(0,0,0),parent)
def ring(name,p,r,t,mat,parent=None,rot=(0,0,0)):
    pts=[(r*cos(i*pi/42),r*sin(i*pi/42),0) for i in range(84)]
    o=wire(name,pts,t,mat,parent,True)
    o.location=p;o.rotation_euler=tuple(radians(x) for x in rot)
    return o

def flat(name,points,p,depth,mat,parent=None,rot=(0,0,0),b=.005):
    pts=[(x,y,z) for z in (-depth/2,depth/2) for x,y in points]
    k=len(points)
    shapes=[tuple(reversed(range(k))),tuple(range(k,k*2))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]
    return mesh(name,pts,shapes,mat,p,b,rot,parent)
def revolve(name,path,mat,parent,n=88):
    pts=[(r*cos(2*pi*i/n),r*sin(2*pi*i/n),z) for r,z in path for i in range(n)]
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(path)-1) for i in range(n)]
    return mesh(name,pts,faces,mat,(0,0,0),parent=parent,ro=True)

# Folded board and its printed marks.
home=group('Moving day',(0,0,0))
w,d,h=2.52,1.81,1.48
box('Bottom',(0,0,.03),(w,d,.06),inside,.012,parent=home)
for side in [-1,1]:
    box('End panel',(side*(w-.038)/2,0,h/2),(.038,d-.064,h),card,.01,parent=home)
    box('Front panel',(0,side*(d-.038)/2,h/2),(w,.038,h),card,.009,parent=home)
    length=.55 if side==1 else .46
    hinge=group('Side hinge',(side*(w-.032)/2,0,h-.006),(0,side*(16 if side==1 else 28),0),home)
    box('Short fold',(side*length/2,0,0),(length,d-.07,.035),card,.009,parent=hinge)
    box('Fold edge',(side*length,0,.001),(.008,d-.082,.027),inside,.003,parent=hinge)
    for i in range(63):
        box('Flute',(side*(length+.002),-.85+i*.0273,0),(.01,.012,.019),edge,.001,parent=hinge)
    flap=group('Long hinge',(0,side*(d-.02)/2,h-.004),(-side*(62 if side<0 else -35),0,0),home)
    box('Long fold',(0,side*.244,0),(w-.04,.51,.035),card,.009,parent=flap)
    box('Long fold edge',(0,side*.500,.001),(w-.044,.009,.027),inside,.003,parent=flap)
    for i in range(89):
        box('Long flute',(-1.20+i*.0273,side*.503,0),(.011,.009,.017),edge,.001,parent=flap)
    for x in (-.87,.88):
        box('Strip',(x,side*.342,.019),(.236,.303,.005),tape,.002,parent=flap)
        box('Packing tape',(x,side*(d/2+.001),.34),(.24,.005,.68),tape,.002,parent=home)
    box('Packing tape on end',(side*(w/2+.001),0,.41),(.004,.25,.82),tape,.001,parent=home)

def arrow(x,y,z,s,mat,parent,rot):
    pts=[(-.046,0),(.046,0),(.046,.235),(.142,.235),(0,.386),(-.142,.235),(-.046,.235)]
    flat('This side up',[(s*a,s*b) for a,b in pts],(x,y,z),.004,mat,parent,rot,.001)
printArea=group('Shipping ink',(0,-d/2-.006,.012),(90,0,0),home)
arrow(-.597,.34,0,.87,ink,printArea,(0,0,0))
arrow(-.325,.34,0,.87,ink,printArea,(0,0,0))
box('Base of mark',(-.46,.267,.002),(.52,.037,.006),ink,.002,parent=printArea)
label=group('Icon label',(.362,.52,.008),(0,0,-6),printArea)
box('Label',(0,0,0),(.858,.558,.009),light,.004,parent=label)
def key_print(parent,x,y,a,scale,mat):
    k=group('Key icon',(x,y,.011),(0,0,a),parent)
    ring('Bow',(-.17*scale,0,0),.107*scale,.039*scale,mat,k)
    wire('Blade',[(v*scale,w*scale,0) for v,w in ((-.058,0),(.264,0),(.264,-.119))],.039*scale,mat,k)
    wire('Tooth',[(.144*scale,0,0),(.144*scale,-.085*scale,0)],.034*scale,mat,k)
    for u,v in ((.264,-.119),(.144,-.085),(.264,0)):
        ball('Cap',(u*scale,v*scale,0),(.038*scale,)*3,mat,k)
key_print(label,0,.002,19,1.01,indigo)
sideLabel=group('End ink',(w/2+.005,.498,.362),(90,0,90),home)
arrow(-.141,0,0,.92,ink,sideLabel,(0,0,0))
arrow(.141,0,0,.92,ink,sideLabel,(0,0,0))
box('Base of mark',(0,-.058,0),(.54,.034,.005),ink,.001,parent=sideLabel)
for i in range(21):
    box('Transit mark',(w/2+.007,-.72+.021*i,.28),(.004,.007+rng.random()*.011,.233+.012*(i%3)),ink,.001,parent=home)

# Each binding has covers, page block, spine and foil stamps.
def book(name,p,rot,w,d,h,colour,band):
    obj=group(name,p,rot,home)
    for s in (-1,1):
        box('Buckram',(s*(w/2-.018),0,0),(.037,d,h),colour,.014,parent=obj)
    box('Leaves',(0,.016,0),(w-.074,d-.087,h-.066),linen,.023,parent=obj)
    box('Spine',(0,-d/2+.042,0),(w,.108,h),colour,.052,parent=obj)
    for z in (.5*h-.136,.5*h-.20,-.5*h+.135,-.5*h+.196):
        box('Foil rule',(0,-d/2-.012,z),(w-.078,.005,.018),band,.002,parent=obj)
    for i in range(3):
        box('Foil stamp',(0,-d/2-.013,h/2-.413-i*.067),((w-.076)*(1 if i!=2 else .65),.006,.032),band,.002,parent=obj)
    for i in range(4):
        box('Page seams',(-w/2+.066+i*(w-.132)/3,.022,h/2-.032),(.002,d-.139,.003),light,.001,parent=obj)
    return obj
book('Analysis',(-1.025,-.082,1.784),(-5,-14,2),.407,1.125,1.99,indigo,linen)
book('Poems',(-.656,-.118,1.701),(-6,-12,3),.261,1.07,1.736,gold,ink)
book('Field notes',(-.339,-.112,1.678),(-6,-9,4),.334,1.007,1.527,jade,light)
book('Notebook',(-.076,-.206,1.333),(-2,-6,5),.179,1.032,1.524,chili,light)


# Anglepoise-style task light. Joints and springs follow the bars.
lamp=group('Desk light',(0,0,0),parent=home)
joint1=Vector((.35,.575,1.26))
joint2=Vector((-.38,.55,2.911))
joint3=Vector((.634,.344,3.696))
def post(p,r):
    n=Vector((0,1,0))
    tube('Hinge',p-n*.129,p+n*.119,r,metal,lamp,b=.015)
    tube('Washer',p-n*.155,p-n*.122,r*.75,chili,lamp,b=.008)
    tube('Nut',p-n*.17,p-n*.154,r*.31,nickel,lamp,b=.003,steps=6)
def lampArm(a,b):
    v=b-a
    u=Vector((0,1,0))
    normal=v.cross(u).normalized()
    for s in (-1,1):
        tube('Arms',a+normal*.051*s,b+normal*.051*s,.034,chili,lamp)
    spring=[]
    left=a+v*.108-normal*.11
    right=a+v*.57-normal*.11
    for i in range(281):
        an=2*pi*22*(i/280)
        spring.append(left+(i/280)*(right-left)+(.026*cos(an))*u+.026*sin(an)*normal)
    wire('Coil spring',spring,.008,metal,lamp)
    for p in (left,right):tube('Spring hook',p,p+normal*.11,.014,metal,lamp)
lampArm(joint1,joint2)
lampArm(joint2,joint3)
for p,r in ((joint1,.095),(joint2,.125),(joint3,.091)):post(p,r)
wire('Flex',[(.34,.619,1.287),(-.082,.616,2.172),(-.47,.649,3.016),(-.152,.576,3.174),(.577,.44,3.687)],.021,metal,lamp,bs=True)
axis=Vector((.63,-.57,-1)).normalized()
shade=group('Shade',joint3,parent=lamp)
shade.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
tube('Socket',(0,0,.026),(0,0,.216),.143,chili,shade,b=.029,steps=64)
ring('Collar',(0,0,.096),.14,.017,metal,shade)
profile=[(.003,.797),(.416,.797),(.486,.789),(.514,.782),(.522,.772),(.519,.743),(.474,.567),(.417,.41),(.388,.349),(.347,.291),(.297,.241),(.231,.197),(.166,.174),(.125,.167),(.001,.167)]
revolve('Orange enamel',profile[2:]+[(.001,.187)],chili,shade)
revolve('Reflector',[(.001,.207),(.157,.207),(.229,.235),(.314,.29),(.383,.395),(.481,.698),(.497,.775),(.487,.791)],curd,shade)
ring('Rim',(0,0,.779),.50,.024,chili,shade)
tube('Head',(0,0,.196),(0,0,.546),.112,curd,shade)
ball('Light bulb',(0,0,.622),(.24,.24,.253),bulb,shade)
def lightPoint(name,p,energy,colour,r,parent=None):
    data=bpy.data.lights.new(name,'POINT')
    data.energy=energy
    data.color=rgb(colour)[:3]
    data.shadow_soft_size=r
    return place(name,data,p,parent)
glow=lightPoint('Reading light',(0,0,1.018),7.3,'ffd573',.53,shade)

# Glazed pot, curved shoots and individual heart-shaped leaves.
pot=group('Pothos',(.726,-.33,1.404),(3,4,-9),home)
soil=material('Soil','462415',.88,0,45)
tube('Glazed ceramic',(0,0,-.262),(0,0,.314),.336,sky,pot,.452,.028,68)
tube('Lip',(0,0,.264),(0,0,.383),.477,china,pot,b=.021,steps=68)
tube('Topsoil',(0,0,.38),(0,0,.393),.431,soil,pot,b=.004)
def blade(p,aim,span,length,colour,twist=0,arch=.28):
    a=Vector(p)
    v=Vector(aim).normalized()
    u=v.cross(Vector((0,0,1))).normalized()
    u=Matrix.Rotation(radians(twist),3,v)@u
    n=u.cross(v).normalized()
    def leafpoint(t,f):
        width=span*(sin(t*pi)**.65)*(1.08-.72*t)
        bend=arch*length*sin(t*pi)
        tip=-.072*length*t**4
        heart=.144*length*abs(f)*sin(pi*t)**.4*(1-t)**4
        return a+v*(t*length-heart)+u*(width*f)+n*(bend+tip+abs(f)*.21*width+.041*width*sin(3*pi*t)*f)
    pts=[leafpoint(i/16.,j/4.-1) for i in range(17) for j in range(9)]
    faces=[(r,r+1,r+10,r+9) for r in range(16*9) if r%9!=8]
    o=mesh('Waxed leaves',pts,faces,colour,(0,0,0),parent=pot,ro=True)
    sm=o.modifiers.new('Thickness','SOLIDIFY')
    sm.thickness=.008
    midrib=[leafpoint(i/16.,0)+n*.003 for i in range(15)]
    wire('Midrib',midrib,.005,moss if colour in (mint,jade,leaf) else leaf,pot)
for i in range(17):
    th=i*2*pi/2.618
    v=Vector((cos(th),sin(th),0))
    p=v*(.124+.044*(i%4))+Vector((0,0,.39+.099*(i%5)+rng.uniform(.037,.158)))
    aim=v+Vector((0,0,(-.53+i%5*.308)))
    wire('Growing stem',[(.015,.034,.289),p*.64+Vector((0,0,.094)),p],.015,leaf,pot,bs=True)
    blade(p,aim,.234+rng.uniform(-.041,.039),.466+rng.uniform(0,.162),[fir,mint,leaf,dark,jade,leaf,leaf][i%7],rng.uniform(-26,26),.183)
vine=[(.14,0,.34),(.13,-.29,.625),(.078,-.54,.472),(.082,-.646,.256),(.103,-.8,.127),(.13,-.915,-.12),(.097,-.894,-.266)]
wire('Trailing vine',vine,.017,fir,pot,bs=True)
for i,p in enumerate(vine[2:]):
    v=Vector(((-1)**i*(.78-i*.12),-.61,-1.02))
    blade(p,v,.162-i*.013,.298-.014*i,[jade,leaf,fir,mint,leaf][i],(-1)**i*28,.17)


# Front-door key and tag.
# A vertical ring threads two through-holes. The ends of the key and
# tag rest on the floor with their heads tilted up on the ring.
assembly=group('Key and fob',(.314,-1.604,0),(0,0,15),home)
keys=group('Front door',(0,0,.196),(0,7,0),assembly)
bowPath=[(.112,-.069),(.227,-.069),(.246,-.05),(.25,-.034),(.25,.035),(.246,.05),(.227,.069),(.112,.069),(.095,.05),(.095,-.05),(.112,-.069)]
revolve('Bow',bowPath,brass,keys,164)
flat('Key blade',[(.184,-.109),(.26,-.148),(.343,-.148),(.369,-.096),(.44,-.093),(.492,-.027),(.567,-.107),(.644,-.11),(.709,-.043),(.758,-.11),(.852,-.11),(.911,-.027),(.973,-.098),(1.095,.019),(1.013,.11),(.37,.11),(.334,.155),(.266,.155),(.184,.117)],(0,0,0),.123,brass,keys,b=.013)
tube('Ridge',(.297,.062,.047),(1.01,.062,.047),.027,brass,keys,b=.013)
wire('Ward',[(.32,.006,.064),(.908,.006,.064),(.976,.066,.064)],.011,wood,keys)

tag=group('Tag',(-.918,0,.144),(0,-7,0),assembly)
tagshape=[(-.65,0),(-.301,-.278),(.297,-.278),(.647,0),(.297,.278),(-.301,.278)]
pendant=flat('Fob',tagshape,(0,0,0),.121,china,tag,b=.033)
wire('Beaded edge',[(x*.91,y*.86,.058) for x,y in tagshape],.012,sky,tag,True)

punch=tube('Punch',(.435,0,-.12),(.435,0,.12),.078,metal,tag,b=0,steps=84)
punch.hide_render=True
punch.display_type='WIRE'
mod=pendant.modifiers.new('Punch through fob','BOOLEAN')
mod.operation='DIFFERENCE'
mod.object=punch
mod.solver='EXACT'
ring('Grommet',(.435,0,.059),.083,.0125,nickel,tag)
ring('Grommet edge',(.435,0,-.059),.083,.0125,nickel,tag)
wire('White gable',[(-.201,.018,.062),(0,.164,.062),(.201,.018,.062)],.029,light,tag)
for x in (-.201,.201): ball('Painted cap',(x,.018,.062),(.029,.029,.029),light,tag)
flat('House',[(-.156,-.15),(-.038,-.15),(-.038,-.045),(.038,-.045),(.038,-.15),(.156,-.15),(.156,-.016),(0,.10),(-.156,-.016)],(0,0,.063),.009,light,tag,b=.003)
ring('Ring',(-.247,0,.253),.235,.017,nickel,assembly,(90,0,0))

floor=box('Shadow plane',(0,0,-.013),(36,36,.024),material('Floor','fff5e3',.84),.002)
floor.is_shadow_catcher=True
sc.world.use_nodes=True
bg=sc.world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=rgb('f2f7ff')
bg.inputs['Strength'].default_value=.393

def point(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def soft(name,p,energy,colour,size,aim=(0,0,1.51)):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=energy
    data.color=rgb(colour)[:3]
    data.shape='DISK'
    data.size=size
    o=place(name,data,p)
    point(o,aim)
    return o
soft('Window',(-3.2,-4.7,7.2),747,'fff3dc',4.1)
soft('Bounce',(3.7,-2.5,5.7),268,'e4f2ff',3.3)
soft('Sun',(.85,3.8,5.78),620,'ffdeac',3.6)
camdata=bpy.data.cameras.new('Studio')
cam=place('Studio camera',camdata)
sc.camera=cam
camdata.type='ORTHO'
camdata.ortho_scale=5.71
def look(az,el):
    a,e=radians(az),radians(el)
    target=Vector((.008,-.203,1.677))
    cam.location=target+Vector((cos(e)*sin(a),-cos(e)*cos(a),sin(e)))*12.4
    point(cam,target)
look(azimuth,elevation)
if shot=='still':
    sc.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)

elif shot=='move':
    # Ease to a stop on the exact pose from the application. Film in real
    # geometry with the camera orbit and articulated shade evaluated at 60 Hz.
    count=int(args[6]) if len(args)>6 else 432
    indexes=[int(s) for s in args[7:]] or range(count)
    if count<2: raise ValueError('Specify at least two frames')
    def glide(u):
        return u*u*u*(10+u*(-15+6*u))
    for k in indexes:
        t=k/(count-1)
        if not 0<=t<=1:raise ValueError('Frame outside sequence')
        s=glide(t)
        a=azimuth+15.2*(1-t)**2.4-4.9*sin(pi*t)**2
        e=elevation+2.7*(1-s)-1.9*sin(pi*t)**2
        camdata.ortho_scale=5.71+.37*(1-s)-.072*sin(pi*t)**2
        look(a,e)
        lean=glide(min(1,t*1.63))
        shade.rotation_euler=Vector((.63+.352*(1-lean),-.57+.268*(1-lean),-1)).to_track_quat('Z','Y').to_euler()
        amp=glide(min(1,max(0,(t-.115)*13)))
        glow.data.energy=7.3*amp
        bulb.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.21+2.19*amp
        name=out.with_name(out.stem+'-'+str(k).zfill(4)+'.png')
        if name.exists(): continue
        sc.render.filepath=str(name)
        bpy.ops.render.render(write_still=True)
else:
    raise ValueError('Use still or move')
