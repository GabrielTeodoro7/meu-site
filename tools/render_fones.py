"""Blender 4.3, Cycles CPU. Renderiza o objeto da transição serra/cabine.
blender -b -t 8 -P tools/render_fones.py -- /tmp/th-frames 640 56 0 47
"""
import bpy, sys
from pathlib import Path
from math import cos, sin, pi, copysign, radians
from mathutils import Vector

out, size, samples, start, end = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(samples)
scene.cycles.max_bounces=3
scene.cycles.use_denoising=False
scene.render.use_persistent_data=True
scene.render.resolution_x=scene.render.resolution_y=int(size)
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Serra')
scene.world.color=(.035,.06,.105)
def mat(name, rgb, metal, rough, grain=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    n=m.node_tree.nodes
    p=n['Principled BSDF']
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if grain:
        bump=n.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.26
        bump.inputs['Distance'].default_value=.012
        tex=n.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value=grain
        tex.inputs['Detail'].default_value=2
        m.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height'])
        m.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
    return m

shell=mat('Laranja TH',(.93,.115,.005),.49,.27,180)
edge=mat('Aro de cobre',(1,.235,.024),.77,.21)
cushion=mat('Couro carvão',(.013,.017,.024),0,.46,110)
black=mat('Borracha preta',(.004,.006,.009),.06,.43)
alloy=mat('Alumínio',(.05,.062,.077),.92,.26)
ink=mat('Tinta',(.012,.013,.015),.13,.26)
ivory=mat('Marfim',(.91,.86,.76),.35,.37)
bpy.ops.object.empty_add()
rig=bpy.context.object
rig.name='TH • Arco da câmera'
def setup(obj,name,m,parent,bev=0):
    obj.name=name
    obj.parent=parent
    obj.data.materials.append(m)
    if obj.type=='MESH':
        for f in obj.data.polygons: f.use_smooth=True
        if bev:
            b=obj.modifiers.new('Chanfro','BEVEL')
            b.width=bev
            b.segments=4
            b.harden_normals=True
            obj.modifiers.new('Normais','WEIGHTED_NORMAL')
    return obj

def surface(name,rows,m,parent,loop=False):
    w=len(rows[0])
    faces=[]
    for i in range(len(rows) if loop else len(rows)-1):
        a=i*w
        b=((i+1)%len(rows))*w
        for j in range(w):
            k=(j+1)%w
            faces.append((a+j,b+j,b+k,a+k))
    if not loop:
        faces.extend([tuple(range(w)),tuple(reversed(range(b,b+w)))])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([v for row in rows for v in row],[],faces)
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    return setup(ob,name,m,parent)

def soften(x,k=.43):return copysign(abs(x)**k,x)
def arch(rad,thick,width,angle,m,name,offset=0):
    rows=[]
    for i in range(97):
        t=radians(angle)*(i/48-1)
        row=[]
        for j in range(32):
            u=j*pi/16
            r=rad+thick*soften(cos(u))
            row.append((r*sin(t),offset+width*soften(sin(u)),r*cos(t)+.17))
        rows.append(row)
    surface(name,rows,m,rig)

arch(1.44,.069,.28,99,shell,'Arco')
arch(1.31,.101,.287,68,cushion,'Apoio')
arch(1.371,.02,.263,98,alloy,'Trilho')
for sign in [-1,1]:
    arch(1.30,.009,.012,67,black,'Costura',sign*.286)
    bpy.ops.object.empty_add(location=(sign*1.31,0,-.72))
    ear=bpy.context.object
    ear.name='L' if sign<0 else 'R'
    ear.parent=rig
    ear.rotation_euler.y=sign*.19
    def disc(label,x,r,d,m,b=.015,y=0,z=0):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=d,
            location=(sign*x,y,z),rotation=(0,sign*pi/2,0))
        return setup(bpy.context.object,label,m,ear,b)

    def block(label,x,y,z,w,d,h,m,b):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sign*x,y,z))
        ob=bpy.context.object
        ob.dimensions=(w,d,h)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        return setup(ob,label,m,ear,b)
    block('Dobradiça',0,0,.765,.22,.52,.34,alloy,.045)
    block('Encaixe',0,0,.90,.24,.56,.115,shell,.03)
    block('Filete',0,0,.844,.232,.56,.021,black,.009)
    disc('Concha',0,.82,.35,shell,.094)
    disc('Isolante',-.205,.805,.1,black,.03)
    disc('Flange',-.25,.79,.066,alloy,.019)
    disc('Anel',.177,.725,.05,alloy,.022)
    disc('Bisel',.212,.696,.054,edge,.016)
    disc('Face',.238,.677,.08,shell,.032)
    disc('Tela',-.319,.54,.055,black)
    for j in range(3):
        disc('Entrada',.275,.019,.015,ink,.004,(j-1)*.068,-.55)
    block('Volume',-.075,-.814,-.04,.093,.04,.236,alloy,.019)
    for j in range(5):
        block('Ranhura',-.076,-.835,.03-j*.037,.078,.009,.012,black,.004)
    rows=[]
    for j in range(240):
        t=j*pi/120
        row=[]
        for k in range(36):
            u=k*pi/18
            groove=.007*cos(69*t+2*sin(u))+.004*cos(97*t+u)
            r=.597+(.195+groove)*soften(cos(u),.71)
            row.append((sign*(-.469+(.214+groove)*soften(sin(u),.72)),r*cos(t),r*sin(t)))
        rows.append(row)
    surface('Almofada',rows,cushion,ear,True)
    for x,r in [(-.45,.794),(.28,.596)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.007,
            major_segments=128,minor_segments=8,location=(sign*x,0,0),rotation=(0,pi/2,0))
        setup(bpy.context.object,'Contorno',edge if x>0 else black,ear)
    # Monograma inclinado em duas peças, nas duas conchas.
    for pts in [[(-.42,.23),(.02,.23),(-.01,.13),(-.16,.13),(-.26,-.19),(-.38,-.19),(-.28,.13),(-.45,.13)],
                [(.056,.23),(.18,.23),(.13,.074),(.27,.074),(.32,.23),(.44,.23),(.31,-.19),(.19,-.19),(.24,-.035),(.10,-.035),(.05,-.19),(-.075,-.19)]]:
        mesh=bpy.data.meshes.new('Letra')
        mesh.from_pydata([(sign*.28,sign*y,z) for y,z in pts],[],[tuple(reversed(range(len(pts))))])
        ob=bpy.data.objects.new('TH',mesh)
        scene.collection.objects.link(ob)
        setup(ob,'TH',ink,ear)
        ob.modifiers.new('Estampa','SOLIDIFY').thickness=.002

def aim(ob,target=(0,0,0)):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-10.7,1.48))
cam=bpy.context.object
cam.name='TH 81 mm'
cam.data.lens=81
scene.camera=cam
aim(cam,(0,0,-.08))
for name,pos,size,power,color in [
    ('Janela',(-3,-4,6),4,660,(.81,.93,1)),
    ('Recorte',(3,2,3),2.9,1020,(.19,.73,1)),
    ('Sol',(-4,1,1),2.1,750,(1,.205,.038)),
    ('Frontal',(2,-5,-1),4.3,210,(1,.83,.7)),
    ('Reflexo',(0,2,-4),3.8,370,(.23,.43,.71))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.name=name
    ob.data.energy=power
    ob.data.color=color
    ob.data.shape='DISK'
    ob.data.size=size
    aim(ob)

Path(out).mkdir(parents=True,exist_ok=True)
for f in range(int(start),int(end)+1):
    t=f/47
    rig.rotation_euler=(radians(-13+30*sin(t*pi)),radians(16-27*t),radians(-72+146*t))
    scene.render.filepath=str(Path(out)/('%02d.png'%f))
    bpy.ops.render.render(write_still=True)
