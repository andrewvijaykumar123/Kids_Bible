import sys; sys.path.insert(0,__import__("os").path.dirname(__file__))
from common import *; from bake import ao,export
from mathutils.kdtree import KDTree
KIND=sys.argv[sys.argv.index("--")+1]
BASE=dict(sex="male",eyes=(.30,.34),smile=.0085,brow=.0085,nose=1,jaw=1,head=1.13,hem=.066,sleeve=.785,belt="rope",cape=None,scarf=None,beard=None,hair=None,staff=None,arms=("relax","relax"),armour=False,crown=False,helmet=False,stripes=False,wide=1)
CFG={
 "man":dict(cape="cloak",scarf="cloth",beard=1,hair="Hair_SimpleParted",arms=("gesture","relax")),
 "shepherd":dict(cape="cloak",stripes=True,scarf="cloth",beard=1,hair="Hair_SimpleParted",staff="crook",arms=("staff","relax")),
 "prophet":dict(cape="cloak",scarf="cloth",beard=1.9,staff="plain",arms=("staff","relax"),smile=.005),
 "king":dict(cape="long",stripes=True,beard=1.25,hair="Hair_SimpleParted",crown=True,belt="sash",arms=("gesture","relax"),smile=.006),
 "warrior":dict(hem=.46,sleeve=.52,cape="cloak",beard=1,helmet=True,armour=True,staff="spear",arms=("staff","relax"),smile=.003,brow=.004),
 "woman":dict(sex="female",scarf="veil",hair="Hair_Long",hem=.075,arms=("fold","relax"),smile=.007,brow=.003,eyes=(.24,.28),wide=.97),
 "child":dict(sex="female",eyes=(.50,.56),smile=.009,brow=.005,nose=.72,jaw=.86,head=1.52,hem=.27,sleeve=.68,hair="Hair_SimpleParted",arms=("gesture","relax"),wide=1.04),
 "angel":dict(sex="female",hair="Hair_Long",belt="sash",arms=("open","open"),smile=.007,brow=.004,eyes=(.24,.28),wide=.96),
 "jesus":dict(cape="cloak",beard=1.1,hair="Hair_Long",arms=("open","open"),belt="sash"),
}
C={**BASE,**CFG[KIND]}; FEM=C["sex"]=="female"
bpy.ops.wm.read_factory_settings(use_empty=True); D=bpy.data.objects; sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=P+f"Base Characters/Godot - UE/Superhero_{'Female' if FEM else 'Male'}_FullBody.gltf")
if "Icosphere" in D: D.remove(D["Icosphere"])
arm=[o for o in D if o.type=="ARMATURE"][0]; ms=[o for o in D if o.type=="MESH"]
body=max(ms,key=lambda o:len(o.data.vertices)); eyes=[o for o in ms if "Eye" in o.name and "brow" not in o.name.lower()][0]; brows=[o for o in ms if "brow" in o.name.lower()]
brows=brows[0] if brows else None
def bring(name,label):
    b=set(D); bpy.ops.import_scene.gltf(filepath=P+f"Hairstyles/Origin at 0/glTF (Godot)/{name}.gltf"); new=set(D)-b; o=[x for x in new if x.type=="MESH"][0]; o.name=label; return o
extra=[]
beard=bring("Hair_Beard","Beard") if C["beard"] else None
hair=bring(C["hair"],"Hair") if C["hair"] else None
line=bring("Hair_BuzzedFemale" if FEM else "Hair_Buzzed","Hairline") if (C["scarf"]=="cloth" or C["helmet"]) else None
if FEM and brows is None: brows=bring("Eyebrows_Female","Eyebrows")
ev=[eyes.matrix_world@v.co for v in eyes.data.vertices]
cen={s:sum((v for v in ev if v.x*s>0),Vector())/sum(1 for v in ev if v.x*s>0) for s in (1,-1)}; EZ=cen[1].z; dZ=EZ-1.699; FY=min(v.y for v in ev)+.093
# hair pieces are drawn for the man's head; the woman's sits a little lower
for o in (beard,hair,line):
    if o:
        her=o is hair and C["hair"] in ("Hair_Long","Hair_Buns") or (o is line and FEM); o.data.transform(o.matrix_world); o.parent=None; o.matrix_world=Matrix.Translation((0,(0 if her==FEM else .007 if FEM else -.007),EZ-(1.6565 if her else 1.699)))
def warp(p):
    q=p.copy(); s=1 if p.x>=0 else -1; c=cen[s]; d=p-c; r=math.hypot(d.x,d.z*1.1)
    if p.y<.0+FY and r<.034: f=(1-(r/.034)**2)**2; q.x+=d.x*C["eyes"][0]*f; q.z+=d.z*C["eyes"][1]*f
    m=Vector((s*.027,0,1.628+dZ)); r=math.hypot(p.x-m.x,p.z-m.z)
    if p.y<-.035+FY and r<.024: q.z+=C["smile"]*(1-(r/.024)**2)**2; q.x+=s*.002*(1-(r/.024)**2)**2
    if C["nose"]!=1:
        r=math.hypot(p.x*1.3,(p.z-(1.665+dZ))*.8)
        if p.y<-.07+FY and r<.03: f=(1-(r/.03)**2)**2; q.y+=.012*f*(1-C["nose"])/.3; q.x-=p.x*.25*f
    if C["jaw"]!=1 and 1.55+dZ<p.z<EZ and p.y<.05:
        t=max(0,min(1,(EZ-p.z)/.09)); q.z+=(EZ-p.z)*(1-C["jaw"])*t; k=max(0,1-abs(p.z-(1.655+dZ))/.035); q.x+=s*.006*k*min(1,abs(p.x)/.04)
    return q
