import sys,random; sys.path.insert(0,__import__("os").path.dirname(__file__))
from common import *
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
def meta(name,balls,m,voxel,smooth=4,target=None):
    mb=bpy.data.metaballs.new(name); mb.resolution=.03 if voxel>.012 else .014; mb.threshold=.35; o=bpy.data.objects.new(name,mb); bpy.context.collection.objects.link(o)
    for c,r in balls:
        e=mb.elements.new(type="ELLIPSOID"); e.co=c; e.radius=1; e.size_x,e.size_y,e.size_z=r if hasattr(r,"__len__") else (r,)*3; e.radius=1
    bpy.context.view_layer.update(); active(o); bpy.ops.object.convert(target="MESH"); o=bpy.context.object; o.name=name
    md=o.modifiers.new("s","SMOOTH"); md.iterations=smooth
    freeze(o); o.data.materials.clear(); o.data.materials.append(m)
    if target:
        t=sum(len(p.vertices)-2 for p in o.data.polygons)
        if t>target: d=o.modifiers.new("d","DECIMATE"); d.ratio=target/t; freeze(o)
    [setattr(p,"use_smooth",True) for p in o.data.polygons]; return o
def ico(name,c,r,m,sub=3):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
    for v in bm.verts: v.co=Vector((v.co.x*r[0]+c[0],v.co.y*r[1]+c[1],v.co.z*r[2]+c[2]))
    return obj(name,bm,m)
wool,skin,dark,white=mat("wool","f3ead8"),mat("face","5b4a42"),mat("eye","17100d"),mat("glint","ffffff")
def fleece(name,C,R,N,size,deep,sub,seed):
    random.seed(seed); C=Vector(C); R=Vector(R); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); curls=[]
    for i in range(N):
        z=1-2*(i+.5)/N; a=i*2.39996; d=Vector((math.sqrt(1-z*z)*math.cos(a),z,math.sqrt(1-z*z)*math.sin(a)))+Vector([random.uniform(-.07,.07) for _ in range(3)]); d.normalize(); curls.append((d,random.uniform(.8,1.3)))
    for v in bm.verts:
        n=v.co.normalized(); q=sorted(((n-d).length/s for d,s in curls))[:2]; h=max(0,1-(q[0]/size)**2); crease=min(1,(q[1]-q[0])/.09)
        belly=.86 if n.z<-.5 else 1; lump=deep*math.sqrt(h)*(.4+.6*crease)
        v.co=C+Vector((n.x*R.x,n.y*R.y,n.z*R.z*belly))+Vector((n.x,n.y*.8,n.z))*lump
    return obj(name,bm,wool)
w=fleece("wool",(0,.07,.53),(.215,.345,.205),190,.19,.042,5,4)
neck=fleece("ruff",(0,-.27,.66),(.135,.15,.165),70,.30,.034,4,9)
for v in neck.data.vertices: v.co.y-=max(0,v.co.z-.60)*.38
top=meta("poll",[((0,-.455,.945),(.075,.07,.05)),((.035,-.47,.93),.045),((-.035,-.47,.93),.045),((0,-.50,.925),.045),((.02,-.44,.965),.04),((-.025,-.445,.96),.04)],wool,.01,2,900)
tail=meta("tail",[((0,.415,.66),(.05,.05,.06)),((0,.445,.59),(.045,.04,.07)),((0,.45,.52),(.035,.035,.06))],wool,.01,2,500)
head=meta("head",[((0,-.43,.87),(.088,.10,.095)),((0,-.50,.85),(.072,.09,.075)),((0,-.55,.822),(.062,.075,.062)),((0,-.595,.80),(.052,.045,.047)),((.034,-.475,.885),.045),((-.034,-.475,.885),.045)],skin,.01,6,3200)
parts={"head":[head,top],"neck":[neck],"tail":[tail],"body":[w]}
for s in (1,-1):
    e=ico("ear",(0,0,0),(.026,.012,.072),skin); 
    for v in e.data.vertices:
        c=v.co; c.y+=.010*(1-(c.x/.026)**2)-.004; v.co=Matrix.Rotation(math.radians(s*108),3,"Y")@c+Vector((s*.125,-.435,.885))
    parts[f"ear_{'l' if s>0 else 'r'}"]=[e]
    parts["head"]+= [ico("eye",(s*.0635,-.497,.878),(.0125,.017,.0175),dark,2),ico("glint",(s*.0735,-.503,.885),(.0036,.0042,.0045),white,1),ico("nostril",(s*.017,-.612,.812),(.007,.006,.005),dark,1)]
    for y,nm in ((-.17,"f"),(.27,"b")):
        x=s*.105; b=-.02 if nm=="b" else 0
        rings=[((x,y,.46),.06),((x,y+.005-b,.36),.05),((x,y+.0-b*2,.27),.034),((x,y+.004-b,.23),.034),((x,y+.002,.13),.026),((x,y,.065),.027),((x,y-.006,.05),.031),((x,y-.01,.0),.035)]
        parts[f"leg_{nm}_{'l' if s>0 else 'r'}"]=[obj("leg",tube([(c,(r,0,0),(0,r,0)) for c,r in rings],14),skin)]
ad=bpy.data.armatures.new("rig"); arm=bpy.data.objects.new("rig",ad); bpy.context.collection.objects.link(arm); active(arm); bpy.ops.object.mode_set(mode="EDIT")
def bone(n,a,b,p=None):
    e=ad.edit_bones.new(n); e.head=a; e.tail=b; e.roll=0
    if p: e.parent=ad.edit_bones[p]