def flat(p):
    if KIND!="child" or p.y>-.02 or abs(p.x)>.2: return p
    f=max(0,1-abs(p.z-1.24)/.24); f=min(1,f*2); lim=-.082; q=p.copy()
    if q.y<lim: q.y+=(lim-q.y)*.85*f
    return q
for o in (body,eyes,brows,beard):
    if not o: continue
    mw=o.matrix_world.copy(); inv=mw.inverted()
    for v in o.data.vertices:
        w=mw@v.co; n=warp(w if o is not body else flat(w))
        if o is brows: t=min(1,abs(w.x)/.06); n.z+=C["brow"]*(1-1.12*t); mid=EZ+.010; n.z=mid+(n.z-mid)*.85; n.y-=.001
        if o is beard and C["beard"]>1:
            t=max(0,(1.615+dZ-w.z)/.07); n.z-=(1.615+dZ-w.z)*(C["beard"]-1)*(t>0)*max(0,1-abs(w.x)/.09); n.y-=.012*t*(C["beard"]-1)
        v.co=inv@n
active(arm); bpy.ops.object.mode_set(mode="POSE"); pb=arm.pose.bones
for b in pb: b.rotation_mode="QUATERNION"
def aim(name,t):
    b=pb[name]; bpy.context.view_layer.update(); q=(b.tail-b.head).normalized().rotation_difference(Vector(t).normalized()); h=b.head.copy()
    b.matrix=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@b.matrix; bpy.context.view_layer.update()
def twist(name,axis,deg):
    b=pb[name]; h=b.head.copy(); b.matrix=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,Vector(axis))@Matrix.Translation(-h)@b.matrix; bpy.context.view_layer.update()
def key(f):
    for b in pb: b.keyframe_insert("rotation_quaternion",frame=f); b.keyframe_insert("location",frame=f); b.keyframe_insert("scale",frame=f)
SH=pb["upperarm_l"].head.copy(); H=SH.z/1.456; SW=SH.x/.212; HANDX=pb["hand_l"].head.x; NK=pb["neck_01"].head.copy()
key(1); key(6)
NS=1.3 if KIND=="child" else 1; pb["neck_01"].scale=(NS,)*3; pb["Head"].scale=(C["head"]/NS,)*3
POSES={"relax":((.30,.06,-.95),(.13,-.36,-.92),(.06,-.30,-.95),(14,22,16)),"staff":((.36,-.22,-.90),(.10,-.93,.30),(-.10,-.98,.12),(58,72,50)),
 "gesture":((.34,-.12,-.93),(.22,-.90,-.12),(.20,-.95,.10),(10,16,12)),"open":((.52,-.22,-.82),(.62,-.72,.18),(.58,-.76,.22),(8,12,10)),"fold":((.26,-.10,-.96),(-.45,-.80,.10),(-.70,-.62,.05),(18,24,18))}
for i,s in enumerate("rl"):
    k=-1 if s=="r" else 1; up,lo,ha,curl=POSES[C["arms"][i]]
    aim("clavicle_"+s,(k*.95,.25,-.12)); aim("upperarm_"+s,(k*up[0],up[1],up[2])); aim("lowerarm_"+s,(k*lo[0],lo[1],lo[2])); aim("hand_"+s,(k*ha[0],ha[1],ha[2]))
    if C["arms"][i] in ("open","gesture"):
        hb=pb["hand_"+s]; ax=(hb.tail-hb.head).normalized(); across=(pb["pinky_01_"+s].head-pb["index_01_"+s].head).normalized()
        want=Vector((k*.9,.3,-.1)) if C["arms"][i]=="open" else Vector((k*.6,.2,-.75))
        best=min(range(-90,91,10),key=lambda d:-(Quaternion(ax,math.radians(d))@across).dot(want)); twist("lowerarm_"+s,ax,best*.5); twist("hand_"+s,ax,best*.5)
    for f in ("index","middle","ring","pinky"):
        for j,deg in enumerate(curl):
            b=pb[f"{f}_0{j+1}_{s}"]; bpy.context.view_layer.update(); across=(pb[f"pinky_01_{s}"].head-pb[f"index_01_{s}"].head).normalized(); fw=(b.tail-b.head).normalized()
            palm=(pb[f"thumb_02_{s}"].head-pb[f"middle_01_{s}"].head).normalized(); twist(b.name,across,deg*(1 if (Quaternion(across,.1)@fw-fw).dot(palm)>0 else -1))
twist("Head",(1,0,0),-3); key(46); bpy.ops.object.mode_set(mode="OBJECT"); sc.frame_set(1)
# --- robe
W=SW*C["wide"]; h=C["hem"]; short=h>.2
ring=lambda z,rx,ry,y=.03:((0,y,z*H),(rx*W,0,0),(0,ry*W,0))
flare=[(.05,.40,.33),(.35,.36,.30)] if not short else [(max(.05,h-.02),.335,.29)]
R=flare+[(.7,.315,.265),(1.0,.285,.235),(1.25,.29,.225),(1.42,.285,.20),(1.505,.22,.155),(1.545,.12,.12)]
robe=obj("robe",tube([ring(*r) for r in R],64),mat("robe","c9a66b")); parts=[robe]
end=C["sleeve"]*HANDX/.7065; sl=[(.05,.12,.10),(.25,.125,.10),(.45,.125,.105),(max(.5,C["sleeve"]+.015),.15 if C["sleeve"]>.6 else .13,.135 if C["sleeve"]>.6 else .115)]
for s in (1,-1): parts.append(obj("sl",tube([((s*x*HANDX/.7065,SH.y-.003,SH.z-.004),(0,a*W,0),(0,0,b*W)) for x,a,b in sl],40)))
active(robe); [p.select_set(True) for p in parts]; bpy.ops.object.join()
r=robe.modifiers.new("r","REMESH"); r.mode="VOXEL"; r.voxel_size=.019 if KIND=="child" else .023; m=robe.modifiers.new("s","SMOOTH"); m.iterations=8; freeze(robe)
bm=bmesh.new(); bm.from_mesh(robe.data)
bmesh.ops.delete(bm,geom=[f for f in bm.faces if (c:=f.calc_center_median()) and (abs(c.x)>end or (c.z<h*H and abs(c.x)<.6) or (c.z>1.44*H and math.hypot(c.x,(c.y-.01)*1.05)<.088*SW))],context="FACES"); bm.to_mesh(robe.data); bm.free()
WZ=1.03*H; group(robe,"waist",lambda c:max(0,1-abs(c.z-WZ)/.04) if abs(c.x)<.35 else 0)
collide(body); cloth(robe,shrink="waist",amount=.42,end=110,bend=1.6,quality=6); run(110); freeze(robe)
sc.frame_set(110); arm.animation_data.action=None; bpy.context.view_layer.update()
m=robe.modifiers.new("sm","SMOOTH"); m.iterations=3; m.factor=.4; freeze(robe); [setattr(p,"use_smooth",True) for p in robe.data.polygons]; collide(robe,.008)
hb=pb["Head"]; HM=arm.matrix_world@hb.matrix@hb.bone.matrix_local.inverted()
for o in (beard,hair,line):
    if o:
        mw=o.matrix_world.copy(); o.matrix_world=Matrix.Identity(4)
        for v in o.data.vertices: v.co=HM@(mw@v.co)
dg=bpy.context.evaluated_depsgraph_get(); BE=body.evaluated_get(dg); BV=[body.matrix_world@v.co for v in BE.data.vertices]; HW=max(v.z for v in BV)
eyeZ=(HM@cen[1]).z; hc=Vector((0,(HM@Vector((0,.022+FY,EZ))).y))
if C["head"]>1.3:
    # collars sit wide on a small body under a big head
    pass
def sheet(name,fn,nu,nv,m):
    bm=bmesh.new(); g=[[bm.verts.new(fn(i/(nu-1),j/(nv-1))) for i in range(nu)] for j in range(nv)]
    for j in range(nv-1):
        for i in range(nu-1): bm.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]))
    return obj(name,bm,m)
clothes=[robe]
if C["armour"]:
    gn=[g.name for g in body.vertex_groups]; bm=bmesh.new(); bm.from_mesh(BE.data); bm.transform(body.matrix_world); dl=bm.verts.layers.deform.active
    bad=lambda v: any(k in gn[max(v[dl].items(),key=lambda g:g[1])[0]] for k in ("arm_","hand","index","middle","ring","pinky","thumb","Head")) if v[dl] else False
    AZ0,AZ1,AX=1.04*H,1.53*H,.21*SW
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<AZ0-.06 or bad(v)],context="VERTS")
    for co,no in (((0,0,AZ0),(0,0,-1)),((0,0,AZ1),(0,0,1)),((AX,0,0),(1,0,0)),((-AX,0,0),(-1,0,0))):
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no)
    def out(c): return c.z<AZ0 or c.z>AZ1 or abs(c.x)>AX or (c.z>1.40*H and math.hypot(c.x,(c.y-.01))<.075*SW)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if out(f.calc_center_median())],context="FACES")
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context="VERTS"); bm.normal_update()
    for v in bm.verts: v.co+=v.normal*.024
    armour=obj("armour",bm); armour.data.materials.clear(); armour.data.materials.append(mat("armour","b9803f"))
    m=armour.modifiers.new("s","SMOOTH"); m.iterations=5; m.factor=.5; freeze(armour)
    m=armour.modifiers.new("d","SOLIDIFY"); m.thickness=.013; m.offset=1; freeze(armour)
    def cutter(c,rd,axis,ln,sq=1):
        q=Vector(axis).to_track_quat("Z","Y").to_matrix(); u,v,wv=q.col[0],q.col[1],q.col[2]; return obj("cut",tube([(Vector(c)+wv*t,u*rd,v*rd*sq) for t in (0,ln)],40))
    back=bmesh.new(); bmesh.ops.create_cube(back,size=1)
    for v in back.verts: v.co=Vector((v.co.x*2,v.co.y*.6+.36,v.co.z*2+1.2))
    cuts=[cutter((0,-.6,1.505*H),.105*SW,(0,1,0),1.2),cutter((.262*SW,-.6,1.42*H),.115*SW,(0,1,0),1.2,1.35),cutter((-.262*SW,-.6,1.42*H),.115*SW,(0,1,0),1.2,1.35),obj("cut",back)]
    for q in cuts:
        m=armour.modifiers.new("b","BOOLEAN"); m.operation="DIFFERENCE"; m.solver="EXACT"; m.object=q; freeze(armour)
        D.remove(q)
    [setattr(p,"use_smooth",True) for p in armour.data.polygons]; extra.append(armour)
    bm=bmesh.new(); bm.from_mesh(robe.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if (c:=f.calc_center_median()) and 1.055*H<c.z<1.38*H and abs(c.x)<.14*SW and c.y<0],context="FACES"); bm.to_mesh(robe.data); bm.free(); collide(armour,.012)