bone("body",(0,.06,.6),(0,-.2,.65)); bone("neck",(0,-.22,.66),(0,-.40,.82),"body"); bone("head",(0,-.40,.84),(0,-.62,.79),"neck"); bone("tail",(0,.40,.68),(0,.45,.52),"body")
for s,n in ((1,"l"),(-1,"r")):
    bone("ear_"+n,(s*.065,-.435,.90),(s*.19,-.435,.865),"head")
    for y,k in ((-.17,"f"),(.27,"b")): bone(f"leg_{k}_{n}",(s*.105,y,.5),(s*.105,y,.0),"body")
bpy.ops.object.mode_set(mode="OBJECT")
objs=[]
for b,os in parts.items():
    for o in os:
        for v in o.data.vertices:
            pass
        if b=="neck":
            group(o,"head",lambda c:max(0,min(1,(-c.y-.36)/.08))*.8+1e-4); group(o,"body",lambda c:max(0,min(1,(c.y+.30)/.08))+1e-4); group(o,"neck",lambda c:max(0,1-max(0,min(1,(-c.y-.36)/.08))*.8-max(0,min(1,(c.y+.30)/.08)))+1e-4)
        elif b=="body": group(o,"neck",lambda c:max(0,min(.5,(-c.y-.20)/.2))+1e-4); group(o,"body",lambda c:1-max(0,min(.5,(-c.y-.20)/.2)))
        else: group(o,b,lambda c:1)
        objs.append(o)
active(objs[0]); [o.select_set(True) for o in objs]; bpy.ops.object.join(); S=bpy.context.object; S.name="sheep"
from bake import ao
ao(S,(.60,.50,.56),{"wool"})
S.modifiers.new("a","ARMATURE").object=arm; S.parent=arm
print("sheep tris",sum(len(p.vertices)-2 for p in S.data.polygons))
# --- animation
sc=bpy.context.scene; sc.render.fps=24; L=240; pb=arm.pose.bones
for b in pb: b.rotation_mode="QUATERNION"
def rot(n,f,x=0,y=0,z=0):
    b=pb[n]; rest=b.bone.matrix_local.to_3x3(); q=Matrix.Rotation(math.radians(z),3,"Z")@Matrix.Rotation(math.radians(y),3,"Y")@Matrix.Rotation(math.radians(x),3,"X")
    b.rotation_quaternion=(rest.inverted()@q@rest).to_quaternion(); b.keyframe_insert("rotation_quaternion",frame=f)
def action(name,keys):
    arm.animation_data_clear() if not arm.animation_data else setattr(arm.animation_data,"action",None)
    for b in pb: b.rotation_quaternion=(1,0,0,0)
    for n,ks in keys.items():
        for f,*r in ks: rot(n,f,*r)
    a=arm.animation_data.action; a.name=name; t=arm.animation_data.nla_tracks.new(); t.name=name; t.strips.new(name,1,a); arm.animation_data.action=None
chew=lambda base,z=0:[(f,base+2.4*math.sin(f*.55)*(1 if 20<f<220 else 0),0,z+1.5*math.sin(f/L*math.tau)) for f in range(1,L+2,6)]
action("graze",{"neck":[(1,62),(110,65),(150,59,0,9),(200,62,0,4),(L+1,62)],"head":[(f,8+3*math.sin(f/L*math.tau*13),0,3*math.sin(f/L*math.tau)) for f in range(1,L+2,5)],"tail":[(f,0,0,14*math.sin(f/L*math.tau*(6 if 90<f<150 else 1))) for f in range(1,L+2,6)],"ear_l":[(1,0),(60,0),(66,0,-22),(74,0),(L+1,0)],"ear_r":[(1,0),(160,0),(165,0,24),(172,0),(L+1,0)]})
action("look",{"neck":[(1,0),(60,-4,0,16),(120,-3,0,18),(170,3,0,-12),(L+1,0)],"head":[(1,0),(64,-3,3,14),(120,0,4,12),(176,3,-3,-14),(L+1,0)],"tail":[(1,0),(40,0,0,16),(52,0,0,-16),(64,0,0,12),(80,0),(L+1,0)],"ear_l":[(1,0),(90,0),(95,0,-26),(103,0,-4),(109,0,-24),(118,0),(L+1,0)],"ear_r":[(1,0),(96,0),(101,0,24),(110,0),(L+1,0)],"body":[(1,0),(60,0,.8),(170,0,-.8),(L+1,0)]})
bpy.ops.wm.save_as_mainfile(filepath=ROOT+"work/sheep.blend")
V=[((1.6,-2.2,1.0),(0,-.08,.55),60),((.75,-1.35,.95),(0,-.45,.84),60)]
arm.animation_data.nla_tracks["graze"].mute=True; sc.frame_set(1); shoot(ROOT+"work/s",V,(700,600))
arm.animation_data.nla_tracks["graze"].mute=False; arm.animation_data.nla_tracks["look"].mute=True; sc.frame_set(30); shoot(ROOT+"work/g",V[:1],(700,600))
for t in arm.animation_data.nla_tracks: t.mute=False
sc.frame_set(1); from bake import export
export([S,arm],"sheep.glb")
import shutil; shutil.copy(ROOT+"work/g0.png",ROOT+"work/s2.png")