cloak=None
if C["cape"]:
    low={"shawl":.88,"cloak":.50,"long":.13}[C["cape"]]; NV={"shawl":36,"cloak":58,"long":72}[C["cape"]]; op={"shawl":44,"cloak":58,"long":56}[C["cape"]]; top=.14 if C["cape"]=="long" else .24 if C["cape"]=="cloak" else .34
    openarm="open" in C["arms"]
    def cape(u,v):
        a=math.radians(op+u*(360-2*op)); w=min(1,v/top); e=math.sin(w*math.pi/2); rx=.125+((.40 if openarm else .345)-.02*v-.125)*e; ry=.125+(.27+.03*v-.125)*e
        z=1.60-.12*w*w if v<top else 1.48-(v-top)/(1-top)*(1.48-low)
        return (math.sin(a)*rx*SW,.035-math.cos(a)*ry*SW,z*H)
    cloak=sheet("cloak",cape,78,NV,mat("cloak","7a5a40"))
    if C["stripes"]:
        cloak.data.materials.append(mat("trim","c98f4a"))
        for f in cloak.data.polygons:
            if (NV-2-f.index//77) in (3,5,6): f.material_index=1
    pin=group(cloak,"pin",lambda c:1 if c.z>1.585*H else 0); cloth(cloak,pin=pin,end=80,bend=1.8,quality=6); run(80); freeze(cloak); collide(cloak,.009); sc.frame_set(1); clothes.append(cloak)
ss0=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a)))); nzz=(arm.matrix_world@pb['neck_01'].head).z
def radius(z,band=.03):
    pts=[Vector((p.x,p.y))-hc for p in BV if abs(p.z-z)<band and abs(p.x)<.24 and abs(p.y)<.26]
    return lambda d:max(p.dot(d) for p in pts)
bz=eyeZ+.060*C["head"]
def rope(name,pts,rad,m,closed=True):
    cu=bpy.data.curves.new(name,"CURVE"); cu.dimensions="3D"; sp=cu.splines.new("NURBS"); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    sp.use_cyclic_u=closed; sp.use_endpoint_u=not closed; cu.bevel_depth=rad; cu.bevel_resolution=3; cu.resolution_u=2
    o=D.new(name,cu); bpy.context.collection.objects.link(o); active(o); bpy.ops.object.convert(target="MESH"); o=bpy.context.object; o.data.materials.append(m); [setattr(p,"use_smooth",True) for p in o.data.polygons]; return o
def circle(z,gap,n=48,b=.03):
    f=radius(z,b); return [Vector((hc.x+d.x*(f(d)+gap),hc.y+d.y*(f(d)+gap),z)) for d in (Vector((math.cos(i/n*math.tau),math.sin(i/n*math.tau))) for i in range(n))]
scarf=None
if C["scarf"]:
    veil=C["scarf"]=="veil"; k=C["head"]/1.13; front=hc.y-(.094 if veil else .117)*k; L=(.98 if veil else .72); Wd=(.90 if veil else .92)
    def cap(u,v):
        x=(u-.5)*Wd; y=front+v*L; r=math.hypot(x,y-hc.y); return (x,y,max(HW+(.030 if veil else .018)-max(0,r-.05)**2*1.9,HW-.46))
    scarf=sheet("scarf",cap,68 if veil else 62,62 if veil else 50,mat("scarf","efe4cc"))
    pin=group(scarf,"pin",lambda c:1 if (c.y<front+.02 and abs(c.x)<.05) or math.hypot(c.x,c.y-hc.y)<.05 else 0)
    cloth(scarf,pin=pin,bend=.45 if veil else .9,quality=6,mass=.4 if veil else .25,end=110 if veil else 80); run(110 if veil else 80); freeze(scarf)
    if cloak:
        bm=bmesh.new(); bm.from_mesh(scarf.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if (c:=f.calc_center_median()).z<1.47*H and c.y>.03],context="FACES"); bm.to_mesh(scarf.data); bm.free()
    if not veil:
        f=radius(bz)
        for v in scarf.data.vertices:
            d=Vector((v.co.x,v.co.y))-hc; l=d.length
            if l<.02: continue
            w=max(0,1-abs(v.co.z-bz)/.055); w=w*w*(3-2*w); t=f(d/l)+.010
            if l>t and l<.26: n=d/l*(l+(t-l)*w); v.co.x=hc.x+n.x; v.co.y=hc.y+n.y
        extra.append(rope("band",circle(bz,.018),.0095,mat("band","4a2f22")))
    if veil:
        for v in scarf.data.vertices:
            d=Vector((v.co.x,v.co.y))-hc; l=d.length; w=ss0(nzz-.10,nzz+.06,v.co.z)
            lim=.135*k+.10*(1-ss0(nzz+.02,HW,v.co.z))
            if l>lim and v.co.z>nzz-.10: n=d/l*(l+(lim-l)*.8*w); v.co.x=hc.x+n.x; v.co.y=hc.y+n.y
    clothes.append(scarf)
    if veil and hair:
        # nothing under the veil: the hair there would only poke through
        bm=bmesh.new(); bm.from_mesh(hair.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if (c:=f.calc_center_median()).y>hc.y+.0 or (c.z>HW-.035 and c.y>hc.y-.06)],context="FACES")
        for v in bm.verts:
            if v.co.y>hc.y-.07: v.co.x*=.95
        bm.to_mesh(hair.data); bm.free()
if cloak: cloak.modifiers.clear()
for o in clothes[1:]:
    m=o.modifiers.new("s","SMOOTH"); m.iterations=3; m.factor=.4; freeze(o)
    if o is scarf: m=o.modifiers.new("sol","SOLIDIFY"); m.thickness=.007; m.offset=1; freeze(o)
    [setattr(p,"use_smooth",True) for p in o.data.polygons]
from mathutils.geometry import convex_hull_2d
def hull(z,gap,n=60):
    pts=[Vector((v.co.x,v.co.y)) for v in robe.data.vertices if abs(v.co.z-z)<.014 and abs(v.co.x)<.27*SW and v.co.y>-.24]; h=[pts[i] for i in convex_hull_2d(pts)]; c=sum(h,Vector((0,0)))/len(h); ds=[Vector((math.cos(i/n*math.tau),math.sin(i/n*math.tau))) for i in range(n)]; sup=[max((p-c).dot(d) for p in h) for d in ds]
    return [Vector((*(c+d*(min(s2/max(1e-4,d.dot(d2)) for d2,s2 in zip(ds,sup) if d.dot(d2)>.1)+gap)),z)) for d in ds]
w=hull(WZ,.004); fx=min(w,key=lambda p:p.y+abs(p.x-.05))
if C["belt"]=="rope":
    le=mat("leather","5a3823"); extra+=[rope("belt",[p+Vector((0,0,.006*math.sin(i*.6))) for i,p in enumerate(w)],.013,le),rope("belt2",[p+Vector((0,0,-.02+.005*math.sin(i*.5+1))) for i,p in enumerate(w)],.011,le),rope("tail",[fx+Vector(d) for d in ((0,-.004,0),(.006,-.02,-.05),(0,-.022,-.13),(.008,-.026,-.20))],.009,le,False)]
else:
    bm=bmesh.new(); rows=[[bm.verts.new(p+(p-Vector((0,.03,p.z))).normalized()*g+Vector((0,0,dz))) for p in w] for dz,g in ((-.045,.004),(-.03,.012),(0,.014),(.03,.012),(.045,.004))]
    for a,b in zip(rows,rows[1:]):
        for i in range(len(w)): bm.faces.new((a[i],a[(i+1)%len(w)],b[(i+1)%len(w)],b[i]))
    extra.append(obj("belt",bm,mat("sash","c98f4a")))
if C["crown"]:
    c=circle(bz+.012,.016,64); bm=bmesh.new(); lo=[bm.verts.new(p-Vector((0,0,.016))) for p in c]; hi=[bm.verts.new(p+Vector((0,0,.018+.034*max(0,math.cos(i/64*math.tau*8))**1.5))+(p-Vector((*hc,p.z))).normalized()*.006) for i,p in enumerate(c)]
    for i in range(64): bm.faces.new((lo[i],lo[(i+1)%64],hi[(i+1)%64],hi[i]))
    o=obj("crown",bm,mat("gold","e6b23c")); m=o.modifiers.new("s","SOLIDIFY"); m.thickness=.007; freeze(o); extra.append(o)
    extra.append(rope("rim",[p-Vector((0,0,.014)) for p in circle(bz+.012,.018)],.006,mat("gold2","e6b23c")))
if C["helmet"]:
    f=radius(bz-.01,.035); bm=bmesh.new(); rows=[]; TOP=HW+.022
    for j in range(13):
        t=j/12; a=t*math.pi/2; rows.append([bm.verts.new((hc.x+d.x*(f(d)+.017)*math.cos(a),hc.y+d.y*(f(d)+.017)*math.cos(a),bz-.018+(TOP-bz+.018)*math.sin(a))) for d in (Vector((math.cos(i/40*math.tau),math.sin(i/40*math.tau))) for i in range(40))])
    for a,b in zip(rows,rows[1:]):
        for i in range(40): bm.faces.new((a[i],a[(i+1)%40],b[(i+1)%40],b[i]))
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005); bz2=mat("bronze","b9803f"); extra.append(obj("helmet",bm,bz2)); extra.append(rope("rim",[p-Vector((0,0,.008)) for p in circle(bz-.01,.019,48,.035)],.0075,bz2))
    bm=bmesh.new(); rows=[]
    for i in range(25):
        a=math.radians(28+i*(172-28)/24); e=math.sin(math.pi*min(1,(i+1.5)/26))**.45; dr=Vector((0,-math.cos(a),math.sin(a))); base=Vector((0,hc.y-math.cos(a)*.128*C["head"]/1.13,bz-.018+(TOP-bz+.018)*math.sin(a)))
        rows.append([bm.verts.new(base+dr*q+Vector((x,0,0))) for x,q in ((-.013,-.004),(-.017,.05*e),(0,.066*e),(.017,.05*e),(.013,-.004))])
    for a,b in zip(rows,rows[1:]):
        for i in range(4): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); extra.append(obj("crest",bm,mat("plume","a33a32")))
    for k in (1,-1):
        bm=bmesh.new(); rows=[]
        for j in range(7):
            t=j/6; z=bz-.02-.115*t; ff=radius(max(z,eyeZ-.05),.03); rows.append([bm.verts.new((hc.x+d.x*(ff(d)+.012),hc.y+d.y*(ff(d)+.012),z)) for d in (Vector((k*math.sin(a),-math.cos(a))) for a in (math.radians(58+14*t+i/6*(46-30*t)) for i in range(7)))])
        for a,b in zip(rows,rows[1:]):
            for i in range(6): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=obj("cheek",bm,bz2); m=o.modifiers.new("s","SOLIDIFY"); m.thickness=.008; m.offset=0; freeze(o); [setattr(p,"use_smooth",True) for p in o.data.polygons]; extra.append(o)
if C["staff"]:
    g=(arm.matrix_world@pb["middle_02_r"].head+arm.matrix_world@pb["thumb_03_r"].head)/2; T={"crook":1.82,"plain":1.74,"spear":2.15}[C["staff"]]
    top=Vector((g.x-.03,g.y+.02,T)); foot=Vector((g.x+.02,g.y-.03,0)); wob=0 if C["staff"]=="spear" else 1; pts=[foot.lerp(top,t)+Vector((.006*math.sin(t*9),.005*math.cos(t*7),0))*wob for t in (i/9 for i in range(10))]
    if C["staff"]=="crook": pts+=[top+Vector(d) for d in ((0,-.01,.07),(.02,-.045,.125),(.03,-.105,.13),(.03,-.145,.08),(.02,-.14,.02),(.015,-.11,-.005))]
    extra.append(rope("staff",pts,.0145,mat("staff","8a623c"),False))
    if C["staff"]=="spear":
        o=obj("tip",tube([(top+Vector((0,0,z)),(a,0,0),(0,b,0)) for z,a,b in ((-.02,.014,.014),(.03,.036,.010),(.09,.024,.008),(.2,.001,.001))],8),mat("steel","c9ced4")); extra.append(o)
# --- rest pose, weights
for o in [body,eyes]+([brows] if brows else []):
    if o is brows and not o.vertex_groups: continue
    [o.modifiers.remove(m) for m in list(o.modifiers) if m.type=="COLLISION"]; freeze(o); mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=Matrix.Identity(4); o.data.transform(mw)
if brows and not brows.vertex_groups:
    mw=brows.matrix_world.copy(); brows.parent=None; brows.matrix_world=Matrix.Identity(4); brows.data.transform(HM@mw)
active(arm); bpy.ops.object.mode_set(mode="POSE"); bpy.ops.pose.select_all(action="SELECT"); bpy.ops.pose.armature_apply(selected=False); bpy.ops.object.mode_set(mode="OBJECT")
HI=HM.inverted(); names=[g.name for g in body.vertex_groups]; dom=lambda v:max(v.groups,key=lambda g:g.weight)
info=[(v.co.copy(),{names[g.group]:g.weight for g in v.groups}) for v in body.data.vertices]; kd=KDTree(len(info)); [kd.insert(c,i) for i,(c,_) in enumerate(info)]; kd.balance()
def fold(n):
    s=n[-2:] if n[-2:] in ("_l","_r") else ""
    if any(k in n for k in ("index","middle","ring","pinky","thumb","hand","lowerarm")): return "lowerarm"+s
    if any(k in n for k in ("thigh","calf","foot","ball","root")): return "pelvis"
    return "spine_03" if n in ("neck_01","Head") else n
def skin(o,fn):
    o.vertex_groups.clear(); gs={}
    for v in o.data.vertices:
        w=fn(v.co); t=sum(w.values()) or 1
        for n,x in w.items():
            if x/t>.01:
                if n not in gs: gs[n]=o.vertex_groups.new(name=n)
                gs[n].add([v.index],x/t,"REPLACE")
def near(c,k=10):
    w={}
    for _,i,d in kd.find_n(c,k):
        for n,x in info[i][1].items(): w[fold(n)]=w.get(fold(n),0)+x/(d+.02)
    t=sum(w.values()); return {n:x/t for n,x in w.items()}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
def cloth_w(c):
    w=near(c); f=ss(.85*H,1.05*H,c.z) if abs(c.x)<.24*SW and c.y>-.22 else ss(.6*H,.9*H,c.z); r={n:x*f for n,x in w.items()}; r["pelvis"]=r.get("pelvis",0)+1-f; return r
def cloak_w(c):
    f=ss(1.0*H,1.45*H,c.z); w={n:x for n,x in near(c).items() if "arm" not in n} or {"spine_03":1}; t=sum(w.values()); r={n:x/t*f for n,x in w.items()}; r["spine_02"]=r.get("spine_02",0)+(1-f)*.6; r["pelvis"]=r.get("pelvis",0)+(1-f)*.4; return r
nz=NK.z; skin(robe,cloth_w)
if cloak: skin(cloak,cloak_w)
if scarf: skin(scarf,lambda c:{"Head":ss(nz-.05,nz+.08,c.z),"spine_03":1-ss(nz-.05,nz+.08,c.z)})
for o in extra:
    n=o.name.split(".")[0]; skin(o,(lambda c:{"root":1}) if n in ("staff","tip") else (lambda c:{"pelvis":1}) if n.startswith(("belt","tail")) else (lambda c:{n:x for n,x in cloth_w(c).items() if "arm" not in n} or {"spine_03":1}) if n=="armour" else (lambda c:{"Head":1}))
def hair_w(c): f=ss(nz-.02,nz+.07,c.z); return {"Head":f,"spine_03":1-f}
for o in (beard,line,hair):
    if o: skin(o,hair_w if o is hair else (lambda c:{"Head":1}))
if brows and brows.name.startswith("Eyebrows") : skin(brows,lambda c:{"Head":1})
for o in (robe,cloak):
    if o: active(o); bpy.ops.object.mode_set(mode="WEIGHT_PAINT"); bpy.ops.object.vertex_group_smooth(group_select_mode="ALL",factor=.5,repeat=6); bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.mode_set(mode="OBJECT")
show=("Head","neck","hand","index","middle","ring","pinky","thumb","foot","ball"); leg=.22 if not short else h*H+.12; armshow=C["sleeve"]<.7
ok=[any(k in names[dom(v).group] for k in show) or v.co.z<leg or names[dom(v).group].startswith("lowerarm") or (armshow and names[dom(v).group].startswith("upperarm")) or (v.co.z>1.40*H and abs(v.co.x)<.16) for v in body.data.vertices]
bm=bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not ok[v.index]],context="VERTS"); bm.to_mesh(body.data); bm.free()
def trim(o,tris):
    t=sum(len(p.vertices)-2 for p in o.data.polygons)
    if t>tris: active(o); m=o.modifiers.new("d","DECIMATE"); m.ratio=tris/t; bpy.ops.object.modifier_apply(modifier="d")
    [setattr(p,"use_smooth",True) for p in o.data.polygons]
trim(robe,10000); scarf and trim(scarf,7000); [trim(o,1300) for o in extra if o.name.split(".")[0] in ("belt","belt2","band","rim","staff","crest")]; [trim(o,2600) for o in extra if o.name=="armour"]
def plain(o,m): o.data.materials.clear(); o.data.materials.append(m)
hm=mat("hair","4a2d1f"); brows and plain(brows,mat("brow","4a2d1f")); beard and plain(beard,mat("beard","4a2d1f")); hair and plain(hair,hm); line and plain(line,mat("hairline","4a2d1f"))
body.data.materials[0].name="skin"; eyes.data.materials[0].name="eyes"
hidden=[o for o in (hair,) if o and line]; [setattr(o,"hide_render",True) for o in hidden]
for o in clothes+[o for o in extra if o.name=="armour"]: ao(o,(.58,.47,.55))
ao(body,(.74,.58,.56)); [setattr(o,"hide_render",False) for o in hidden]
ec=[HI@v.co for v in eyes.data.vertices]; cen={s:sum((v for v in ec if v.x*s>0),Vector())/sum(1 for v in ec if v.x*s>0) for s in (1,-1)}; g=1+C["eyes"][1]-.34
body.shape_key_add(name="Basis"); k=body.shape_key_add(name="blink")
for i,v in enumerate(body.data.vertices):
    p=HI@v.co; c=cen[1 if p.x>0 else -1]; dx,dz=p.x-c.x,(p.z-c.z)/g
    if p.y<-.02+FY and abs(dx)<.021*g and -.001<dz<.0135: e=1-(abs(dx)/(.021*g))**3; t=1-ss(.007,.0135,dz); q=p.copy(); q.z-=(dz+.0085)*g*t*e; q.y-=.0022*t*e; k.data[i].co=HM@q
eyes.shape_key_add(name="Basis"); k=eyes.shape_key_add(name="blink")
for i,v in enumerate(eyes.data.vertices): q=HI@v.co; q.y+=.006; k.data[i].co=HM@q
for o in (body,eyes): o.data.shape_keys.key_blocks["blink"].value=0
cl=clothes+extra+[o for o in (beard,line,hair,brows) if o]
for o in [body,eyes]+cl: o.modifiers.clear(); o.modifiers.new("arm","ARMATURE").object=arm; o.parent=arm; o.matrix_parent_inverse=Matrix.Identity(4)
for o in cl+[eyes]:
    if "Shade" not in o.data.color_attributes: a=o.data.color_attributes.new("Shade","FLOAT_COLOR","POINT"); [setattr(d,"color",(1,1,1,1)) for d in a.data]; o.data.color_attributes.active_color=a
    if o is not eyes: [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]
active(cl[0]); [o.select_set(True) for o in cl]; bpy.ops.object.join(); cl=bpy.context.object; cl.name="clothes"
# --- movement: a resting loop and a speaking loop
sc.render.fps=24; L=288
arm.animation_data_clear()
for b in pb: b.rotation_mode="QUATERNION"; b.rotation_quaternion=(1,0,0,0); b.location=(0,0,0); b.scale=(1,1,1)
def rot(n,f,x=0,y=0,z=0):
    b=pb[n]; R3=b.bone.matrix_local.to_3x3(); q=Matrix.Rotation(math.radians(z),3,"Z")@Matrix.Rotation(math.radians(y),3,"Y")@Matrix.Rotation(math.radians(x),3,"X"); b.rotation_quaternion=(R3.inverted()@q@R3).to_quaternion(); b.keyframe_insert("rotation_quaternion",frame=f)
S=lambda f,k,p=0: math.sin(f/L*math.tau*k+p)
def clip(name,talk):
    if arm.animation_data: arm.animation_data.action=None
    free=[s for i,s in enumerate("rl") if C["arms"][i]!="staff"]
    for f in range(1,L+2,6):
        rot("spine_02",f,.7*S(f,4),0,.5*S(f,1)); rot("spine_03",f,-.9*S(f,4),0,0)
        for s in "lr":
            k=1 if s=="l" else -1
            if s not in free: rot("clavicle_"+s,f); rot("upperarm_"+s,f); rot("lowerarm_"+s,f); continue
            lead=talk and s==free[0]; amp=1 if lead else .35 if talk else 0; beat=.5+.5*S(f,3,.4); beat2=S(f,5,1.1)
            rot("clavicle_"+s,f,0,-.9*k*S(f,4),0); rot("upperarm_"+s,f,-1.5*S(f,2,.6)-1-11*amp*beat,1.2*k*S(f,1)-5*k*amp*beat,0); rot("lowerarm_"+s,f,-2.2*S(f,2,.2)-1-16*amp*beat-4*amp*beat2,0,1.5*k*S(f,1)+7*k*amp*beat2); rot("hand_"+s,f,-8*amp*beat2,0,6*k*amp*beat)
    keys=[(1,0,0,0),(48,2,0,0),(84,4,-2,18),(150,3,-2,20),(186,-2,1,4),(222,2,2,-15),(258,2,1,-12),(L+1,0,0,0)] if not talk else [(1,0,0,0),(36,5,2,6),(60,-2,0,2),(100,4,-3,-8),(132,-3,0,-4),(176,6,3,9),(214,-1,-2,2),(252,4,1,-5),(L+1,0,0,0)]
    for f,x,y,z in keys: rot("Head",f,x*.6,y*.7,z*.62); rot("neck_01",f+(0 if f in (1,L+1) else 5),x*.4,y*.3,z*.38)
    a=arm.animation_data.action; a.name=name; t=arm.animation_data.nla_tracks.new(); t.name=name; t.strips.new(name,1,a); arm.animation_data.action=None
clip("idle",False); arm.animation_data.nla_tracks[0].mute=True; clip("talk",True); arm.animation_data.nla_tracks[0].mute=False
print("FIG",KIND,"tris",sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in (body,eyes,cl)),"H",round(H,3),"SW",round(SW,3))
bpy.ops.wm.save_as_mainfile(filepath=ROOT+f"work/{KIND}.blend")
arm.animation_data.nla_tracks[1].mute=True; sc.frame_set(1)
if hidden:
    i=cl.data.materials.find("hair"); m=cl.data.materials[i]; b=m.node_tree.nodes["Principled BSDF"]; b.inputs["Alpha"].default_value=0; m.surface_render_method="DITHERED"
shoot(ROOT+f"work/{KIND}_",[((.9,-4.6,1.25),(0,0,.98),62),((.42,-1.15,eyeZ+.06),(0,-.02,eyeZ-.05),52),((-2.4,3.6,1.4),(0,0,.98),62)],(520,760))
if hidden: b.inputs["Alpha"].default_value=1; m.surface_render_method="BLENDED"
for t in arm.animation_data.nla_tracks: t.mute=False
export([arm,body,eyes,cl],KIND+".glb")
